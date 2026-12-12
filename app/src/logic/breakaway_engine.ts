import type { EnergyCard, RiderDeck } from '../models/deck';
import type { BreakawayBidSummary, RiderState } from '../models/race';
import { createExhaustionCard, shuffleCards, type NextIntFn } from './deck_builder';

export interface PlayerBreakawayBid {
  readonly riderId: string;
  readonly firstCard: number;
  readonly secondCard: number;
}

export interface BreakawayResolution {
  readonly updatedRiders: readonly RiderState[];
  readonly summary: readonly BreakawayBidSummary[];
}

function drawNonPowerCard(
  deck: readonly EnergyCard[],
): { readonly card: EnergyCard; readonly remaining: readonly EnergyCard[] } | null {
  const idx = deck.findIndex((c) => c.power === 'NONE' && !c.isExhaustion);
  const chosenIdx = idx !== -1 ? idx : 0;
  const card = deck[chosenIdx];
  if (!card) {
    return null;
  }
  const remaining = [...deck.slice(0, chosenIdx), ...deck.slice(chosenIdx + 1)];
  return { card, remaining };
}

/**
 * Resolve o leilão de Breakaway OSK (Rules_2026.06.pdf p. 4):
 * - Todos os bots participam, EXCETO Peloton e Gruppetto.
 * - 2 rodadas evitando cartas com poder; bots podem dar lance até 11
 *   (se 2ª carta fizer total > 11, compra outra mantendo a 1ª).
 * - Baroudeur adiciona +1 ao seu total.
 * - Máximo 1 ciclista por time entra na fuga (top `maxWinners`, padrão 2).
 * - Bot vencedor recebe +1 Exhaustion no baralho e perde as 2 cartas usadas no lance.
 */
export function resolveOskBreakaway(
  riders: readonly RiderState[],
  playerBid: PlayerBreakawayBid | null,
  breakawaySquareIndex: number,
  maxWinners: number,
  nextInt: NextIntFn,
): BreakawayResolution {
  interface InternalBid {
    readonly riderId: string;
    readonly riderName: string;
    readonly teamId: string;
    readonly isHuman: boolean;
    readonly firstCard: number;
    readonly secondCard: number;
    readonly baroudeurBonus: number;
    readonly totalBid: number;
    readonly usedCardIds: readonly string[];
    readonly startSquare: number;
    readonly startLane: number;
  }

  const bids: InternalBid[] = [];

  if (playerBid) {
    const humanRider = riders.find((r) => r.id === playerBid.riderId && r.isHuman);
    if (humanRider) {
      const baroudeurBonus = humanRider.profile === 'BAROUDEUR' ? 1 : 0;
      bids.push({
        riderId: humanRider.id,
        riderName: humanRider.name,
        teamId: humanRider.teamId,
        isHuman: true,
        firstCard: playerBid.firstCard,
        secondCard: playerBid.secondCard,
        baroudeurBonus,
        totalBid: playerBid.firstCard + playerBid.secondCard + baroudeurBonus,
        usedCardIds: [],
        startSquare: humanRider.squareIndex,
        startLane: humanRider.lane,
      });
    }
  }

  // Bots elegíveis: todos exceto Peloton e Gruppetto
  for (const rider of riders) {
    if (rider.isHuman || rider.isGruppetto || rider.profile === 'PELOTON' || !rider.deck) {
      continue;
    }

    const firstDraw = drawNonPowerCard(rider.deck.drawPile);
    if (!firstDraw) {
      continue;
    }
    const baroudeurBonus = rider.profile === 'BAROUDEUR' ? 1 : 0;
    const firstVal = firstDraw.card.value;

    // 2ª compra: se somar > 11 (contando bônus Baroudeur), procura outra mantendo a 1ª
    let pool = firstDraw.remaining;
    let secondCard: EnergyCard | null = null;
    for (let attempts = 0; attempts < pool.length; attempts += 1) {
      const nextDraw = drawNonPowerCard(pool);
      if (!nextDraw) {
        break;
      }
      if (firstVal + nextDraw.card.value + baroudeurBonus <= 11) {
        secondCard = nextDraw.card;
        break;
      }
      pool = nextDraw.remaining;
      if (attempts === pool.length - 1) {
        secondCard = nextDraw.card;
      }
    }

    if (!secondCard) {
      const fallback = drawNonPowerCard(firstDraw.remaining);
      if (!fallback) {
        continue;
      }
      secondCard = fallback.card;
    }

    bids.push({
      riderId: rider.id,
      riderName: rider.name,
      teamId: rider.teamId,
      isHuman: false,
      firstCard: firstVal,
      secondCard: secondCard.value,
      baroudeurBonus,
      totalBid: firstVal + secondCard.value + baroudeurBonus,
      usedCardIds: [firstDraw.card.id, secondCard.id],
      startSquare: rider.squareIndex,
      startLane: rider.lane,
    });
  }

  // Ordenar: maior lance; empate favorecendo quem larga mais atrás e mais à esquerda (regra oficial Peloton)
  const sorted = [...bids].sort((a, b) => {
    if (b.totalBid !== a.totalBid) {
      return b.totalBid - a.totalBid;
    }
    if (a.startSquare !== b.startSquare) {
      return a.startSquare - b.startSquare;
    }
    return b.startLane - a.startLane;
  });

  const winningTeams = new Set<string>();
  const winners: InternalBid[] = [];
  for (const bid of sorted) {
    if (winners.length >= maxWinners) {
      break;
    }
    if (winningTeams.has(bid.teamId)) {
      continue;
    }
    winningTeams.add(bid.teamId);
    winners.push(bid);
  }

  const winnerIds = new Set(winners.map((w) => w.riderId));

  const updatedRiders = riders.map((rider) => {
    const winRank = winners.findIndex((w) => w.riderId === rider.id);
    if (winRank === -1) {
      // Perdeu o leilão: recicla e reembaralha o deck do bot
      if (!rider.isHuman && rider.deck) {
        return {
          ...rider,
          deck: {
            ...rider.deck,
            drawPile: shuffleCards(rider.deck.drawPile, nextInt),
          },
        };
      }
      return rider;
    }

    const winningBid = winners[winRank]!;
    let nextDeck: RiderDeck | null = rider.deck;
    if (!rider.isHuman && rider.deck) {
      const withoutBidCards = rider.deck.drawPile.filter(
        (c) => !winningBid.usedCardIds.includes(c.id),
      );
      const exhCard = createExhaustionCard(`${rider.id}-exh-ba`);
      nextDeck = {
        ...rider.deck,
        drawPile: shuffleCards([...withoutBidCards, exhCard], nextInt),
        exhaustionAdded: rider.deck.exhaustionAdded + 1,
      };
    }

    return {
      ...rider,
      squareIndex: breakawaySquareIndex,
      lane: winRank, // maior lance fica na faixa 0 (direita)
      inBreakaway: true,
      exhaustionTaken: rider.isHuman ? rider.exhaustionTaken + 2 : rider.exhaustionTaken + 1,
      deck: nextDeck,
    };
  });

  const summary: BreakawayBidSummary[] = sorted.map((b) => ({
    riderId: b.riderId,
    riderName: b.riderName,
    teamId: b.teamId,
    firstCard: b.firstCard,
    secondCard: b.secondCard,
    baroudeurBonus: b.baroudeurBonus,
    totalBid: b.totalBid,
    wonBreakaway: winnerIds.has(b.riderId),
  }));

  return { updatedRiders, summary };
}
