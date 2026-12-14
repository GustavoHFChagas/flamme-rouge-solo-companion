import type { RiderState, StageRaceState } from '../models/race';
import type {
  ChampionshipRiderStanding,
  CompletedStageSummary,
  GrandTourTraitId,
  StageRiderResult,
  TeamStanding,
  TourCampaignConfig,
  TourCatalog,
  TourChampionship,
} from '../models/tour';
import type { StageBlueprint } from '../models/track';
import {
  createExhaustionCard,
  shuffleCards,
  type NextIntFn,
} from './deck_builder';
import { createStageRace } from './stage_setup';
import { resolveInitialOskWeather, resolveNextOskWeather } from './weather_and_stage';

export type Roll2d6Fn = () => number;

/**
 * Ordena standings pela Classificação Geral (menor tempo GC; desempate pela melhor colocação recente).
 */
export function sortStandingsByGc(
  standings: readonly ChampionshipRiderStanding[],
): readonly ChampionshipRiderStanding[] {
  return [...standings].sort((a, b) => {
    if (a.gcTimeSeconds !== b.gcTimeSeconds) {
      return a.gcTimeSeconds - b.gcTimeSeconds;
    }
    const rankA = a.lastStageRank ?? 999;
    const rankB = b.lastStageRank ?? 999;
    return rankA - rankB;
  });
}

/**
 * Ordena standings por pontos de Sprint (Camisa Verde).
 */
export function sortStandingsBySprint(
  standings: readonly ChampionshipRiderStanding[],
): readonly ChampionshipRiderStanding[] {
  return [...standings].sort(
    (a, b) => b.sprintPoints - a.sprintPoints || a.gcTimeSeconds - b.gcTimeSeconds,
  );
}

/**
 * Ordena standings por pontos de Montanha (Camisa de Bolinhas / KOM).
 */
export function sortStandingsByKom(
  standings: readonly ChampionshipRiderStanding[],
): readonly ChampionshipRiderStanding[] {
  return [...standings].sort(
    (a, b) => b.komPoints - a.komPoints || a.gcTimeSeconds - b.gcTimeSeconds,
  );
}

/**
 * Ordena standings pelo Super Combativo OSK (pontos de etapa -> desempate por total de tokens).
 */
export function sortStandingsByCombative(
  standings: readonly ChampionshipRiderStanding[],
): readonly ChampionshipRiderStanding[] {
  return [...standings].sort((a, b) => {
    if (b.combativeStagePoints !== a.combativeStagePoints) {
      return b.combativeStagePoints - a.combativeStagePoints;
    }
    if (b.combativeTotalTokens !== a.combativeTotalTokens) {
      return b.combativeTotalTokens - a.combativeTotalTokens;
    }
    return a.gcTimeSeconds - b.gcTimeSeconds;
  });
}

/**
 * Calcula a Classificação por Equipes (Équipe) somando o tempo GC de todos os ciclistas de cada equipe
 * e normalizando o gap em relação à equipe líder (00:00).
 */
export function computeTeamStandings(
  standings: readonly ChampionshipRiderStanding[],
): readonly TeamStanding[] {
  const byTeam = new Map<
    string,
    {
      teamId: string;
      teamName: string;
      colorHex: string;
      isHuman: boolean;
      totalGcSeconds: number;
      stageWins: number;
      tourPoints: number;
      riderCount: number;
    }
  >();

  for (const s of standings) {
    const existing = byTeam.get(s.teamId);
    if (existing) {
      existing.totalGcSeconds += s.gcTimeSeconds;
      existing.stageWins += s.stageWins;
      existing.tourPoints += s.tourPoints;
      existing.riderCount += 1;
    } else {
      byTeam.set(s.teamId, {
        teamId: s.teamId,
        teamName: s.teamName,
        colorHex: s.colorHex,
        isHuman: s.isHuman,
        totalGcSeconds: s.gcTimeSeconds,
        stageWins: s.stageWins,
        tourPoints: s.tourPoints,
        riderCount: 1,
      });
    }
  }

  const teams = Array.from(byTeam.values()).sort(
    (a, b) =>
      a.totalGcSeconds - b.totalGcSeconds ||
      b.stageWins - a.stageWins ||
      b.tourPoints - a.tourPoints,
  );

  const bestTotal = teams[0]?.totalGcSeconds ?? 0;
  return teams.map((t) => ({
    ...t,
    gapSeconds: Math.max(0, t.totalGcSeconds - bestTotal),
  }));
}

/**
 * Calcula tempos da etapa (GC em segundos), bônus de pódio (-10s Top 2),
 * regra de grupo conectado após a meta, corte do Gruppetto (OSK),
 * Tour Points (3/2/1), Super Combativo e Exhaustion para a próxima etapa.
 */
export function computeStageSummary(
  race: StageRaceState,
  blueprint: StageBlueprint,
  previousStandings: readonly ChampionshipRiderStanding[],
  playerTraits?: Readonly<Record<string, GrandTourTraitId>>,
): CompletedStageSummary {
  const competitors = race.riders.filter((r) => !r.isGruppetto);
  const gruppetto = race.riders.find((r) => r.isGruppetto);

  // Ordena chegada real: quem terminou primeiro (finishOrder), depois quem chegou mais longe
  const ranked = [...competitors].sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishOrder ?? 99) - (b.finishOrder ?? 99);
    }
    if (a.finished !== b.finished) {
      return a.finished ? -1 : 1;
    }
    return b.squareIndex - a.squareIndex || a.lane - b.lane;
  });

  const finishedTurns = ranked
    .map((r) => r.finishTurn)
    .filter((t): t is number => t !== null);
  const firstFinishTurn = finishedTurns.length > 0 ? Math.min(...finishedTurns) : race.turn;

  // Tempo bruto por ciclista: (turnos após o líder * 60s) - (casas além da linha de chegada * 10s)
  const rawTimeById = new Map<string, number>();
  const calcRawTime = (r: RiderState): number => {
    const turnDiff = Math.max(0, (r.finishTurn ?? race.turn + 1) - firstFinishTurn);
    const pastFinish = r.finished
      ? Math.max(0, Math.min(5, r.squareIndex - race.track.finishLineIndex))
      : 0;
    return turnDiff * 60 - pastFinish * 10;
  };

  for (const r of ranked) {
    rawTimeById.set(r.id, calcRawTime(r));
  }

  // Regra de grupo conectado após a meta: ciclistas em casas consecutivas recebem o tempo do mais à frente do grupo
  const finishedSortedDesc = ranked
    .filter((r) => r.finished)
    .sort((a, b) => b.squareIndex - a.squareIndex || (a.finishOrder ?? 99) - (b.finishOrder ?? 99));

  const groupTimeById = new Map<string, number>(rawTimeById);
  let prevSq: number | null = null;
  let prevTurn: number | null = null;
  let currentGroupBestTime = 0;

  for (const r of finishedSortedDesc) {
    const t = rawTimeById.get(r.id) ?? 0;
    if (
      prevSq !== null &&
      prevTurn === r.finishTurn &&
      (r.squareIndex === prevSq || r.squareIndex === prevSq - 1)
    ) {
      groupTimeById.set(r.id, currentGroupBestTime);
    } else {
      currentGroupBestTime = t;
      groupTimeById.set(r.id, t);
    }
    prevSq = r.squareIndex;
    prevTurn = r.finishTurn;
  }

  // Regra OSK do Gruppetto: ciclistas que chegam depois do Gruppetto recebem o mesmo tempo do Gruppetto
  if (race.mode === 'OSK_SOLO' && gruppetto) {
    const gruppettoTime = calcRawTime(gruppetto);
    for (const r of ranked) {
      const currentT = groupTimeById.get(r.id) ?? gruppettoTime;
      if (currentT > gruppettoTime) {
        groupTimeById.set(r.id, gruppettoTime);
      }
    }
  }

  // Normaliza para que o melhor tempo sem bônus seja 0s
  const minGroupTime = Math.min(...Array.from(groupTimeById.values()));

  // Determinar vencedor do Super Combativo na etapa (OSK p. 1)
  let combativeWinnerId: string | null = null;
  if (race.mode === 'OSK_SOLO') {
    const withTokens = ranked.filter((r) => r.combativeTokens > 0);
    if (withTokens.length > 0) {
      const bestCombative = [...withTokens].sort((a, b) => {
        if (b.combativeTokens !== a.combativeTokens) {
          return b.combativeTokens - a.combativeTokens;
        }
        if (a.inBreakaway !== b.inBreakaway) {
          return a.inBreakaway ? -1 : 1;
        }
        return ranked.indexOf(a) - ranked.indexOf(b);
      })[0];
      combativeWinnerId = bestCombative?.id ?? null;
    }
  }

  const results: StageRiderResult[] = ranked.map((r, idx) => {
    const rank = idx + 1;
    const baseDelta = (groupTimeById.get(r.id) ?? minGroupTime) - minGroupTime;
    const bonusSeconds = rank <= 2 ? -10 : 0;
    const tourPointsEarned = rank === 1 ? 3 : rank === 2 ? 2 : rank === 3 ? 1 : 0;

    const prevStanding = previousStandings.find((s) => s.riderId === r.id);
    const prevCarried = prevStanding?.carriedExhaustion ?? 0;

    let exhaustionNextStage = 0;
    if (blueprint.restDayAfter) {
      // Rest Day limpa fadiga acumulada!
      exhaustionNextStage = 0;
    } else if (r.isHuman) {
      // Grand Tour oficial: descarta metade (arredondado p/ baixo), mantém metade (arredondado p/ cima)
      const totalExh = prevCarried + r.exhaustionTaken;
      const baseNext = Math.ceil(totalExh / 2);
      const ironLungsBonus = playerTraits?.[r.id] === 'IRON_LUNGS' ? 1 : 0;
      exhaustionNextStage = Math.max(0, baseNext - ironLungsBonus);
    } else if (race.mode === 'OSK_SOLO') {
      // OSK p. 4: Se um bot venceu a etapa, +1 exhaustion no baralho dele
      exhaustionNextStage = rank === 1 ? prevCarried + 1 : prevCarried;
    }

    return {
      riderId: r.id,
      riderName: r.name,
      teamId: r.teamId,
      rank,
      stageTimeSeconds: baseDelta + bonusSeconds,
      bonusSeconds,
      sprintPoints: r.sprintPoints,
      komPoints: r.komPoints,
      combativeTokens: r.combativeTokens,
      wonCombativePoint: combativeWinnerId === r.id,
      tourPointsEarned,
      exhaustionNextStage,
    };
  });

  const winner = results[0];
  return {
    stageId: blueprint.id,
    stageNumber: blueprint.stageNumber,
    stageName: blueprint.name,
    weather: race.weather,
    turnsPlayed: race.turn,
    winnerRiderId: winner?.riderId ?? '',
    winnerName: winner?.riderName ?? '—',
    combativeWinnerId,
    results,
  };
}

function buildInitialStandingsFromRace(
  race: StageRaceState,
  initialPlayerExhaustion: number,
): readonly ChampionshipRiderStanding[] {
  const humanCount = race.riders.filter((r) => r.isHuman).length;
  const perHumanExh = humanCount > 0 ? Math.floor(initialPlayerExhaustion / humanCount) : 0;

  return race.riders
    .filter((r) => !r.isGruppetto)
    .map((r) => ({
      riderId: r.id,
      name: r.name,
      shortCode: r.shortCode,
      teamId: r.teamId,
      teamName: r.teamName,
      colorHex: r.colorHex,
      profile: r.profile,
      ...(r.specialist ? { specialist: r.specialist } : {}),
      isHuman: r.isHuman,
      gcTimeSeconds: 0,
      sprintPoints: 0,
      komPoints: 0,
      combativeStagePoints: 0,
      combativeTotalTokens: 0,
      tourPoints: 0,
      carriedExhaustion: r.isHuman ? perHumanExh : 0,
      lastStageRank: null,
      stageWins: 0,
    }));
}

/**
 * Posiciona os ciclistas no grid de largada da etapa seguinte em ordem reversa da GC
 * (pior tempo na frente / melhor tempo atrás), preserva cores customizadas e embaralha
 * automaticamente as cartas de Exhaustion acumuladas nos baralhos virtuais dos bots.
 */
function applyChampionshipStateToNextRace(
  race: StageRaceState,
  standings: readonly ChampionshipRiderStanding[],
  nextInt: NextIntFn,
): StageRaceState {
  const gcSorted = sortStandingsByGc(standings);
  const reverseGcIds = [...gcSorted].reverse().map((s) => s.riderId);
  const standingById = new Map(standings.map((s) => [s.riderId, s]));

  // Slots de largada da frente (startLineIndex - 1) para trás (0), faixa 0 -> lanes-1
  const slots: { squareIndex: number; lane: number }[] = [];
  for (let sq = race.track.startLineIndex - 1; sq >= 0; sq -= 1) {
    const lanes = race.track.squares[sq]?.lanes ?? 2;
    for (let lane = 0; lane < lanes; lane += 1) {
      slots.push({ squareIndex: sq, lane });
    }
  }

  const slotByRiderId = new Map<string, { squareIndex: number; lane: number }>();
  reverseGcIds.forEach((riderId, idx) => {
    const slot = slots[idx];
    if (slot) {
      slotByRiderId.set(riderId, slot);
    }
  });

  return {
    ...race,
    riders: race.riders.map((r) => {
      const st = standingById.get(r.id);
      const slot = slotByRiderId.get(r.id);
      if (!st) return r;

      // Em ITT, carrega 1/3 das cartas de Exhaustion acumuladas (arredondado para cima)
      const effectiveCarriedExh =
        st.carriedExhaustion > 0
          ? race.isTimeTrial
            ? Math.ceil(st.carriedExhaustion / 3)
            : st.carriedExhaustion
          : 0;

      let updatedDeck = r.deck;
      if (updatedDeck && effectiveCarriedExh > 0) {
        const extraExhCards = Array.from({ length: effectiveCarriedExh }, (_, idx) =>
          createExhaustionCard(`${r.id}-carried-exh-${idx + 1}`),
        );
        updatedDeck = {
          ...updatedDeck,
          drawPile: shuffleCards([...updatedDeck.drawPile, ...extraExhCards], nextInt),
        };
      }

      return {
        ...r,
        colorHex: st.colorHex,
        deck: updatedDeck,
        ...(slot ? { squareIndex: slot.squareIndex, lane: slot.lane } : {}),
      };
    }),
  };
}

/**
 * Cria um novo Campeonato (Grand Tour completo multi-etapas) iniciando na Etapa 1.
 */
export function createTourChampionship(params: {
  readonly id: string;
  readonly catalog: TourCatalog;
  readonly config: TourCampaignConfig;
  readonly nextInt: NextIntFn;
  readonly roll2d6: Roll2d6Fn;
}): TourChampionship {
  const firstStage = params.catalog.stages[0];
  if (!firstStage) {
    throw new Error(`O campeonato "${params.catalog.name}" não possui etapas cadastradas.`);
  }

  const currentWeather =
    firstStage.baseWeatherHint ?? resolveInitialOskWeather(params.roll2d6());
  const nextWeather = resolveNextOskWeather(currentWeather, params.roll2d6());

  const activeRace = createStageRace({
    id: `${params.id}-stage-1`,
    blueprint: firstStage,
    mode: params.config.mode,
    weather: currentWeather,
    nextWeather,
    useMuscleBots: params.config.useMuscleBots,
    useSpecialists: params.config.useSpecialists,
    muscleTeamCount: params.config.muscleTeamCount,
    ...(params.config.playerSpecialists
      ? { playerSpecialists: params.config.playerSpecialists }
      : {}),
    nextInt: params.nextInt,
  });

  const standings = buildInitialStandingsFromRace(
    activeRace,
    params.config.initialPlayerExhaustion,
  );

  return {
    id: params.id,
    name: `${params.catalog.name}`,
    tourCatalogId: params.catalog.id,
    config: params.config,
    currentStageIndex: 0,
    status: 'IN_PROGRESS',
    currentWeather,
    nextWeather,
    standings,
    completedStages: [],
    activeRace,
  };
}

/**
 * Fecha a etapa atual do campeonato, consolida tempos GC, Sprint, KOM, Super Combativo e Tour Points,
 * e prepara automaticamente a próxima etapa (ou encerra o campeonato atribuindo bônus finais de TP).
 */
export function completeStageAndAdvance(params: {
  readonly championship: TourChampionship;
  readonly catalog: TourCatalog;
  readonly nextInt: NextIntFn;
  readonly roll2d6: Roll2d6Fn;
}): TourChampionship {
  const { championship, catalog, nextInt, roll2d6 } = params;
  const currentBlueprint = catalog.stages[championship.currentStageIndex];
  const activeRace = championship.activeRace;
  if (!currentBlueprint || !activeRace) {
    return championship;
  }

  const summary = computeStageSummary(
    activeRace,
    currentBlueprint,
    championship.standings,
    championship.config.playerTraits,
  );
  const resultById = new Map(summary.results.map((r) => [r.riderId, r]));
  const colorById = new Map(activeRace.riders.map((r) => [r.id, r.colorHex]));

  // Atualiza standings acumulados
  let updatedStandings: ChampionshipRiderStanding[] = championship.standings.map((st) => {
    const res = resultById.get(st.riderId);
    const latestColor = colorById.get(st.riderId) ?? st.colorHex;
    if (!res) {
      return { ...st, colorHex: latestColor };
    }
    return {
      ...st,
      colorHex: latestColor,
      gcTimeSeconds: st.gcTimeSeconds + res.stageTimeSeconds,
      sprintPoints: st.sprintPoints + res.sprintPoints,
      komPoints: st.komPoints + res.komPoints,
      combativeStagePoints: st.combativeStagePoints + (res.wonCombativePoint ? 1 : 0),
      combativeTotalTokens: st.combativeTotalTokens + res.combativeTokens,
      tourPoints: st.tourPoints + res.tourPointsEarned,
      carriedExhaustion: res.exhaustionNextStage,
      lastStageRank: res.rank,
      stageWins: st.stageWins + (res.rank === 1 ? 1 : 0),
    };
  });

  // Normaliza tempos GC para que o líder (Camisa Amarela) fique sempre em 0s
  const minGc = Math.min(...updatedStandings.map((s) => s.gcTimeSeconds));
  updatedStandings = updatedStandings.map((s) => ({
    ...s,
    gcTimeSeconds: s.gcTimeSeconds - minGc,
  }));

  const completedStages = [...championship.completedStages, summary];
  const nextIndex = championship.currentStageIndex + 1;
  const nextBlueprint = catalog.stages[nextIndex];

  // Fim do Campeonato! Atribui bônus finais de Tour Points (3/2/1 para Top 3 da GC)
  if (!nextBlueprint) {
    const finalGcOrder = sortStandingsByGc(updatedStandings);
    const gcTpBonus = new Map<string, number>();
    if (finalGcOrder[0]) gcTpBonus.set(finalGcOrder[0].riderId, 3);
    if (finalGcOrder[1]) gcTpBonus.set(finalGcOrder[1].riderId, 2);
    if (finalGcOrder[2]) gcTpBonus.set(finalGcOrder[2].riderId, 1);

    const finalizedStandings = updatedStandings.map((s) => ({
      ...s,
      tourPoints: s.tourPoints + (gcTpBonus.get(s.riderId) ?? 0),
    }));

    return {
      ...championship,
      status: 'COMPLETED',
      standings: finalizedStandings,
      completedStages,
      activeRace: null,
    };
  }

  // Clima da próxima etapa: após Rest Day sorteia inicial 2d6; senão usa nextWeather já previsto!
  const nextCurrentWeather = currentBlueprint.restDayAfter
    ? resolveInitialOskWeather(roll2d6())
    : championship.nextWeather;
  const nextUpcomingWeather = resolveNextOskWeather(nextCurrentWeather, roll2d6());

  const rawNextRace = createStageRace({
    id: `${championship.id}-stage-${nextBlueprint.stageNumber}`,
    blueprint: nextBlueprint,
    mode: championship.config.mode,
    weather: nextCurrentWeather,
    nextWeather: nextUpcomingWeather,
    useMuscleBots: championship.config.useMuscleBots,
    useSpecialists: championship.config.useSpecialists,
    muscleTeamCount: championship.config.muscleTeamCount,
    ...(championship.config.playerSpecialists
      ? { playerSpecialists: championship.config.playerSpecialists }
      : {}),
    nextInt,
  });

  const preparedNextRace = applyChampionshipStateToNextRace(rawNextRace, updatedStandings, nextInt);

  return {
    ...championship,
    currentStageIndex: nextIndex,
    currentWeather: nextCurrentWeather,
    nextWeather: nextUpcomingWeather,
    standings: updatedStandings,
    completedStages,
    activeRace: preparedNextRace,
  };
}

/**
 * Permite abrir/jogar uma etapa específica do campeonato (ex.: retomar da Etapa 5 em diante
 * mantendo standings, cores e clima do campeonato).
 */
export function selectChampionshipStage(params: {
  readonly championship: TourChampionship;
  readonly catalog: TourCatalog;
  readonly stageIndex: number;
  readonly nextInt: NextIntFn;
  readonly roll2d6: Roll2d6Fn;
}): TourChampionship {
  const { championship, catalog, stageIndex, nextInt, roll2d6 } = params;
  const blueprint = catalog.stages[stageIndex];
  if (!blueprint) {
    return championship;
  }

  const weather =
    blueprint.baseWeatherHint ?? championship.currentWeather ?? resolveInitialOskWeather(roll2d6());
  const nextWeather = resolveNextOskWeather(weather, roll2d6());

  const rawRace = createStageRace({
    id: `${championship.id}-stage-${blueprint.stageNumber}`,
    blueprint,
    mode: championship.config.mode,
    weather,
    nextWeather,
    useMuscleBots: championship.config.useMuscleBots,
    useSpecialists: championship.config.useSpecialists,
    muscleTeamCount: championship.config.muscleTeamCount,
    ...(championship.config.playerSpecialists
      ? { playerSpecialists: championship.config.playerSpecialists }
      : {}),
    nextInt,
  });

  const preparedRace =
    championship.completedStages.length > 0
      ? applyChampionshipStateToNextRace(rawRace, championship.standings, nextInt)
      : {
          ...rawRace,
          riders: rawRace.riders.map((r) => {
            const st = championship.standings.find((s) => s.riderId === r.id);
            return st ? { ...r, colorHex: st.colorHex } : r;
          }),
        };

  return {
    ...championship,
    status: 'IN_PROGRESS',
    currentStageIndex: stageIndex,
    currentWeather: weather,
    nextWeather,
    activeRace: preparedRace,
  };
}
