import { describe, expect, it } from 'vitest';
import {
  generateBalancedCompetitiveDraft,
  pickRandomStageByTerrain,
  rollCompetitiveStageMeteo,
} from './competitive_draft';
import { TOUR_CATALOGS } from './tour_catalogs';

function createRng(seed = 23) {
  let s = seed;
  const nextInt = (max: number) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s % max;
  };
  const roll2d6 = () => nextInt(6) + 1 + (nextInt(6) + 1);
  return { nextInt, roll2d6 };
}

const FOUR_PLAYERS = [
  { id: 'p1', name: 'Gustavo', colorHex: '#dc2626' },
  { id: 'p2', name: 'Ana', colorHex: '#2563eb' },
  { id: 'p3', name: 'Lucas', colorHex: '#16a34a' },
  { id: 'p4', name: 'Mariana', colorHex: '#eab308' },
] as const;

describe('competitive_draft (Sorteador Balanceado & Helper Competitivo)', () => {
  it('gera times assimétricos fora do padrão fortemente equilibrados para 4 jogadores', () => {
    const rng = createRng(101);
    const result = generateBalancedCompetitiveDraft({
      players: FOUR_PLAYERS,
      ridersPerTeam: 2,
      poolKind: 'GRAND_TOUR_SPECIALISTS',
      balanceMode: 'BALANCED_ASYMMETRIC',
      terrainFocus: 'MOUNTAIN',
      nextInt: rng.nextInt,
    });

    expect(result.teams).toHaveLength(4);
    // Todos os jogadores recebem 2 ciclistas com especialistas definidos e resumo de cartas
    for (const team of result.teams) {
      expect(team.riders).toHaveLength(2);
      expect(team.teamEnergy).toBeGreaterThan(100);
      for (const r of team.riders) {
        expect(r.specialist).toBeDefined();
        expect(r.cardValuesSummary.length).toBeGreaterThan(5);
      }
    }
    // O algoritmo minimax mantém o desvio de força super apertado
    expect(result.maxPowerSpread).toBeLessThanOrEqual(6);
    // Ordem de largada contém 1..4 sem duplicatas
    expect([...result.teams.map((t) => t.draftPickOrder)].sort()).toEqual([1, 2, 3, 4]);
  });

  it('suporta modo Espelho Fora do Padrão (spread exatamente 0) e times de 3 ciclistas', () => {
    const rng = createRng(202);
    const result = generateBalancedCompetitiveDraft({
      players: FOUR_PLAYERS.slice(0, 3),
      ridersPerTeam: 3,
      poolKind: 'HYBRID_ALL',
      balanceMode: 'MIRROR_NONSTANDARD',
      terrainFocus: 'HILLY',
      nextInt: rng.nextInt,
    });

    expect(result.maxPowerSpread).toBe(0);
    expect(result.fairnessLabel).toBe('EXCELENTE');
    const firstSignature = result.teams[0]!.riders.map((r) => r.id);
    expect(firstSignature).toHaveLength(3);
    for (const team of result.teams) {
      expect(team.riders.map((r) => r.id)).toEqual(firstSignature);
    }
  });

  it('gera pool balanceado para Snake Draft ao vivo na mesa', () => {
    const rng = createRng(303);
    const result = generateBalancedCompetitiveDraft({
      players: FOUR_PLAYERS,
      ridersPerTeam: 2,
      poolKind: 'ASYMMETRIC_PROFILES',
      balanceMode: 'SNAKE_DRAFT_POOL',
      terrainFocus: 'BALANCED',
      nextInt: rng.nextInt,
    });

    expect(result.draftPool.length).toBeGreaterThanOrEqual(8);
    expect(result.teams).toHaveLength(4);
  });

  it('sorteia etapa aleatória por terreno e distribui tokens Météo para as retas da pista', () => {
    const rng = createRng(404);
    const allStages = TOUR_CATALOGS.flatMap((c) => c.stages);
    const picked = pickRandomStageByTerrain(allStages, 'MOUNTAIN', rng.nextInt);
    expect(picked.isTimeTrial).toBeFalsy();

    const meteo = rollCompetitiveStageMeteo(picked, true, rng.nextInt, rng.roll2d6);
    expect(meteo.stageId).toBe(picked.id);
    expect(meteo.straightTokens.length).toBeGreaterThan(0);
  });
});
