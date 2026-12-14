import { describe, expect, it } from 'vitest';
import { applyLongRaceRefresh } from './refresh_engine';
import { createStageRace } from './stage_setup';
import { buildCustomStageBlueprint } from './track_compiler';

function createRng(seed = 17) {
  let s = seed;
  const nextInt = (max: number) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s % max;
  };
  const roll2d6 = () => nextInt(6) + 1 + (nextInt(6) + 1);
  return { nextInt, roll2d6 };
}

describe('refresh_engine (Long Race Refresh OSK)', () => {
  it('recompõe decks dos bots até energia >= 24, atualiza Météo e grava snapshot de Undo', () => {
    const rng = createRng(41);
    const bp = {
      ...buildCustomStageBlueprint('Long Race Teste', '1 2 b c d f l m v'),
      isLongRace: true,
    };
    const race = createStageRace({
      id: 'long-1',
      blueprint: bp,
      mode: 'OSK_SOLO',
      weather: 'SUN',
      nextWeather: 'CLOUD',
      useMuscleBots: false,
      useSpecialists: false,
      nextInt: rng.nextInt,
    });

    // Simula botA-spr tendo gasto quase todo o deck (sobraram apenas 2 cartas no drawPile)
    const depletedRace = {
      ...race,
      phase: 'RACING' as const,
      turn: 8,
      riders: race.riders.map((r) => {
        if (r.id !== 'botA-spr' || !r.deck) return r;
        const kept = r.deck.drawPile.slice(0, 2);
        const spent = r.deck.drawPile.slice(2);
        return {
          ...r,
          deck: {
            ...r.deck,
            drawPile: kept,
            playedCards: spent,
          },
        };
      }),
    };

    const refreshed = applyLongRaceRefresh(depletedRace, rng.nextInt, rng.roll2d6);

    const bot = refreshed.riders.find((r) => r.id === 'botA-spr')!;
    const newEnergy = bot.deck!.drawPile.reduce((sum, c) => sum + c.value, 0);

    expect(refreshed.refreshesApplied).toBe(1);
    expect(newEnergy).toBeGreaterThanOrEqual(24);
    expect(bot.deck!.drawPile.length).toBeGreaterThan(2);
    expect(refreshed.history).toHaveLength(1);
    expect(refreshed.lastTurnEvents[0]?.message).toContain('Refresh de Long Race');
  });
});
