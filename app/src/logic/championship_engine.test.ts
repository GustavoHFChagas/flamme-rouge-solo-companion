import { describe, expect, it } from 'vitest';
import type { TourCatalog } from '../models/tour';
import {
  completeStageAndAdvance,
  computeStageSummary,
  computeTeamStandings,
  createTourChampionship,
  selectChampionshipStage,
  sortStandingsByCombative,
  sortStandingsByGc,
} from './championship_engine';
import { buildCustomStageBlueprint } from './track_compiler';

function createRng(seed = 13) {
  let s = seed;
  const nextInt = (max: number) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s % max;
  };
  const roll2d6 = () => nextInt(6) + 1 + (nextInt(6) + 1);
  return { nextInt, roll2d6 };
}

function makeMiniCatalog(): TourCatalog {
  return {
    id: 'mini-tour',
    name: 'Mini Tour de Teste',
    year: 2026,
    region: 'França',
    description: '2 etapas para teste de campeonato',
    accentHex: '#facc15',
    stages: [
      {
        ...buildCustomStageBlueprint('Etapa 1', '1 2 b c v'),
        id: 'mini-1',
        tourId: 'mini-tour',
        stageNumber: 1,
        restDayAfter: false,
      },
      {
        ...buildCustomStageBlueprint('Etapa 2', '1 2 N C V'),
        id: 'mini-2',
        tourId: 'mini-tour',
        stageNumber: 2,
        restDayAfter: true,
      },
    ],
  };
}

describe('championship_engine (Modo Campeonato / Grand Tour)', () => {
  it('calcula GC com regra de grupo conectado, bônus -10s Top 2, Tour Points e Super Combativo', () => {
    const rng = createRng(7);
    const catalog = makeMiniCatalog();
    const champ = createTourChampionship({
      id: 'champ-1',
      catalog,
      config: {
        mode: 'OSK_SOLO',
        useMuscleBots: false,
        useSpecialists: false,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 0,
      },
      ...rng,
    });

    const race = champ.activeRace!;
    const fin = race.track.finishLineIndex;

    // Simula chegada:
    // 1º player-spr (casa fin+3, turno 5, 3 tokens combativo)
    // 2º botA-spr (casa fin+2, turno 5 -> conectado ao 1º! Mesmo tempo base + bônus -10s!)
    // 3º player-rlr (casa fin+0, turno 5 -> gap de 1 casa vazia, não conectado -> +30s!)
    const simulated = {
      ...race,
      turn: 5,
      phase: 'FINISHED' as const,
      riders: race.riders.map((r) => {
        if (r.id === 'player-spr') {
          return {
            ...r,
            squareIndex: fin + 3,
            finished: true,
            finishTurn: 5,
            finishOrder: 1,
            combativeTokens: 3,
            exhaustionTaken: 3,
          };
        }
        if (r.id === 'botA-spr') {
          return {
            ...r,
            squareIndex: fin + 2,
            finished: true,
            finishTurn: 5,
            finishOrder: 2,
            combativeTokens: 3,
            inBreakaway: true, // Desempate Super Combativo OSK favorece quem esteve na fuga!
          };
        }
        if (r.id === 'player-rlr') {
          return {
            ...r,
            squareIndex: fin,
            finished: true,
            finishTurn: 5,
            finishOrder: 3,
          };
        }
        return {
          ...r,
          squareIndex: fin,
          finished: true,
          finishTurn: 6,
          finishOrder: 4,
        };
      }),
    };

    const summary = computeStageSummary(simulated, catalog.stages[0]!, champ.standings);
    const r1 = summary.results.find((r) => r.riderId === 'player-spr')!;
    const r2 = summary.results.find((r) => r.riderId === 'botA-spr')!;
    const r3 = summary.results.find((r) => r.riderId === 'player-rlr')!;

    // 1º e 2º estavam conectados e ambos ganham -10s de bônus -> mesmo tempo!
    expect(r1.stageTimeSeconds).toBe(-10);
    expect(r2.stageTimeSeconds).toBe(-10);
    // 3º não conectado (+30s de diferença de 3 casas) e sem bônus
    expect(r3.stageTimeSeconds).toBe(30);
    // Tour Points 3 / 2 / 1
    expect(r1.tourPointsEarned).toBe(3);
    expect(r2.tourPointsEarned).toBe(2);
    expect(r3.tourPointsEarned).toBe(1);
    // Desempate Super Combativo favorece quem esteve no Breakaway (botA-spr)
    expect(summary.combativeWinnerId).toBe('botA-spr');
    // Exhaustion carregada: humano tomou 3 -> mantém ceil(3/2) = 2
    expect(r1.exhaustionNextStage).toBe(2);
  });

  it('avança da Etapa 1 para Etapa 2 mantendo cores, atualizando GC e encerrando campeonato com bônus final de TP', () => {
    const rng = createRng(19);
    const catalog = makeMiniCatalog();
    const champ = createTourChampionship({
      id: 'champ-2',
      catalog,
      config: {
        mode: 'OSK_SOLO',
        useMuscleBots: false,
        useSpecialists: false,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 0,
      },
      ...rng,
    });

    const race1 = champ.activeRace!;
    const fin1 = race1.track.finishLineIndex;
    const finishedRace1 = {
      ...race1,
      turn: 4,
      phase: 'FINISHED' as const,
      riders: race1.riders.map((r, idx) => ({
        ...r,
        colorHex: r.id === 'player-spr' ? '#ec4899' : r.colorHex,
        squareIndex: fin1 + (idx === 0 ? 3 : 0),
        finished: true,
        finishTurn: idx === 0 ? 4 : 5,
        finishOrder: idx + 1,
        combativeTokens: idx === 0 ? 2 : 0,
      })),
    };

    const stage2Champ = completeStageAndAdvance({
      championship: { ...champ, activeRace: finishedRace1 },
      catalog,
      ...rng,
    });

    expect(stage2Champ.currentStageIndex).toBe(1);
    expect(stage2Champ.completedStages).toHaveLength(1);
    expect(stage2Champ.activeRace?.stageId).toBe('mini-2');
    // Cor customizada rosa preservada automaticamente na Etapa 2!
    expect(
      stage2Champ.activeRace?.riders.find((r) => r.id === 'player-spr')?.colorHex,
    ).toBe('#ec4899');
    // Líder da GC tem 0s
    const gcLeader = sortStandingsByGc(stage2Champ.standings)[0]!;
    expect(gcLeader.gcTimeSeconds).toBe(0);
    // Super Combativo acumulado
    expect(sortStandingsByCombative(stage2Champ.standings)[0]!.combativeStagePoints).toBe(1);

    // Conclui Etapa 2 -> encerra campeonato e atribui bônus final de GC (+3 TP ao líder)
    const race2 = stage2Champ.activeRace!;
    const finishedRace2 = {
      ...race2,
      turn: 6,
      phase: 'FINISHED' as const,
      riders: race2.riders.map((r, idx) => ({
        ...r,
        squareIndex: race2.track.finishLineIndex,
        finished: true,
        finishTurn: 6,
        finishOrder: idx + 1,
      })),
    };

    const doneChamp = completeStageAndAdvance({
      championship: { ...stage2Champ, activeRace: finishedRace2 },
      catalog,
      ...rng,
    });

    expect(doneChamp.status).toBe('COMPLETED');
    expect(doneChamp.activeRace).toBeNull();
    expect(doneChamp.completedStages).toHaveLength(2);
    const finalLeader = sortStandingsByGc(doneChamp.standings)[0]!;
    expect(finalLeader.tourPoints).toBeGreaterThanOrEqual(6); // 3 (E1) + 3 (GC final)
  });

  it('permite selecionar/pular para qualquer etapa do campeonato preservando cores e classificação', () => {
    const rng = createRng(31);
    const catalog = makeMiniCatalog();
    const champ = createTourChampionship({
      id: 'champ-jump',
      catalog,
      config: {
        mode: 'OSK_SOLO',
        useMuscleBots: false,
        useSpecialists: false,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 0,
      },
      ...rng,
    });

    const withColor: typeof champ = {
      ...champ,
      standings: champ.standings.map((s) =>
        s.riderId === 'player-spr' ? { ...s, colorHex: '#22c55e' } : s,
      ),
    };

    const jumped = selectChampionshipStage({
      championship: withColor,
      catalog,
      stageIndex: 1,
      ...rng,
    });

    expect(jumped.currentStageIndex).toBe(1);
    expect(jumped.activeRace?.stageId).toBe('mini-2');
    expect(jumped.activeRace?.riders.find((r) => r.id === 'player-spr')?.colorHex).toBe('#22c55e');
  });

  it('embaralha automaticamente as cartas de Exhaustion acumuladas no baralho do bot vencedor na etapa seguinte', () => {
    const rng = createRng(55);
    const catalog = makeMiniCatalog();
    const champ = createTourChampionship({
      id: 'champ-exh',
      catalog,
      config: {
        mode: 'OSK_SOLO',
        useMuscleBots: false,
        useSpecialists: false,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 0,
      },
      ...rng,
    });

    const race1 = champ.activeRace!;
    const fin1 = race1.track.finishLineIndex;

    // Simula Bot A Sprinteur vencendo a Etapa 1 (no OSK, bot vencedor ganha +1 Exhaustion acumulada)
    const finishedRace1 = {
      ...race1,
      turn: 5,
      phase: 'FINISHED' as const,
      riders: race1.riders.map((r, idx) => ({
        ...r,
        squareIndex: r.id === 'botA-spr' ? fin1 + 3 : fin1,
        finished: true,
        finishTurn: r.id === 'botA-spr' ? 5 : 6,
        finishOrder: r.id === 'botA-spr' ? 1 : idx + 2,
      })),
    };

    const stage2Champ = completeStageAndAdvance({
      championship: { ...champ, activeRace: finishedRace1 },
      catalog,
      ...rng,
    });

    const botAStanding = stage2Champ.standings.find((s) => s.riderId === 'botA-spr')!;
    expect(botAStanding.carriedExhaustion).toBe(1);

    const botARiderStage2 = stage2Champ.activeRace!.riders.find((r) => r.id === 'botA-spr')!;
    const exhInBotDeck = botARiderStage2.deck!.drawPile.filter((c) => c.isExhaustion);
    expect(exhInBotDeck).toHaveLength(1);
    expect(botARiderStage2.deck!.drawPile).toHaveLength(16); // 15 normais + 1 Exhaustion carregada
  });

  it('calcula Classificação por Equipes, preserva playerSpecialists e aplica trait IRON_LUNGS', () => {
    const rng = createRng(73);
    const catalog = makeMiniCatalog();
    const champ = createTourChampionship({
      id: 'champ-phase4',
      catalog,
      config: {
        mode: 'OSK_SOLO',
        useMuscleBots: false,
        useSpecialists: true,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 0,
        playerSpecialists: {
          'player-spr': 'SPRINTEUR_DESCENDEUR',
          'player-grm': 'ROULEUR_GRIMPEUR',
        },
        playerTraits: {
          'player-spr': 'IRON_LUNGS',
        },
      },
      ...rng,
    });

    expect(champ.activeRace?.riders.find((r) => r.id === 'player-spr')?.specialist).toBe(
      'SPRINTEUR_DESCENDEUR',
    );
    expect(champ.activeRace?.riders.find((r) => r.id === 'player-grm')?.specialist).toBe(
      'ROULEUR_GRIMPEUR',
    );

    const race1 = champ.activeRace!;
    const fin = race1.track.finishLineIndex;
    const finishedRace = {
      ...race1,
      turn: 4,
      phase: 'FINISHED' as const,
      riders: race1.riders.map((r, idx) => ({
        ...r,
        squareIndex: r.teamId === 'player' ? fin + 2 : fin,
        finished: true,
        finishTurn: r.teamId === 'player' ? 4 : 5,
        finishOrder: idx + 1,
        exhaustionTaken: r.id === 'player-spr' ? 4 : 0, // ceil(4/2)=2, menos 1 de IRON_LUNGS = 1!
      })),
    };

    const next = completeStageAndAdvance({
      championship: { ...champ, activeRace: finishedRace },
      catalog,
      ...rng,
    });

    // IRON_LUNGS descontou 1 Exhaustion extra
    expect(next.standings.find((s) => s.riderId === 'player-spr')?.carriedExhaustion).toBe(1);
    // Especialista preservado na etapa 2
    expect(next.activeRace?.riders.find((r) => r.id === 'player-spr')?.specialist).toBe(
      'SPRINTEUR_DESCENDEUR',
    );
    // Classificação por Equipes coloca Seu Time em 1º com gap 0s
    const teams = computeTeamStandings(next.standings);
    expect(teams).toHaveLength(3);
    expect(teams[0]?.teamId).toBe('player');
    expect(teams[0]?.gapSeconds).toBe(0);
    expect(teams[1]!.gapSeconds).toBeGreaterThan(0);
  });
});
