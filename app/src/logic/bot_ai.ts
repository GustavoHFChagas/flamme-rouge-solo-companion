import type { EnergyCard, RiderDeck } from '../models/deck';
import type { BotDecisionRecord, EffectiveBotTerrain, RiderState } from '../models/race';
import type { GameMode, StageClassification } from '../models/tour';
import type { CompiledTrack, MeteoTokenType } from '../models/track';
import { createExhaustionCard, shuffleCards, type NextIntFn } from './deck_builder';

type PriorityTier = 1 | 2 | 3 | 4;
type PriorityRow = readonly [PriorityTier, PriorityTier, PriorityTier, PriorityTier];

const TERRAIN_COL: Readonly<Record<EffectiveBotTerrain, 0 | 1 | 2 | 3>> = {
  FLAT: 0,
  ASCENT: 1,
  DESCENT: 2,
  SUPPLY: 3,
};

/**
 * Matriz OSK para etapas Flat (< 6 subidas) — Rules_2026.06.pdf p. 3
 * Ordem das colunas: [Flat, Ascent, Descent, Supply]
 */
function lookupFlatPriority(card: EnergyCard, terrain: EffectiveBotTerrain): PriorityTier {
  const col = TERRAIN_COL[terrain];
  if (card.value <= 2) return ([3, 3, 1, 1] as PriorityRow)[col];
  if (card.value === 3) return ([2, 2, 1, 1] as PriorityRow)[col];
  if (card.value === 4 || card.value === 5) return ([1, 1, 3, 3] as PriorityRow)[col];
  if (card.isRedAscent) return ([2, 1, 3, 2] as PriorityRow)[col];
  if (card.value === 6) return ([1, 2, 3, 2] as PriorityRow)[col];
  if (card.value === 7) return ([1, 3, 2, 2] as PriorityRow)[col];
  return ([1, 3, 2, 2] as PriorityRow)[col]; // 8, 9, 10, 11
}

/**
 * Matriz OSK para etapas Hilly / Mountain (>= 6 subidas) — Rules_2026.06.pdf p. 3
 * Ordem das colunas: [Flat, Ascent, Descent, Supply]
 */
function lookupHillyMountainPriority(
  card: EnergyCard,
  terrain: EffectiveBotTerrain,
  flatBlockedByAscent: boolean,
  effectiveSteps: number,
): { readonly tier: PriorityTier; readonly starTriggered: boolean } {
  const col = TERRAIN_COL[terrain];
  if (card.value <= 2) return { tier: ([4, 4, 1, 1] as PriorityRow)[col], starTriggered: false };
  if (card.value === 3 && card.isStrongDescent) {
    return { tier: ([3, 3, 1, 3] as PriorityRow)[col], starTriggered: false };
  }
  if (card.value === 3) return { tier: ([2, 2, 1, 1] as PriorityRow)[col], starTriggered: false };
  if (card.value === 4 || card.value === 5) {
    return { tier: ([2, 1, 4, 4] as PriorityRow)[col], starTriggered: false };
  }
  if (card.ascentBonus === 1) {
    return { tier: ([4, 1, 4, 4] as PriorityRow)[col], starTriggered: false };
  }
  if (card.isRedAscent) {
    return { tier: ([3, 1, 4, 4] as PriorityRow)[col], starTriggered: false };
  }
  if (card.value === 6) return { tier: ([1, 2, 4, 3] as PriorityRow)[col], starTriggered: false };
  if (card.value === 7) return { tier: ([1, 4, 3, 2] as PriorityRow)[col], starTriggered: false };

  // 8, 9, 10, 11 — Nota "*": no plano bloqueado por subida, se movimento efetivo > 6, jogar!
  if (terrain === 'ASCENT' && flatBlockedByAscent && effectiveSteps > 6) {
    return { tier: 1, starTriggered: true };
  }
  return { tier: ([1, 4, 2, 2] as PriorityRow)[col], starTriggered: false };
}

/**
 * Calcula quantas casas uma carta efetivamente move considerando terreno atual,
 * subida no caminho, descida (mín. 5 ou 7), supply (mín. 4) e penalidade de queda (-2).
 */
export function computeEffectiveSteps(
  card: EnergyCard,
  startSquareIndex: number,
  crashed: boolean,
  track: CompiledTrack,
): { readonly steps: number; readonly hitsAscent: boolean } {
  const startSq = track.squares[startSquareIndex];
  let value = card.value;

  if (startSq?.terrain === 'DESCENT') {
    value = Math.max(card.isStrongDescent ? 7 : 5, value);
  } else if (startSq?.terrain === 'SUPPLY') {
    value = Math.max(4, value);
  }

  if (crashed) {
    value = Math.max(0, value - 2);
  }

  // Verificar se começa em Ascent ou atravessa/termina em Ascent
  let hitsAscent = startSq?.terrain === 'ASCENT';
  const maxCheck = Math.min(track.squares.length - 1, startSquareIndex + value);
  for (let i = startSquareIndex + 1; i <= maxCheck; i += 1) {
    if (track.squares[i]?.terrain === 'ASCENT') {
      hitsAscent = true;
      break;
    }
  }

  if (hitsAscent) {
    const ascentCap = card.isRedAscent ? card.value + card.ascentBonus : 5;
    value = Math.min(value, ascentCap);
  }

  return { steps: value, hitsAscent };
}

function isAscentFinishApproach(squareIndex: number, track: CompiledTrack): boolean {
  const finishTileStart = track.finishLineIndex - 1;
  const finishApproachSq = track.squares[finishTileStart];
  if (finishApproachSq?.terrain !== 'ASCENT') {
    return false;
  }
  const distToFinish = track.finishLineIndex - squareIndex;
  if (distToFinish <= 0 || distToFinish > 9) {
    return false;
  }
  // Todas as casas até a chegada são Ascent (ou já está na subida final)
  const current = track.squares[squareIndex];
  return current?.terrain === 'ASCENT' || distToFinish <= 5;
}

function resolveBotTerrain(
  squareIndex: number,
  card: EnergyCard,
  crashed: boolean,
  track: CompiledTrack,
): {
  readonly effectiveTerrain: EffectiveBotTerrain;
  readonly flatBlockedByAscent: boolean;
  readonly effectiveSteps: number;
} {
  const sq = track.squares[squareIndex];
  const { steps, hitsAscent } = computeEffectiveSteps(card, squareIndex, crashed, track);

  if (sq?.terrain === 'ASCENT') {
    return { effectiveTerrain: 'ASCENT', flatBlockedByAscent: false, effectiveSteps: steps };
  }
  if (sq?.terrain === 'DESCENT') {
    return { effectiveTerrain: 'DESCENT', flatBlockedByAscent: false, effectiveSteps: steps };
  }
  if (sq?.terrain === 'SUPPLY') {
    return { effectiveTerrain: 'SUPPLY', flatBlockedByAscent: false, effectiveSteps: steps };
  }

  // Começa no plano / start / cobbles: checar se uma subida à frente alcança/bloqueia o movimento
  const rawSteps = crashed ? Math.max(0, card.value - 2) : card.value;
  if (hitsAscent && (steps < rawSteps || card.isRedAscent || card.ascentBonus === 1)) {
    return {
      effectiveTerrain: 'ASCENT',
      flatBlockedByAscent: steps < rawSteps,
      effectiveSteps: steps,
    };
  }

  return { effectiveTerrain: 'FLAT', flatBlockedByAscent: false, effectiveSteps: steps };
}

function drawFromDeck(
  deck: RiderDeck,
  riderId: string,
  turn: number,
  nextInt: NextIntFn,
): { readonly card: EnergyCard; readonly nextDeck: RiderDeck } {
  if (deck.drawPile.length === 0) {
    if (deck.playedCards.length === 0) {
      return {
        card: createExhaustionCard(`${riderId}-empty-t${turn}`),
        nextDeck: deck,
      };
    }
    const reshuffled = shuffleCards(deck.playedCards, nextInt);
    const [first, ...rest] = reshuffled;
    return {
      card: first ?? createExhaustionCard(`${riderId}-empty-t${turn}`),
      nextDeck: {
        ...deck,
        drawPile: rest,
        playedCards: [],
      },
    };
  }
  const [first, ...rest] = deck.drawPile;
  return {
    card: first!,
    nextDeck: {
      ...deck,
      drawPile: rest,
    },
  };
}

export interface BotChoiceResult {
  readonly chosenCard: EnergyCard;
  readonly updatedDeck: RiderDeck;
  readonly bonusDrawNextTurn: number;
  readonly decision: BotDecisionRecord;
}

/**
 * Executa a IA de escolha de carta de um Bot (OSK Solo ou Grand Tour Oficial).
 */
export function decideBotCard(params: {
  readonly rider: RiderState;
  readonly mode: GameMode;
  readonly track: CompiledTrack;
  readonly tileWeatherTokens: Readonly<Record<number, MeteoTokenType>>;
  readonly turn: number;
  readonly nextInt: NextIntFn;
}): BotChoiceResult {
  const { rider, mode, track, tileWeatherTokens, turn, nextInt } = params;
  const baseDeck: RiderDeck = rider.deck ?? {
    drawPile: [],
    playedCards: [],
    exhaustionAdded: 0,
  };

  const currentSq = track.squares[rider.squareIndex];
  const weatherToken: MeteoTokenType =
    currentSq !== undefined ? (tileWeatherTokens[currentSq.tileIndex] ?? 'FAIR') : 'FAIR';

  // Modo Grand Tour Oficial OU Bot Peloton (OSK): sempre compra 1 única carta!
  if (mode === 'OFFICIAL_GRAND_TOUR' || rider.profile === 'PELOTON') {
    const { card, nextDeck } = drawFromDeck(baseDeck, rider.id, turn, nextInt);
    const updatedDeck: RiderDeck = {
      ...nextDeck,
      playedCards: [...nextDeck.playedCards, card],
    };
    const terrainInfo = resolveBotTerrain(rider.squareIndex, card, rider.crashed, track);
    return {
      chosenCard: card,
      updatedDeck,
      bonusDrawNextTurn: 0,
      decision: {
        riderId: rider.id,
        riderName: rider.name,
        drawnCards: [card],
        chosenCard: card,
        returnedToBottom: [],
        effectiveTerrain: terrainInfo.effectiveTerrain,
        priorityTier: null,
        reason:
          rider.profile === 'PELOTON'
            ? 'Peloton: sempre compra 1 única carta'
            : 'Grand Tour Oficial: compra automática de 1 carta',
      },
    };
  }

  // === MODO OSK SOLO ===
  const classification: StageClassification = track.classification;
  const extraFromWeather = weatherToken === 'TAILWIND' ? 1 : 0;
  const maxCards =
    weatherToken === 'HEADWIND' ? 1 : 2 + extraFromWeather + rider.bonusDrawNextTurn;

  const drawn: EnergyCard[] = [];
  let workingDeck = baseDeck;

  const evaluateCard = (card: EnergyCard) => {
    const terrainInfo = resolveBotTerrain(rider.squareIndex, card, rider.crashed, track);
    if (classification === 'FLAT') {
      return {
        tier: lookupFlatPriority(card, terrainInfo.effectiveTerrain),
        starTriggered: false,
        ...terrainInfo,
      };
    }
    const res = lookupHillyMountainPriority(
      card,
      terrainInfo.effectiveTerrain,
      terrainInfo.flatBlockedByAscent,
      terrainInfo.effectiveSteps,
    );
    return {
      ...res,
      ...terrainInfo,
    };
  };

  // 1ª compra obrigatória
  const firstDraw = drawFromDeck(workingDeck, rider.id, turn, nextInt);
  workingDeck = firstDraw.nextDeck;
  drawn.push(firstDraw.card);

  const ascentFinish = isAscentFinishApproach(rider.squareIndex, track);
  const firstEval = evaluateCard(firstDraw.card);

  // Se 1ª carta não é Verde (ou há Ascent Finish / bônus de compra extra), comprar mais até maxCards
  const shouldDrawMore =
    maxCards > 1 &&
    (firstEval.tier > 1 || ascentFinish || extraFromWeather > 0 || rider.bonusDrawNextTurn > 0);

  if (shouldDrawMore) {
    const targetDraws =
      firstEval.tier === 1 && !ascentFinish
        ? 1 + extraFromWeather + rider.bonusDrawNextTurn
        : maxCards;

    while (drawn.length < targetDraws) {
      const next = drawFromDeck(workingDeck, rider.id, turn, nextInt);
      workingDeck = next.nextDeck;
      drawn.push(next.card);
      const ev = evaluateCard(next.card);
      // Para cedo se encontrou Verde e não há bônus extra nem Ascent Finish
      if (ev.tier === 1 && !ascentFinish && extraFromWeather === 0 && rider.bonusDrawNextTurn === 0) {
        break;
      }
    }
  }

  const evaluations = drawn.map((card) => ({ card, ...evaluateCard(card) }));

  // Selecionar melhor carta
  const sorted = [...evaluations].sort((a, b) => {
    if (ascentFinish) {
      return b.effectiveSteps - a.effectiveSteps;
    }
    if (a.tier !== b.tier) {
      return a.tier - b.tier; // 1 (Verde) < 2 (Amarelo) < 3 (Laranja) < 4 (Vermelho)
    }
    // Desempate: em Descida/Supply economiza carta menor; em Plano/Subida prefere mais movimento
    if (a.effectiveTerrain === 'DESCENT' || a.effectiveTerrain === 'SUPPLY') {
      return a.card.value - b.card.value;
    }
    return b.effectiveSteps - a.effectiveSteps;
  });

  const best = sorted[0]!;
  const returnedToBottom = drawn.filter((c) => c.id !== best.card.id);

  // Regra OSK #5: cartas não usadas vão viradas para baixo no FUNDO do baralho
  const updatedDeck: RiderDeck = {
    ...workingDeck,
    drawPile: [...workingDeck.drawPile, ...returnedToBottom],
    playedCards: [...workingDeck.playedCards, best.card],
  };

  // Regra OSK: Recovery e Relentless concedem +1 carta no próximo turno
  const bonusDrawNextTurn =
    best.card.power === 'RECOVERY' || best.card.power === 'RELENTLESS' ? 1 : 0;

  const tierLabel =
    best.tier === 1
      ? 'Verde (1)'
      : best.tier === 2
        ? 'Amarelo (2)'
        : best.tier === 3
          ? 'Laranja (3)'
          : 'Vermelho (4)';

  const notes: string[] = [];
  if (ascentFinish) notes.push('Ascent Finish (maior carta)');
  if (best.starTriggered) notes.push('Regra * (mov. > 6)');
  if (best.flatBlockedByAscent) notes.push('Subida à frente');
  if (weatherToken === 'TAILWIND') notes.push('Tailwind (+1 carta)');
  if (weatherToken === 'HEADWIND') notes.push('Headwind (1 carta)');
  if (rider.bonusDrawNextTurn > 0) notes.push('Bônus Recovery/Relentless');

  const reason =
    notes.length > 0
      ? `${tierLabel} · ${notes.join(' · ')}`
      : drawn.length === 1
        ? `${tierLabel} na 1ª compra`
        : `${tierLabel} entre ${drawn.length} cartas`;

  return {
    chosenCard: best.card,
    updatedDeck,
    bonusDrawNextTurn,
    decision: {
      riderId: rider.id,
      riderName: rider.name,
      drawnCards: drawn,
      chosenCard: best.card,
      returnedToBottom,
      effectiveTerrain: best.effectiveTerrain,
      priorityTier: best.tier,
      reason,
    },
  };
}
