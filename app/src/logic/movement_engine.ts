import type { EnergyCard } from '../models/deck';
import type {
  BotDecisionRecord,
  CheckpointAward,
  PlayerCardInput,
  RiderState,
  StageRaceSnapshot,
  StageRaceState,
  TurnEvent,
} from '../models/race';
import type { CompiledTrack, MeteoTokenType } from '../models/track';
import { computeEffectiveSteps, decideBotCard } from './bot_ai';
import type { NextIntFn } from './deck_builder';

function createHumanCardFromInput(input: PlayerCardInput, turn: number): EnergyCard {
  const isExhaustion = input.isExhaustion ?? false;
  const isRedAscent = input.isRedAscent ?? false;
  const ascentBonus = input.ascentBonus ?? 0;
  const isStrongDescent = input.isStrongDescent ?? false;

  return {
    id: `${input.riderId}-h-t${turn}`,
    value: isExhaustion ? 2 : input.cardValue,
    label: isExhaustion
      ? '2 (Exh)'
      : ascentBonus === 1
        ? `${input.cardValue}+`
        : isRedAscent
          ? `${input.cardValue}▲`
          : String(input.cardValue),
    isExhaustion,
    isRedAscent,
    ascentBonus,
    isAttack29: false,
    isStrongDescent,
    power: 'NONE',
  };
}

function getGruppettoSteps(squareIndex: number, track: CompiledTrack): number {
  const sq = track.squares[squareIndex];
  if (sq?.terrain === 'ASCENT') return 3;
  if (sq?.terrain === 'DESCENT') return 6;
  return 5;
}

function isBiggestCardForFog(rider: RiderState, card: EnergyCard): boolean {
  if (card.isAttack29 || card.value >= 9) return true;
  if (card.value === 8 && (rider.profile === 'BAROUDEUR' || rider.profile === 'PUNCHEUR')) {
    return true;
  }
  if (card.value === 7 && (rider.profile === 'ROULEUR' || rider.profile === 'GRIMPEUR')) {
    return true;
  }
  return false;
}

function lanesOccupiedBy(rider: RiderState, track: CompiledTrack): number {
  if (!rider.isGruppetto) return 1;
  const sq = track.squares[rider.squareIndex];
  return sq?.terrain === 'COBBLESTONES' && sq.lanes === 1 ? 1 : 2;
}

function getOccupiedLanesAtSquare(
  riders: readonly RiderState[],
  squareIndex: number,
  excludeRiderId: string,
  track: CompiledTrack,
): Set<number> {
  const occupied = new Set<number>();
  for (const r of riders) {
    if (r.id === excludeRiderId || r.squareIndex !== squareIndex) continue;
    occupied.add(r.lane);
    if (r.isGruppetto && lanesOccupiedBy(r, track) === 2) {
      occupied.add(r.lane + 1);
    }
  }
  return occupied;
}

function isSquareFullyCrashedBlocked(
  riders: readonly RiderState[],
  squareIndex: number,
  excludeRiderId: string,
  track: CompiledTrack,
): boolean {
  const sq = track.squares[squareIndex];
  if (!sq || sq.isAfterFinish) return false;
  const crashedLanes = new Set<number>();
  for (const r of riders) {
    if (r.id !== excludeRiderId && r.squareIndex === squareIndex && r.crashed) {
      crashedLanes.add(r.lane);
    }
  }
  return crashedLanes.size >= sq.lanes;
}

function findFreeLaneAtSquare(
  riders: readonly RiderState[],
  squareIndex: number,
  rider: RiderState,
  track: CompiledTrack,
): number | null {
  const sq = track.squares[squareIndex];
  if (!sq) return null;
  const occupied = getOccupiedLanesAtSquare(riders, squareIndex, rider.id, track);

  if (sq.isAfterFinish) {
    let lane = 0;
    while (occupied.has(lane)) lane += 1;
    return lane;
  }

  const width = rider.isGruppetto && sq.lanes >= 2 ? 2 : 1;
  for (let lane = 0; lane <= sq.lanes - width; lane += 1) {
    let fits = true;
    for (let w = 0; w < width; w += 1) {
      if (occupied.has(lane + w)) {
        fits = false;
        break;
      }
    }
    if (fits) return lane;
  }
  return null;
}

function canSlipstreamAtSquare(
  riders: readonly RiderState[],
  squareIndex: number,
  track: CompiledTrack,
  tileWeatherTokens: Readonly<Record<number, MeteoTokenType>>,
): boolean {
  const sq = track.squares[squareIndex];
  if (!sq) return false;
  if (sq.terrain === 'ASCENT' || sq.terrain === 'COBBLESTONES') return false;
  if ((tileWeatherTokens[sq.tileIndex] ?? 'FAIR') === 'CROSSWIND') return false;

  const hasCrashed = riders.some((r) => r.squareIndex === squareIndex && r.crashed);
  return !hasCrashed;
}

function makeSnapshot(state: StageRaceState): StageRaceSnapshot {
  return {
    turn: state.turn,
    phase: state.phase,
    riders: state.riders,
    turnStartSquares: state.turnStartSquares,
    checkpointAwards: state.checkpointAwards,
    lastBotDecisions: state.lastBotDecisions,
    lastTurnEvents: state.lastTurnEvents,
    lastSlipstreamEvents: state.lastSlipstreamEvents,
  };
}

/**
 * FASE 1 DO TURNO — Movimentação:
 * Compra cartas dos bots, move todos os ciclistas (frente→trás, direita→esquerda),
 * resolve bloqueios, inversões do Gruppetto e quedas (Wet/Fog/Storm), e pausa na fase
 * `SLIPSTREAM` para o jogador mover as miniaturas antes de aplicar o vácuo.
 */
export function resolveMovementPhase(
  state: StageRaceState,
  playerInputs: readonly PlayerCardInput[],
  nextInt: NextIntFn,
): StageRaceState {
  const nextTurn = state.turn + 1;
  const { track, tileWeatherTokens, weather, mode } = state;

  const events: TurnEvent[] = [];
  const botDecisions: BotDecisionRecord[] = [];
  const snapshot = makeSnapshot(state);

  const chosenCards = new Map<string, EnergyCard>();
  const workingRiders: RiderState[] = state.riders.map((r) => ({ ...r }));

  // Em Grand Tour Oficial, o Peloton Team compartilha 1 único baralho entre seus 2 ciclistas
  const officialPelotonRiders =
    mode === 'OFFICIAL_GRAND_TOUR'
      ? workingRiders
          .filter((r) => r.teamKind === 'BOT_PELOTON' && !r.finished)
          .sort((a, b) => b.squareIndex - a.squareIndex || a.lane - b.lane)
      : [];

  if (officialPelotonRiders.length > 0) {
    const frontPeloton = officialPelotonRiders[0]!;
    const botRes = decideBotCard({
      rider: frontPeloton,
      mode,
      track,
      tileWeatherTokens,
      turn: nextTurn,
      nextInt,
    });
    botDecisions.push(botRes.decision);

    const frontIdx = workingRiders.findIndex((r) => r.id === frontPeloton.id);
    if (frontIdx !== -1) {
      workingRiders[frontIdx] = {
        ...workingRiders[frontIdx]!,
        deck: botRes.updatedDeck,
      };
    }

    officialPelotonRiders.forEach((pr, idx) => {
      if (botRes.chosenCard.isAttack29 && officialPelotonRiders.length >= 2) {
        const val = idx === 0 ? 2 : 9;
        chosenCards.set(pr.id, {
          ...botRes.chosenCard,
          value: val,
          label: `2/9! (${val})`,
        });
      } else {
        chosenCards.set(pr.id, botRes.chosenCard);
      }
    });
  }

  for (let i = 0; i < workingRiders.length; i += 1) {
    const rider = workingRiders[i]!;
    if (rider.finished || rider.isGruppetto) continue;
    if (chosenCards.has(rider.id)) continue;

    if (rider.isHuman) {
      const input = playerInputs.find((p) => p.riderId === rider.id);
      if (!input) {
        throw new Error(`Falta informar a carta jogada para o ciclista humano ${rider.name}.`);
      }
      chosenCards.set(rider.id, createHumanCardFromInput(input, nextTurn));
    } else {
      const botRes = decideBotCard({
        rider,
        mode,
        track,
        tileWeatherTokens,
        turn: nextTurn,
        nextInt,
      });
      botDecisions.push(botRes.decision);
      chosenCards.set(rider.id, botRes.chosenCard);
      workingRiders[i] = {
        ...rider,
        deck: botRes.updatedDeck,
        bonusDrawNextTurn: botRes.bonusDrawNextTurn,
      };
    }
  }

  // Guarda posição inicial do turno para checar checkpoints ao final da fase de Vácuo
  const turnStartSquares: Record<string, number> = {};
  for (const r of workingRiders) {
    turnStartSquares[r.id] = r.squareIndex;
  }

  // Ordem oficial de movimentação: frente -> trás, faixa direita (0) -> esquerda (1, 2)
  const moveOrderIds = workingRiders
    .filter((r) => !r.finished)
    .sort((a, b) => b.squareIndex - a.squareIndex || a.lane - b.lane)
    .map((r) => r.id);

  for (const riderId of moveOrderIds) {
    const idx = workingRiders.findIndex((r) => r.id === riderId);
    const rider = workingRiders[idx];
    if (!rider || rider.finished) continue;

    const card = chosenCards.get(rider.id);
    const desiredSteps = rider.isGruppetto
      ? getGruppettoSteps(rider.squareIndex, track)
      : card
        ? computeEffectiveSteps(card, rider.squareIndex, rider.crashed, track).steps
        : 0;

    const maxSquare = track.squares.length - 1;
    let targetSquare = Math.min(maxSquare, rider.squareIndex + desiredSteps);

    for (let s = rider.squareIndex + 1; s <= targetSquare; s += 1) {
      if (isSquareFullyCrashedBlocked(workingRiders, s, rider.id, track)) {
        targetSquare = s - 1;
        break;
      }
    }

    const gruppettoAtTarget =
      !rider.isGruppetto &&
      workingRiders.find((r) => r.isGruppetto && r.squareIndex === targetSquare);

    let chosenSquare = targetSquare;
    let chosenLane = findFreeLaneAtSquare(workingRiders, chosenSquare, rider, track);

    if (chosenLane === null && gruppettoAtTarget) {
      const gIdx = workingRiders.findIndex((r) => r.id === gruppettoAtTarget.id);
      const oldRiderSquare = rider.squareIndex;
      const oldRiderLane = rider.lane;
      chosenSquare = gruppettoAtTarget.squareIndex;
      chosenLane = 0;
      workingRiders[gIdx] = {
        ...gruppettoAtTarget,
        squareIndex: oldRiderSquare,
        lane: Math.min(oldRiderLane, 0),
      };
      events.push({
        kind: 'GRUPPETTO_SWAP',
        riderId: rider.id,
        message: `${rider.name} bloqueado pelo Gruppetto: posições invertidas (casa #${chosenSquare - track.startLineIndex + 1})`,
      });
    } else {
      while (chosenLane === null && chosenSquare > rider.squareIndex) {
        chosenSquare -= 1;
        chosenLane = findFreeLaneAtSquare(workingRiders, chosenSquare, rider, track);
      }
      if (chosenLane === null) {
        chosenSquare = rider.squareIndex;
        chosenLane = rider.lane;
      }
    }

    const intendedMax = Math.min(maxSquare, rider.squareIndex + desiredSteps);
    const lostSpaces = intendedMax - chosenSquare;

    let crashedNow = false;
    if (!rider.isGruppetto && lostSpaces > 0) {
      const landSq = track.squares[chosenSquare];
      const landToken: MeteoTokenType =
        landSq !== undefined ? (tileWeatherTokens[landSq.tileIndex] ?? 'FAIR') : 'FAIR';

      if (landToken === 'WET') {
        crashedNow = true;
        events.push({
          kind: 'CRASH',
          riderId: rider.id,
          message: `Queda (Wet)! ${rider.name} perdeu ${lostSpaces} casa(s) em piso molhado (-2 no próximo turno).`,
        });
      } else if (landToken === 'FOG' && card && isBiggestCardForFog(rider, card)) {
        crashedNow = true;
        events.push({
          kind: 'CRASH',
          riderId: rider.id,
          message: `Queda (Fog)! ${rider.name} jogou sua maior carta (${card.label}) e foi bloqueado.`,
        });
      } else if (
        weather === 'STORM' &&
        landSq?.isSharpTurn &&
        (landSq.terrain === 'FLAT' || landSq.terrain === 'DESCENT')
      ) {
        crashedNow = true;
        events.push({
          kind: 'CRASH',
          riderId: rider.id,
          message: `Queda (Storm)! ${rider.name} foi bloqueado na curva fechada "${landSq.tileCode}".`,
        });
      }
    }

    const prevDist = rider.squareIndex - track.startLineIndex + 1;
    const nextDist = chosenSquare - track.startLineIndex + 1;

    events.push({
      kind: 'MOVE',
      riderId: rider.id,
      message: rider.isGruppetto
        ? `Gruppetto avançou ${desiredSteps} casa(s) → #${nextDist}`
        : `${rider.name} jogou ${card?.label ?? '?'} (efetivo ${desiredSteps}): #${prevDist} → #${nextDist} (faixa ${chosenLane + 1})${
            lostSpaces > 0 ? ` · bloqueado -${lostSpaces}` : ''
          }`,
    });

    workingRiders[idx] = {
      ...rider,
      squareIndex: chosenSquare,
      lane: chosenLane,
      crashed: crashedNow,
    };
  }

  return {
    ...state,
    turn: nextTurn,
    phase: 'SLIPSTREAM',
    riders: workingRiders,
    turnStartSquares,
    lastBotDecisions: botDecisions,
    lastTurnEvents: events,
    lastSlipstreamEvents: [],
    history: [...state.history, snapshot],
  };
}

/**
 * FASE 2 DO TURNO — Vácuo (Slipstreaming), Checkpoints, Chegada, Exhaustion e Super Combativo.
 */
export function resolveSlipstreamAndEndPhase(state: StageRaceState): StageRaceState {
  const { track, tileWeatherTokens, weather, mode, isTimeTrial, turn } = state;
  const snapshot = makeSnapshot(state);

  const workingRiders: RiderState[] = state.riders.map((r) => ({ ...r }));
  const slipstreamEvents: TurnEvent[] = [];
  const newAwards: CheckpointAward[] = [...state.checkpointAwards];

  // 1. Fase de Slipstreaming (desativada em Time Trial)
  if (isTimeTrial) {
    slipstreamEvents.push({
      kind: 'SLIPSTREAM',
      message: 'Time Trial (ITT): sem Slipstreaming nesta etapa.',
    });
  } else {
    let changed = true;
    let safety = 0;
    let anySlipstream = false;

    while (changed && safety < 25) {
      changed = false;
      safety += 1;

      const occupiedSquares = Array.from(new Set(workingRiders.map((r) => r.squareIndex))).sort(
        (a, b) => a - b,
      );

      const groups: number[][] = [];
      for (const sqIdx of occupiedSquares) {
        const lastGroup = groups[groups.length - 1];
        if (lastGroup && lastGroup[lastGroup.length - 1] === sqIdx - 1) {
          lastGroup.push(sqIdx);
        } else {
          groups.push([sqIdx]);
        }
      }

      for (let g = 0; g < groups.length - 1; g += 1) {
        const trailing = groups[g]!;
        const leading = groups[g + 1]!;
        const frontOfTrailing = trailing[trailing.length - 1]!;
        const backOfLeading = leading[0]!;

        if (backOfLeading - frontOfTrailing !== 2) continue;

        if (
          !canSlipstreamAtSquare(workingRiders, frontOfTrailing, track, tileWeatherTokens) ||
          !canSlipstreamAtSquare(workingRiders, backOfLeading, track, tileWeatherTokens)
        ) {
          continue;
        }

        const pulledNames: string[] = [];
        const squaresDesc = [...trailing].sort((a, b) => b - a);
        let funnelBlocked = false;

        for (const sqIdx of squaresDesc) {
          if (funnelBlocked) break;
          const destIdx = sqIdx + 1;
          const destSq = track.squares[destIdx];
          if (!destSq) continue;

          const ridersHere = workingRiders
            .filter((r) => r.squareIndex === sqIdx)
            .sort((a, b) => a.lane - b.lane);

          const maxMovable = destSq.isAfterFinish ? ridersHere.length : destSq.lanes;

          if (ridersHere.length > maxMovable) {
            const movers = ridersHere.slice(0, maxMovable);
            const stayers = ridersHere.slice(maxMovable);
            movers.forEach((m, newLane) => {
              const rIdx = workingRiders.findIndex((r) => r.id === m.id);
              workingRiders[rIdx] = { ...m, squareIndex: destIdx, lane: newLane };
              pulledNames.push(m.name);
            });
            stayers.forEach((st, newLane) => {
              const rIdx = workingRiders.findIndex((r) => r.id === st.id);
              workingRiders[rIdx] = { ...st, lane: newLane };
            });
            funnelBlocked = true;
            changed = true;
            anySlipstream = true;
            slipstreamEvents.push({
              kind: 'SLIPSTREAM',
              message: `Vácuo parcial (funil ${ridersHere.length}→${maxMovable} faixas) para #${destIdx - track.startLineIndex + 1}: ${movers.map((m) => m.name).join(', ')}.`,
            });
          } else {
            for (const m of ridersHere) {
              const rIdx = workingRiders.findIndex((r) => r.id === m.id);
              workingRiders[rIdx] = { ...m, squareIndex: destIdx };
              pulledNames.push(m.name);
            }
            changed = true;
            anySlipstream = true;
          }
        }

        if (changed) {
          slipstreamEvents.push({
            kind: 'SLIPSTREAM',
            message: `Vácuo (+1 casa): ${pulledNames.join(', ')} puxaram atrás da casa #${backOfLeading - track.startLineIndex + 1}.`,
          });
          break;
        }
      }
    }

    if (!anySlipstream) {
      slipstreamEvents.push({
        kind: 'SLIPSTREAM',
        message: 'Nenhum grupo elegível para Vácuo (Slipstreaming) neste turno.',
      });
    }
  }

  // 2. Checkpoints (Sprint / KOM)
  for (const cp of track.checkpoints) {
    if (cp.kind === 'REFRESH') continue;
    const alreadyAwardedCount = newAwards.filter((a) => a.checkpointId === cp.id).length;
    if (alreadyAwardedCount >= cp.points.length) continue;

    const crossers = workingRiders
      .filter((r) => !r.isGruppetto)
      .filter((r) => {
        const prev = state.turnStartSquares[r.id] ?? r.squareIndex;
        return prev < cp.squareIndex && r.squareIndex >= cp.squareIndex;
      })
      .sort((a, b) => b.squareIndex - a.squareIndex || a.lane - b.lane);

    let slot = alreadyAwardedCount;
    for (const crosser of crossers) {
      const pts = cp.points[slot];
      if (pts === undefined) break;
      slot += 1;

      newAwards.push({
        checkpointId: cp.id,
        kind: cp.kind,
        riderId: crosser.id,
        points: pts,
        turn,
      });

      const rIdx = workingRiders.findIndex((r) => r.id === crosser.id);
      if (rIdx !== -1) {
        const curr = workingRiders[rIdx]!;
        workingRiders[rIdx] =
          cp.kind === 'SPRINT'
            ? { ...curr, sprintPoints: curr.sprintPoints + pts }
            : { ...curr, komPoints: curr.komPoints + pts };
      }

      slipstreamEvents.push({
        kind: 'CHECKPOINT',
        riderId: crosser.id,
        message: `${cp.kind} (${cp.label}): ${crosser.name} ganhou +${pts} pt(s)!`,
      });
    }
  }

  // 3. Chegada (Finish Line)
  let finishCounter = workingRiders.filter((r) => r.finished).length;
  const newlyFinished = workingRiders
    .filter((r) => !r.finished && r.squareIndex >= track.finishLineIndex)
    .sort((a, b) => b.squareIndex - a.squareIndex || a.lane - b.lane);

  for (const fin of newlyFinished) {
    finishCounter += 1;
    const rIdx = workingRiders.findIndex((r) => r.id === fin.id);
    if (rIdx !== -1) {
      workingRiders[rIdx] = {
        ...workingRiders[rIdx]!,
        finished: true,
        finishTurn: turn,
        finishOrder: finishCounter,
      };
      slipstreamEvents.push({
        kind: 'FINISH',
        riderId: fin.id,
        message: `Chegada! ${fin.name} cruzou a meta em ${finishCounter}º lugar (turno ${turn}).`,
      });
    }
  }

  // 4. Exhaustion (ciclistas humanos com casa vazia à frente; isenção atrás do Gruppetto)
  const gruppetto = workingRiders.find((r) => r.isGruppetto);
  for (let i = 0; i < workingRiders.length; i += 1) {
    const r = workingRiders[i]!;
    if (r.finished || r.isGruppetto || !r.isHuman) continue;

    const frontOccupied = workingRiders.some((other) => other.squareIndex === r.squareIndex + 1);
    if (frontOccupied) continue;

    if (mode === 'OSK_SOLO' && gruppetto && r.squareIndex <= gruppetto.squareIndex - 2) {
      continue;
    }

    workingRiders[i] = {
      ...r,
      exhaustionTaken: r.exhaustionTaken + 1,
    };
    const heatwaveNote =
      mode === 'OSK_SOLO' && weather === 'HEATWAVE'
        ? ' → HEATWAVE: coloque no TOPO do baralho!'
        : ' → coloque no descarte.';
    slipstreamEvents.push({
      kind: 'EXHAUSTION',
      riderId: r.id,
      message: `Exhaustion para ${r.name}${heatwaveNote}`,
    });
  }

  // 5. Super Combativo (OSK): líder da corrida ao fim do turno ganha +1 token
  if (mode === 'OSK_SOLO') {
    const activeLeader = workingRiders
      .filter((r) => !r.isGruppetto && !r.finished)
      .sort((a, b) => b.squareIndex - a.squareIndex || a.lane - b.lane)[0];

    if (activeLeader) {
      const idx = workingRiders.findIndex((r) => r.id === activeLeader.id);
      if (idx !== -1) {
        workingRiders[idx] = {
          ...workingRiders[idx]!,
          combativeTokens: workingRiders[idx]!.combativeTokens + 1,
        };
        slipstreamEvents.push({
          kind: 'COMBATIVE',
          riderId: activeLeader.id,
          message: `Super Combativo: ${activeLeader.name} lidera o turno (+1 token).`,
        });
      }
    }
  }

  const allNonGruppettoFinished = workingRiders
    .filter((r) => !r.isGruppetto)
    .every((r) => r.finished);

  return {
    ...state,
    phase: allNonGruppettoFinished ? 'FINISHED' : 'RACING',
    riders: workingRiders,
    checkpointAwards: newAwards,
    lastSlipstreamEvents: slipstreamEvents,
    history: [...state.history, snapshot],
  };
}

/**
 * Helper composto para testes/atalhos: executa Fase 1 (Movimentação) + Fase 2 (Vácuo/Fim de Turno).
 */
export function resolveRaceTurn(
  state: StageRaceState,
  playerInputs: readonly PlayerCardInput[],
  nextInt: NextIntFn,
): StageRaceState {
  const afterMove = resolveMovementPhase(state, playerInputs, nextInt);
  return resolveSlipstreamAndEndPhase(afterMove);
}

/**
 * Permite ajuste manual rápido da posição de um ciclista na pista (sincronização com tabuleiro físico).
 */
export function moveRiderManually(
  state: StageRaceState,
  riderId: string,
  deltaSquares: number,
): StageRaceState {
  const maxIdx = state.track.squares.length - 1;
  const updated = state.riders.map((r) => {
    if (r.id !== riderId) return r;
    const nextSq = Math.max(0, Math.min(maxIdx, r.squareIndex + deltaSquares));
    return {
      ...r,
      squareIndex: nextSq,
      finished: nextSq >= state.track.finishLineIndex,
    };
  });
  return {
    ...state,
    riders: updated,
  };
}

/**
 * Desfaz o último passo (Vácuo ou Movimentação).
 */
export function undoLastTurn(state: StageRaceState): StageRaceState {
  const last = state.history[state.history.length - 1];
  if (!last) return state;
  return {
    ...state,
    turn: last.turn,
    phase: last.phase,
    riders: last.riders,
    turnStartSquares: last.turnStartSquares,
    checkpointAwards: last.checkpointAwards,
    lastBotDecisions: last.lastBotDecisions,
    lastTurnEvents: last.lastTurnEvents,
    lastSlipstreamEvents: last.lastSlipstreamEvents,
    history: state.history.slice(0, -1),
  };
}
