import type {
  CompetitiveBalanceMode,
  CompetitiveDraftResult,
  CompetitivePlayerSeed,
  CompetitivePlayerTeam,
  CompetitivePoolKind,
  CompetitiveStageMeteo,
  CompetitiveTerrainFocus,
  DraftedRiderOption,
} from '../models/competitive';
import type { EnergyCard, SpecialistId } from '../models/deck';
import type { RiderProfile } from '../models/tour';
import type { StageBlueprint } from '../models/track';
import { buildRiderDeck, shuffleCards, type NextIntFn } from './deck_builder';
import { compileTrack } from './track_compiler';
import {
  dealMeteoTokens,
  resolveInitialOskWeather,
  resolveNextOskWeather,
} from './weather_and_stage';

type NonPelotonProfile = Exclude<RiderProfile, 'PELOTON'>;

interface CandidateArchetype {
  readonly key: string;
  readonly slotGroup: 'ROULEUR_CLASS' | 'SPRINTEUR_CLASS' | 'FLEX_CLASS';
  readonly profile: NonPelotonProfile;
  readonly specialist?: SpecialistId;
  readonly displayName: string;
  readonly swapInstruction?: string;
}

const ROULEUR_SPECIALISTS: readonly CandidateArchetype[] = [
  {
    key: 'spec-r-grimpeur',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'ROULEUR',
    specialist: 'ROULEUR_GRIMPEUR',
    displayName: 'Rouleur · Grimpeur',
    swapInstruction: 'Do Rouleur: troque 3×6 por 3×6▲ (subida forte)',
  },
  {
    key: 'spec-r-baroudeur',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'ROULEUR',
    specialist: 'ROULEUR_BAROUDEUR',
    displayName: 'Rouleur · Baroudeur',
    swapInstruction: 'Do Rouleur: -3,-5,-6,-6,-7 · +5(Rel), +2×6(Brk), +7(Rel)',
  },
  {
    key: 'spec-r-puncheur',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'ROULEUR',
    specialist: 'ROULEUR_PUNCHEUR',
    displayName: 'Rouleur · Puncheur',
    swapInstruction: 'Do Rouleur: -4,-6 · +8 (Relentless)',
  },
  {
    key: 'spec-r-flandrien',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'ROULEUR',
    specialist: 'ROULEUR_FLANDRIEN',
    displayName: 'Rouleur · Flandrien',
    swapInstruction: 'Do Rouleur: 3,4,5,6,7 ganham poder Chase',
  },
  {
    key: 'spec-r-domestique',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'ROULEUR',
    specialist: 'ROULEUR_DOMESTIQUE',
    displayName: 'Rouleur · Domestique',
    swapInstruction: 'Do Rouleur: 3×4 ganham poder Recovery',
  },
  {
    key: 'spec-r-super',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'ROULEUR',
    specialist: 'ROULEUR_ROULEUR',
    displayName: 'Super Rouleur',
    swapInstruction: 'Do Rouleur: 2×5 e 2×6 ganham poder Nimble',
  },
];

const SPRINTEUR_SPECIALISTS: readonly CandidateArchetype[] = [
  {
    key: 'spec-s-descendeur',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'SPRINTEUR',
    specialist: 'SPRINTEUR_DESCENDEUR',
    displayName: 'Sprinteur · Descendeur',
    swapInstruction: 'Do Sprinteur: 3×3 viram 3[7▼] (mín. 7 em Descida)',
  },
  {
    key: 'spec-s-polyvalent',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'SPRINTEUR',
    specialist: 'SPRINTEUR_POLYVALENT',
    displayName: 'Sprinteur · Polyvalent',
    swapInstruction: 'Do Sprinteur: -3×4 · +3, +2×6',
  },
  {
    key: 'spec-s-mountaineer',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'SPRINTEUR',
    specialist: 'SPRINTEUR_MOUNTAINEER',
    displayName: 'Sprinteur · Mountaineer',
    swapInstruction: 'Do Sprinteur: -2,-3,-5,-9 · +4, +2×7▲ (subida forte)',
  },
  {
    key: 'spec-s-squirrel',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'SPRINTEUR',
    specialist: 'SPRINTEUR_SQUIRREL',
    displayName: 'Sprinteur · Squirrel',
    swapInstruction: 'Do Sprinteur: -2,-9 · +7(Breakaway), +7(Chase)',
  },
  {
    key: 'spec-s-super',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'SPRINTEUR',
    specialist: 'SPRINTEUR_SPRINTEUR',
    displayName: 'Super Sprinteur',
    swapInstruction: 'Do Sprinteur: -5,-9,-9 · +4, +10, +11',
  },
  {
    key: 'spec-s-flahute',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'SPRINTEUR',
    specialist: 'SPRINTEUR_FLAHUTE',
    displayName: 'Sprinteur · Flahute',
    swapInstruction: 'Do Sprinteur: -5,-9,-9 · +4(Nim), +5(Nim), +9(Chase)',
  },
];

const OSK_NONSTANDARD_PROFILES: readonly CandidateArchetype[] = [
  {
    key: 'osk-grimpeur',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'GRIMPEUR',
    displayName: 'Grimpeur (OSK)',
    swapInstruction: 'Baralho OSK: 3×(2, 3, 5, 6▲, 7▲)',
  },
  {
    key: 'osk-baroudeur',
    slotGroup: 'ROULEUR_CLASS',
    profile: 'BAROUDEUR',
    displayName: 'Baroudeur (OSK)',
    swapInstruction: 'Baralho OSK: 3×(2, 3, 5, 6▲, 8) · +1 Breakaway',
  },
  {
    key: 'osk-puncheur',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'PUNCHEUR',
    displayName: 'Puncheur (OSK)',
    swapInstruction: 'Baralho OSK: 3×(2, 3, 4, 7▲, 8)',
  },
  {
    key: 'osk-grimpeur-spec',
    slotGroup: 'FLEX_CLASS',
    profile: 'GRIMPEUR',
    specialist: 'ROULEUR_GRIMPEUR',
    displayName: 'Grimpeur Escalador (6+)',
    swapInstruction: 'Do Grimpeur: 3×6▲ ganham bônus +1 em Ascent (7 casas)',
  },
  {
    key: 'osk-baroudeur-spec',
    slotGroup: 'FLEX_CLASS',
    profile: 'BAROUDEUR',
    specialist: 'ROULEUR_BAROUDEUR',
    displayName: 'Baroudeur Fuga Pura',
    swapInstruction: 'Do Baroudeur: -2,-5,-6,-6,-8 · +5(Rel), +2×6▲(Brk), +7(Rel)',
  },
  {
    key: 'osk-puncheur-mount',
    slotGroup: 'FLEX_CLASS',
    profile: 'PUNCHEUR',
    specialist: 'SPRINTEUR_MOUNTAINEER',
    displayName: 'Puncheur de Alta Montanha',
    swapInstruction: 'Do Puncheur: -3,-8 · +7+ (8 casas em subida!)',
  },
  {
    key: 'osk-puncheur-spr',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'PUNCHEUR',
    specialist: 'SPRINTEUR_SPRINTEUR',
    displayName: 'Puncheur Finalizador (10)',
    swapInstruction: 'Do Puncheur: -7,-8 · +4, +10',
  },
  {
    key: 'osk-baroudeur-desc',
    slotGroup: 'SPRINTEUR_CLASS',
    profile: 'BAROUDEUR',
    specialist: 'SPRINTEUR_DESCENDEUR',
    displayName: 'Baroudeur Descedor',
    swapInstruction: 'Do Baroudeur: -2,-5,-5 · +3×3[7▼]',
  },
];

function summarizeCards(cards: readonly EnergyCard[]): string {
  const counts = new Map<string, { count: number; value: number; isRed: boolean }>();
  for (const c of cards) {
    const prev = counts.get(c.label);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(c.label, { count: 1, value: c.value, isRed: c.isRedAscent });
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[1].value - b[1].value || Number(a[1].isRed) - Number(b[1].isRed))
    .map(([label, meta]) => `${meta.count}×${label}`)
    .join(', ');
}

/**
 * Avalia objetivamente qualquer combinação (profile + specialist) montando seu baralho real
 * em `deck_builder.ts` e calculando energia total, força em subida, pico de sprint e pontuação composta
 * ponderada pelo foco do terreno da etapa.
 */
export function evaluateArchetype(
  archetype: CandidateArchetype,
  slotLabel: string,
  terrainFocus: CompetitiveTerrainFocus,
): DraftedRiderOption {
  const deck = buildRiderDeck({
    riderId: archetype.key,
    profile: archetype.profile,
    ...(archetype.specialist ? { specialist: archetype.specialist } : {}),
    muscleMode: 'NONE',
    nextInt: () => 0,
  });

  const cards = deck.drawPile;
  const totalEnergy = cards.reduce((sum, c) => sum + c.value, 0);

  // Força de subida: cartas vermelhas de subida mantêm valor completo (+bônus); demais travam em 5
  const ascentRating = cards.reduce((sum, c) => {
    if (c.isRedAscent) {
      return sum + c.value + c.ascentBonus;
    }
    return sum + Math.min(5, c.value);
  }, 0);

  // Força de sprint/velocidade: cartas >= 8 + bônus de descida forte 3[7▼]
  const sprintRating = cards.reduce((sum, c) => {
    if (c.isStrongDescent) return sum + 6.5;
    if (c.value >= 9) return sum + c.value * 1.15;
    if (c.value >= 8) return sum + c.value * 1.05;
    return sum + c.value * 0.85;
  }, 0);

  // Bônus por cartas com poderes especiais (Recovery, Relentless, Breakaway, Chase, Nimble)
  const powerBonus = cards.reduce((sum, c) => sum + (c.power !== 'NONE' ? 1.2 : 0), 0);

  // Pontuação composta calibrada pelo terreno da etapa (escala ~65-95 por ciclista)
  let rawScore: number;
  switch (terrainFocus) {
    case 'FLAT':
      rawScore = totalEnergy * 0.5 + sprintRating * 0.45 + ascentRating * 0.05 + powerBonus;
      break;
    case 'MOUNTAIN':
      rawScore = totalEnergy * 0.35 + ascentRating * 0.55 + sprintRating * 0.1 + powerBonus;
      break;
    case 'HILLY':
      rawScore = totalEnergy * 0.4 + ascentRating * 0.35 + sprintRating * 0.25 + powerBonus;
      break;
    default:
      rawScore = totalEnergy * 0.45 + ascentRating * 0.28 + sprintRating * 0.27 + powerBonus;
      break;
  }

  return {
    id: archetype.key,
    slotLabel,
    profile: archetype.profile,
    ...(archetype.specialist ? { specialist: archetype.specialist } : {}),
    displayName: archetype.displayName,
    cardValuesSummary: summarizeCards(cards),
    totalEnergy,
    ascentRating: Math.round(ascentRating),
    sprintRating: Math.round(sprintRating),
    powerScore: Math.round(rawScore * 10) / 10,
    ...(archetype.swapInstruction ? { swapInstruction: archetype.swapInstruction } : {}),
  };
}

function getCandidatePools(poolKind: CompetitivePoolKind): {
  readonly slot1: readonly CandidateArchetype[];
  readonly slot2: readonly CandidateArchetype[];
  readonly slot3: readonly CandidateArchetype[];
} {
  if (poolKind === 'GRAND_TOUR_SPECIALISTS') {
    return {
      slot1: ROULEUR_SPECIALISTS,
      slot2: SPRINTEUR_SPECIALISTS,
      slot3: [...ROULEUR_SPECIALISTS, ...SPRINTEUR_SPECIALISTS],
    };
  }
  if (poolKind === 'ASYMMETRIC_PROFILES') {
    const rGroup = OSK_NONSTANDARD_PROFILES.filter((a) => a.slotGroup !== 'SPRINTEUR_CLASS');
    const sGroup = OSK_NONSTANDARD_PROFILES.filter((a) => a.slotGroup !== 'ROULEUR_CLASS');
    return {
      slot1: rGroup,
      slot2: sGroup,
      slot3: OSK_NONSTANDARD_PROFILES,
    };
  }
  // HYBRID_ALL
  return {
    slot1: [
      ...ROULEUR_SPECIALISTS,
      ...OSK_NONSTANDARD_PROFILES.filter((a) => a.slotGroup === 'ROULEUR_CLASS'),
    ],
    slot2: [
      ...SPRINTEUR_SPECIALISTS,
      ...OSK_NONSTANDARD_PROFILES.filter((a) => a.slotGroup === 'SPRINTEUR_CLASS'),
    ],
    slot3: [...ROULEUR_SPECIALISTS, ...SPRINTEUR_SPECIALISTS, ...OSK_NONSTANDARD_PROFILES],
  };
}

function pickFromPool(
  pool: readonly CandidateArchetype[],
  count: number,
  allowDuplicates: boolean,
  nextInt: NextIntFn,
): readonly CandidateArchetype[] {
  const result: CandidateArchetype[] = [];
  let bag = [...shuffleCards(pool, nextInt)];

  for (let i = 0; i < count; i += 1) {
    if (allowDuplicates) {
      result.push(pool[nextInt(pool.length)]!);
    } else {
      if (bag.length === 0) {
        bag = [...shuffleCards(pool, nextInt)];
      }
      result.push(bag.pop()!);
    }
  }
  return result;
}

export interface GenerateCompetitiveDraftParams {
  readonly players: readonly CompetitivePlayerSeed[];
  readonly ridersPerTeam: 2 | 3;
  readonly poolKind: CompetitivePoolKind;
  readonly balanceMode: CompetitiveBalanceMode;
  readonly terrainFocus: CompetitiveTerrainFocus;
  readonly allowDuplicates?: boolean;
  readonly nextInt: NextIntFn;
}

/**
 * Gera um sorteio de ciclistas fora do padrão para modo competitivo (2–6 jogadores)
 * garantindo balanceamento matemático de energia/força entre todas as equipes.
 */
export function generateBalancedCompetitiveDraft(
  params: GenerateCompetitiveDraftParams,
): CompetitiveDraftResult {
  const {
    players,
    ridersPerTeam,
    poolKind,
    balanceMode,
    terrainFocus,
    allowDuplicates = false,
    nextInt,
  } = params;

  if (players.length < 2) {
    throw new Error('O modo competitivo exige pelo menos 2 jogadores.');
  }

  const pools = getCandidatePools(poolKind);
  const pickOrderIndices = shuffleCards(
    players.map((_, idx) => idx + 1),
    nextInt,
  );

  // MODO 1: ESPELHO FORA DO PADRÃO (100% simétrico, mas com arquétipos aleatórios não-padrão!)
  if (balanceMode === 'MIRROR_NONSTANDARD') {
    const pick1 = pools.slot1[nextInt(pools.slot1.length)]!;
    const s2Filtered = pools.slot2.filter((a) => a.key !== pick1.key);
    const pick2 =
      (s2Filtered.length > 0 ? s2Filtered : pools.slot2)[
        nextInt(Math.max(1, s2Filtered.length || pools.slot2.length))
      ]!;
    const s3Filtered = pools.slot3.filter((a) => a.key !== pick1.key && a.key !== pick2.key);
    const pick3 =
      ridersPerTeam === 3
        ? (s3Filtered.length > 0 ? s3Filtered : pools.slot3)[
            nextInt(Math.max(1, s3Filtered.length || pools.slot3.length))
          ]!
        : null;

    const chosenArchetypes = pick3 ? [pick1, pick2, pick3] : [pick1, pick2];
    const evalRiders = chosenArchetypes.map((a, idx) =>
      evaluateArchetype(a, `Ciclista ${idx + 1}`, terrainFocus),
    );
    const teamEnergy = evalRiders.reduce((sum, r) => sum + r.totalEnergy, 0);
    const teamPowerScore =
      Math.round(evalRiders.reduce((sum, r) => sum + r.powerScore, 0) * 10) / 10;

    const teams: CompetitivePlayerTeam[] = players.map((p, idx) => ({
      playerId: p.id,
      playerName: p.name,
      colorHex: p.colorHex,
      riders: evalRiders,
      teamEnergy,
      teamPowerScore,
      draftPickOrder: pickOrderIndices[idx] ?? idx + 1,
    }));

    return {
      poolKind,
      balanceMode,
      terrainFocus,
      ridersPerTeam,
      teams,
      draftPool: [],
      maxPowerSpread: 0,
      fairnessLabel: 'EXCELENTE',
    };
  }

  // MODO 2: SNAKE DRAFT POOL (sorteia um pool comum balanceado + ordem cobra de escolha)
  if (balanceMode === 'SNAKE_DRAFT_POOL') {
    const neededPerGroup = players.length + 1;
    const pool1 = pickFromPool(pools.slot1, neededPerGroup, allowDuplicates, nextInt).map(
      (a, idx) => evaluateArchetype(a, `Slot A #${idx + 1}`, terrainFocus),
    );
    const pool2 = pickFromPool(pools.slot2, neededPerGroup, allowDuplicates, nextInt).map(
      (a, idx) => evaluateArchetype(a, `Slot B #${idx + 1}`, terrainFocus),
    );
    const pool3 =
      ridersPerTeam === 3
        ? pickFromPool(pools.slot3, neededPerGroup, allowDuplicates, nextInt).map((a, idx) =>
            evaluateArchetype(a, `Slot C #${idx + 1}`, terrainFocus),
          )
        : [];

    const draftPool = [...pool1, ...pool2, ...pool3].sort((a, b) => b.powerScore - a.powerScore);
    const teams: CompetitivePlayerTeam[] = players.map((p, idx) => ({
      playerId: p.id,
      playerName: p.name,
      colorHex: p.colorHex,
      riders: [],
      teamEnergy: 0,
      teamPowerScore: 0,
      draftPickOrder: pickOrderIndices[idx] ?? idx + 1,
    }));

    return {
      poolKind,
      balanceMode,
      terrainFocus,
      ridersPerTeam,
      teams,
      draftPool,
      maxPowerSpread: 0,
      fairnessLabel: 'EXCELENTE',
    };
  }

  // MODO 3 (PADRÃO): ASSIMÉTRICO EQUILIBRADO POR FORÇA/ENERGIA
  // Executa múltiplas amostras determinísticas pareando o slot 1 mais forte com o slot 2 complementar
  // (e slot 3 corretivo em times de 3) para minimizar a diferença entre o time mais forte e o mais fraco!
  const TRIALS = 40;
  let bestAssignment: DraftedRiderOption[][] = [];
  let bestSpread = Number.POSITIVE_INFINITY;

  for (let t = 0; t < TRIALS; t += 1) {
    const s1 = pickFromPool(pools.slot1, players.length, allowDuplicates, nextInt)
      .map((a) => evaluateArchetype(a, 'Ciclista 1', terrainFocus))
      .sort((a, b) => b.powerScore - a.powerScore);

    const s2 = pickFromPool(pools.slot2, players.length, allowDuplicates, nextInt)
      .map((a) => evaluateArchetype(a, 'Ciclista 2', terrainFocus))
      .sort((a, b) => a.powerScore - b.powerScore); // Ordem inversa para compensar s1!

    // Monta pares iniciais compensados
    const bundles: DraftedRiderOption[][] = players.map((_, i) => [s1[i]!, s2[i]!]);

    if (ridersPerTeam === 3) {
      // Ordena times atuais do mais forte para o mais fraco e atribui o 3º ciclista na ordem inversa!
      bundles.sort(
        (a, b) =>
          b.reduce((acc, r) => acc + r.powerScore, 0) -
          a.reduce((acc, r) => acc + r.powerScore, 0),
      );
      const s3 = pickFromPool(pools.slot3, players.length, allowDuplicates, nextInt)
        .map((a) => evaluateArchetype(a, 'Ciclista 3', terrainFocus))
        .sort((a, b) => a.powerScore - b.powerScore);
      bundles.forEach((teamRiders, idx) => {
        teamRiders.push(s3[idx]!);
      });
    }

    const totals = bundles.map((b) => b.reduce((sum, r) => sum + r.powerScore, 0));
    const spread = Math.max(...totals) - Math.min(...totals);

    if (spread < bestSpread) {
      bestSpread = spread;
      bestAssignment = bundles;
    }
  }

  // Embaralha qual jogador recebe qual bundle equilibrado para evitar viés de posição na lista
  const shuffledBundles = shuffleCards(bestAssignment, nextInt);
  const roundedSpread = Math.round(bestSpread * 10) / 10;

  const teams: CompetitivePlayerTeam[] = players.map((p, idx) => {
    const riders = shuffledBundles[idx] ?? [];
    const teamEnergy = riders.reduce((sum, r) => sum + r.totalEnergy, 0);
    const teamPowerScore =
      Math.round(riders.reduce((sum, r) => sum + r.powerScore, 0) * 10) / 10;
    return {
      playerId: p.id,
      playerName: p.name,
      colorHex: p.colorHex,
      riders,
      teamEnergy,
      teamPowerScore,
      draftPickOrder: pickOrderIndices[idx] ?? idx + 1,
    };
  });

  const fairnessLabel: 'EXCELENTE' | 'BOM' | 'VARIADO' =
    roundedSpread <= 4.5 ? 'EXCELENTE' : roundedSpread <= 9 ? 'BOM' : 'VARIADO';

  return {
    poolKind,
    balanceMode,
    terrainFocus,
    ridersPerTeam,
    teams,
    draftPool: [],
    maxPowerSpread: roundedSpread,
    fairnessLabel,
  };
}

/**
 * Seleciona aleatoriamente uma etapa dos catálogos compatível com o foco de terreno escolhido.
 */
export function pickRandomStageByTerrain(
  stages: readonly StageBlueprint[],
  terrainFocus: CompetitiveTerrainFocus,
  nextInt: NextIntFn,
): StageBlueprint {
  const roadStages = stages.filter((s) => !s.isTimeTrial);
  const source = roadStages.length > 0 ? roadStages : stages;

  if (terrainFocus === 'BALANCED') {
    return source[nextInt(source.length)]!;
  }

  const matching = source.filter((s) => compileTrack(s).classification === terrainFocus);
  const pool = matching.length > 0 ? matching : source;
  return pool[nextInt(pool.length)]!;
}

/**
 * Sorteia os tokens Météo para uma etapa competitiva na mesa (modo oficial 13 tokens ou OSK 2d6).
 */
export function rollCompetitiveStageMeteo(
  blueprint: StageBlueprint,
  useOsk2d6: boolean,
  nextInt: NextIntFn,
  roll2d6: () => number,
): CompetitiveStageMeteo {
  const compiled = compileTrack(blueprint);
  const weather = useOsk2d6
    ? (blueprint.baseWeatherHint ?? resolveInitialOskWeather(roll2d6()))
    : 'CLOUD';
  const nextWeather = resolveNextOskWeather(weather, roll2d6());
  const mode = useOsk2d6 ? 'OSK_SOLO' : 'OFFICIAL_GRAND_TOUR';
  const tokensMap = dealMeteoTokens(mode, weather, compiled.straightTileIndices, nextInt);

  const straightTokens = Object.entries(tokensMap).map(([tileIdxStr, token]) => {
    const tileIndex = Number(tileIdxStr);
    const firstSq = compiled.squares.find((sq) => sq.tileIndex === tileIndex);
    return {
      tileIndex,
      tileCode: firstSq?.tileCode ?? '?',
      token,
    };
  });

  return {
    stageId: blueprint.id,
    stageName: blueprint.name,
    weather,
    nextWeather,
    straightTokens,
  };
}
