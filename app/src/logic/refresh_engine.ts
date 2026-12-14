import type { EnergyCard } from '../models/deck';
import type { StageRaceSnapshot, StageRaceState, TurnEvent } from '../models/race';
import { shuffleCards, type NextIntFn } from './deck_builder';
import { dealMeteoTokens, resolveNextOskWeather } from './weather_and_stage';

export type Roll2d6Fn = () => number;

const TARGET_REFRESH_ENERGY = 24;

/**
 * Aplica a regra oficial de Long Race / Extended Stage (Refresh):
 * 1. Para cada bot com deck ativo (não finalizado), embaralha as cartas já jogadas
 *    e recoloca cartas no drawPile até atingir pelo menos 24 pontos de energia total
 *    (alvo OSK 24–25) ou esgotar as cartas jogadas; em seguida embaralha o drawPile.
 * 2. Rola uma nova transição Météo 2d6 e redistribui os tokens de clima para a segunda metade da etapa.
 * 3. Grava snapshot de Undo para permitir desfazer caso acionado por engano.
 */
export function applyLongRaceRefresh(
  race: StageRaceState,
  nextInt: NextIntFn,
  roll2d6: Roll2d6Fn,
): StageRaceState {
  const snapshot: StageRaceSnapshot = {
    turn: race.turn,
    phase: race.phase,
    riders: race.riders,
    turnStartSquares: race.turnStartSquares,
    checkpointAwards: race.checkpointAwards,
    lastBotDecisions: race.lastBotDecisions,
    lastTurnEvents: race.lastTurnEvents,
    lastSlipstreamEvents: race.lastSlipstreamEvents,
  };

  const refreshEvents: TurnEvent[] = [];

  const updatedRiders = race.riders.map((rider) => {
    if (rider.isHuman || rider.isGruppetto || rider.finished || !rider.deck) {
      return rider;
    }

    const currentEnergy = rider.deck.drawPile.reduce((sum, c) => sum + c.value, 0);
    if (currentEnergy >= TARGET_REFRESH_ENERGY || rider.deck.playedCards.length === 0) {
      return rider;
    }

    const shuffledPlayed = shuffleCards(rider.deck.playedCards, nextInt);
    const recovered: EnergyCard[] = [];
    const remainingPlayed: EnergyCard[] = [];
    let energy = currentEnergy;

    for (const card of shuffledPlayed) {
      if (energy < TARGET_REFRESH_ENERGY) {
        recovered.push(card);
        energy += card.value;
      } else {
        remainingPlayed.push(card);
      }
    }

    const newDrawPile = shuffleCards([...rider.deck.drawPile, ...recovered], nextInt);
    refreshEvents.push({
      kind: 'CHECKPOINT',
      riderId: rider.id,
      message: `Refresh (Long Race): ${rider.name} recuperou ${recovered.length} cartas (energia no deck: ${energy}).`,
    });

    return {
      ...rider,
      deck: {
        ...rider.deck,
        drawPile: newDrawPile,
        playedCards: remainingPlayed,
      },
    };
  });

  const newWeather = resolveNextOskWeather(race.weather, roll2d6());
  const newNextWeather = resolveNextOskWeather(newWeather, roll2d6());
  const newTokens = dealMeteoTokens(
    race.mode,
    newWeather,
    race.track.straightTileIndices,
    nextInt,
  );

  refreshEvents.unshift({
    kind: 'CHECKPOINT',
    message: `⚡ Refresh de Long Race aplicado! Novo clima Météo: ${newWeather} (próximo: ${newNextWeather}). Reponha seus baralhos físicos até 24–25 de energia.`,
  });

  return {
    ...race,
    weather: newWeather,
    nextWeather: newNextWeather,
    tileWeatherTokens: newTokens,
    riders: updatedRiders,
    refreshesApplied: (race.refreshesApplied ?? 0) + 1,
    lastTurnEvents: [...refreshEvents, ...race.lastTurnEvents],
    history: [...race.history, snapshot],
  };
}
