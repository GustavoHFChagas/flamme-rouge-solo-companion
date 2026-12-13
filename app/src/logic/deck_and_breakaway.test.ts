import { describe, expect, it } from 'vitest';
import type { RiderState } from '../models/race';
import { resolveOskBreakaway } from './breakaway_engine';
import { buildRiderDeck } from './deck_builder';

function createTestRng(seed = 42) {
  let s = seed;
  return (max: number) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s % max;
  };
}

describe('deck_builder & breakaway_engine', () => {
  it('monta os 6 perfis canônicos com a soma exata (incluindo Sprinteur oficial 69)', () => {
    const rng = createTestRng(1);
    const sumDeck = (profile: Parameters<typeof buildRiderDeck>[0]['profile']) =>
      buildRiderDeck({ riderId: 'r', profile, nextInt: rng }).drawPile.reduce(
        (acc, c) => acc + c.value,
        0,
      );

    expect(sumDeck('ROULEUR')).toBe(75);
    expect(sumDeck('SPRINTEUR')).toBe(69);
    expect(sumDeck('BAROUDEUR')).toBe(72);
    expect(sumDeck('PUNCHEUR')).toBe(72);
    expect(sumDeck('GRIMPEUR')).toBe(69);

    const peloton = buildRiderDeck({ riderId: 'p', profile: 'PELOTON', nextInt: rng });
    expect(peloton.drawPile).toHaveLength(17);
    expect(peloton.drawPile.filter((c) => c.isAttack29)).toHaveLength(2);
  });

  it('aplica corretamente Especialista Mountaineer em Puncheur (exemplo oficial OSK p. 2: troca 3 e 8 por 7+)', () => {
    const rng = createTestRng(7);
    const deck = buildRiderDeck({
      riderId: 'pun',
      profile: 'PUNCHEUR',
      specialist: 'SPRINTEUR_MOUNTAINEER',
      nextInt: rng,
    });
    // Base Puncheur tem 15 cartas; remove 3 e 8 (-2), adiciona 7+ (+1) = 14 cartas
    expect(deck.drawPile).toHaveLength(14);
    expect(deck.drawPile.some((c) => c.value === 7 && c.ascentBonus === 1)).toBe(true);
  });

  it('encurta baralho corretamente no Time Trial (1/3 e 2/3) mantendo 1/3 das exhaustions', () => {
    const rng = createTestRng(3);
    const itt13 = buildRiderDeck({
      riderId: 'r1',
      profile: 'ROULEUR',
      extraExhaustion: 5,
      ittFraction: 'ONE_THIRD',
      nextInt: rng,
    });
    // Remove 1 de cada (5 cartas) -> 10 energia + floor(5/3)=1 exhaustion = 11
    expect(itt13.drawPile).toHaveLength(11);
    expect(itt13.drawPile.filter((c) => c.isExhaustion)).toHaveLength(1);

    const itt23 = buildRiderDeck({
      riderId: 'r2',
      profile: 'ROULEUR',
      extraExhaustion: 6,
      ittFraction: 'TWO_THIRDS',
      nextInt: rng,
    });
    // Remove 2 de cada (10 cartas) -> 5 energia + floor(6/3)=2 exhaustions = 7
    expect(itt23.drawPile).toHaveLength(7);
  });

  it('resolve Breakaway OSK respeitando teto 11, bônus +1 Baroudeur, exclusão de Peloton e +1 Exhaustion ao vencedor', () => {
    const rng = createTestRng(12);
    const riders: RiderState[] = [
      {
        id: 'human-r',
        name: 'Seu Rouleur',
        shortCode: 'R',
        teamId: 'player',
        teamName: 'Seu Time',
        teamKind: 'PLAYER',
        colorHex: '#ef4444',
        profile: 'ROULEUR',
        isHuman: true,
        isGruppetto: false,
        squareIndex: 3,
        lane: 0,
        crashed: false,
        finished: false,
        finishTurn: null,
        finishOrder: null,
        bonusDrawNextTurn: 0,
        deck: null,
        combativeTokens: 0,
        sprintPoints: 0,
        komPoints: 0,
        inBreakaway: false,
        exhaustionTaken: 0,
      },
      {
        id: 'bot-bar',
        name: 'Bot Baroudeur',
        shortCode: 'Ba',
        teamId: 'bot-b',
        teamName: 'Bot B',
        teamKind: 'BOT_OSK_B',
        colorHex: '#3b82f6',
        profile: 'BAROUDEUR',
        isHuman: false,
        isGruppetto: false,
        squareIndex: 2,
        lane: 0,
        crashed: false,
        finished: false,
        finishTurn: null,
        finishOrder: null,
        bonusDrawNextTurn: 0,
        deck: buildRiderDeck({ riderId: 'bot-bar', profile: 'BAROUDEUR', nextInt: rng }),
        combativeTokens: 0,
        sprintPoints: 0,
        komPoints: 0,
        inBreakaway: false,
        exhaustionTaken: 0,
      },
      {
        id: 'bot-pel',
        name: 'Bot Peloton',
        shortCode: 'Pe',
        teamId: 'bot-b',
        teamName: 'Bot B',
        teamKind: 'BOT_OSK_B',
        colorHex: '#3b82f6',
        profile: 'PELOTON',
        isHuman: false,
        isGruppetto: false,
        squareIndex: 3,
        lane: 1,
        crashed: false,
        finished: false,
        finishTurn: null,
        finishOrder: null,
        bonusDrawNextTurn: 0,
        deck: buildRiderDeck({ riderId: 'bot-pel', profile: 'PELOTON', nextInt: rng }),
        combativeTokens: 0,
        sprintPoints: 0,
        komPoints: 0,
        inBreakaway: false,
        exhaustionTaken: 0,
      },
    ];

    const res = resolveOskBreakaway(
      riders,
      { riderId: 'human-r', firstCard: 5, secondCard: 6 },
      9,
      2,
      rng,
    );

    // Peloton nunca participa do leilão
    expect(res.summary.some((s) => s.riderId === 'bot-pel')).toBe(false);
    // Baroudeur soma +1 e respeita teto <= 11
    const barBid = res.summary.find((s) => s.riderId === 'bot-bar')!;
    expect(barBid.baroudeurBonus).toBe(1);
    expect(barBid.totalBid).toBeLessThanOrEqual(11);

    // Ambos (1 por time) entram na casa 9 de breakaway e bot recebe +1 exhaustion
    const updatedBar = res.updatedRiders.find((r) => r.id === 'bot-bar')!;
    expect(updatedBar.inBreakaway).toBe(true);
    expect(updatedBar.squareIndex).toBe(9);
    expect(updatedBar.deck?.exhaustionAdded).toBe(1);
  });
});
