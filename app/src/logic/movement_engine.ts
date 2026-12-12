import type { EnergyCard } from '../models/deck';
import type {
  BotDecisionRecord,
  CheckpointAward,
  PlayerCardInput,
  RiderState,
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
  return 5; // FLAT, SUPPLY, START, COBBLESTONES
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

/**
 * Executa um turno completo de corrida (Fase de Energia dos Bots → Movimento →
 * Quedas → Gruppetto → Slipstreaming → Checkpoints/Chegada → Exhaustion → Super Combativo).
 */
export function resolveRaceTurn(
  state: StageRaceState,
  playerInputs: readonly PlayerCardInput[],
  nextInt: NextIntFn,
): StageRaceState {
  const nextTurn = state.turn + 1;
  const { track, tileWeatherTokens, weather, mode, isTimeTrial } = state;

  const events: TurnEvent[] = [];
  const botDecisions: BotDecisionRecord[] = [];
  const newAwards: CheckpointAward[] = [...state.checkpointAwards];

  // Snapshot para Undo
  const snapshot = {
    turn: state.turn,
    phase: state.phase,
    riders: state.riders,
    checkpointAwards: state.checkpointAwards,
    lastBotDecisions: state.lastBotDecisions,
    lastTurnEvents: state.lastTurnEvents,
  };

  // 1. Determinar carta de cada ciclista (jogador físico + bots)
  const chosenCards = new Map<string, EnergyCard>();
  const workingRiders: RiderState[] = state.riders.map((r) => ({ ...r }));

  // Em Grand Tour Oficial, o Peloton Team compartilha 1 único baralho entre seus 2 ciclistas!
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

    // Atualiza o deck compartilhado no líder do Peloton
    const frontIdx = workingRiders.findIndex((r) => r.id === frontPeloton.id);
    if (frontIdx !== -1) {
      workingRiders[frontIdx] = {
        ...workingRiders[frontIdx]!,
        deck: botRes.updatedDeck,
      };
    }

    officialPelotonRiders.forEach((pr, idx) => {
      if (botRes.chosenCard.isAttack29 && officialPelotonRiders.length >= 2) {
        // Carta Attack! 2/9 oficial: frente move 2, trás move 9!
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

  // Guarda posição anterior para detecção de checkpoints (Sprint / KOM)
  const prevSquareById = new Map<string, number>();
  for (const r of workingRiders) {
    prevSquareById.set(r.id, r.squareIndex);
  }

  // 2. Ordem de movimentação: frente -> trás, direita -> esquerda (lane 0 -> 1 -> 2)
  const moveOrderIds = workingRiders
    .filter((r) => !r.finished)
    .sort((a, b) => b.squareIndex - a.squareIndex || a.lane - b.lane)
    .map((r) => r.id);

  let finishCounter = workingRiders.filter((r) => r.finished).length;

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

    // Checar se alguma casa intermediária está totalmente bloqueada por ciclistas caídos
    for (let s = rider.squareIndex + 1; s <= targetSquare; s += 1) {
      if (isSquareFullyCrashedBlocked(workingRiders, s, rider.id, track)) {
        targetSquare = s - 1;
        break;
      }
    }

    // Regra OSK do Gruppetto: se um ciclista tenta parar em uma casa bloqueada pelo Gruppetto -> inverte posições!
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
        message: `${rider.name} bloqueado pelo Gruppetto: posições invertidas (casa ${chosenSquare - track.startLineIndex + 1})`,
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

    // Verificar Queda (Wet / Fog / Storm) — Gruppetto nunca cai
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
        : `${rider.name} jogou ${card?.label ?? '?'} (efetivo ${desiredSteps}): #${prevDist} → #${nextDist}${
            lostSpaces > 0 ? ` (bloqueado -${lostSpaces})` : ''
          }`,
    });

    workingRiders[idx] = {
      ...rider,
      squareIndex: chosenSquare,
      lane: chosenLane,
      crashed: crashedNow,
    };
  }

  // 3. Fase de Slipstreaming (desativado em Time Trial!)
  if (!isTimeTrial) {
    let changed = true;
    let safety = 0;
    while (changed && safety < 25) {
      changed = false;
      safety += 1;

      const occupiedSquares = Array.from(new Set(workingRiders.map((r) => r.squareIndex))).sort(
        (a, b) => a - b,
      );

      // Identificar grupos contíguos da retaguarda para a frente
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

        // Exatamente 1 casa vazia entre os grupos
        if (backOfLeading - frontOfTrailing !== 2) continue;

        if (
          !canSlipstreamAtSquare(workingRiders, frontOfTrailing, track, tileWeatherTokens) ||
          !canSlipstreamAtSquare(workingRiders, backOfLeading, track, tileWeatherTokens)
        ) {
          continue;
        }

        // Move todos do grupo (da frente para trás, respeitando funil 3->2 faixas em Supply!)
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
            // Regra oficial Peloton (funil 3->2 em Supply): os 2 da direita avançam, o 3º fica na faixa 0 e trava quem está atrás
            const movers = ridersHere.slice(0, maxMovable);
            const stayers = ridersHere.slice(maxMovable);
            movers.forEach((m, newLane) => {
              const rIdx = workingRiders.findIndex((r) => r.id === m.id);
              workingRiders[rIdx] = { ...m, squareIndex: destIdx, lane: newLane };
            });
            stayers.forEach((st, newLane) => {
              const rIdx = workingRiders.findIndex((r) => r.id === st.id);
              workingRiders[rIdx] = { ...st, lane: newLane };
            });
            funnelBlocked = true;
            changed = true;
            events.push({
              kind: 'SLIPSTREAM',
              message: `Slipstream parcial (funil ${ridersHere.length}→${maxMovable} faixas) na casa #${destIdx - track.startLineIndex + 1}.`,
            });
          } else {
            for (const m of ridersHere) {
              const rIdx = workingRiders.findIndex((r) => r.id === m.id);
              workingRiders[rIdx] = { ...m, squareIndex: destIdx };
            }
            changed = true;
          }
        }

        if (changed) {
          events.push({
            kind: 'SLIPSTREAM',
            message: `Slipstreaming: grupo na casa #${frontOfTrailing - track.startLineIndex + 1} puxou +1 casa!`,
          });
          break; // Recomputar grupos do zero após movimento em cadeia
        }
      }
    }
  }

  // 4. Checkpoints (Sprint / KOM) e Chegada (Finish Line)
  for (const cp of track.checkpoints) {
    if (cp.kind === 'REFRESH') continue;
    const alreadyAwardedCount = newAwards.filter((a) => a.checkpointId === cp.id).length;
    if (alreadyAwardedCount >= cp.points.length) continue;

    const crossers = workingRiders
      .filter((r) => !r.isGruppetto)
      .filter((r) => {
        const prev = prevSquareById.get(r.id) ?? r.squareIndex;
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
        turn: nextTurn,
      });

      const rIdx = workingRiders.findIndex((r) => r.id === crosser.id);
      if (rIdx !== -1) {
        const curr = workingRiders[rIdx]!;
        workingRiders[rIdx] =
          cp.kind === 'SPRINT'
            ? { ...curr, sprintPoints: curr.sprintPoints + pts }
            : { ...curr, komPoints: curr.komPoints + pts };
      }

      events.push({
        kind: 'CHECKPOINT',
        riderId: crosser.id,
        message: `${cp.kind} (${cp.label}): ${crosser.name} ganhou +${pts} pt(s)!`,
      });
    }
  }

  // Chegada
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
        finishTurn: nextTurn,
        finishOrder: finishCounter,
      };
      events.push({
        kind: 'FINISH',
        riderId: fin.id,
        message: `Chegada! ${fin.name} cruzou a meta em ${finishCounter}º lugar (turno ${nextTurn}).`,
      });
    }
  }

  // 5. Fase de Exhaustion (ciclistas humanos com casa vazia à frente; isenção atrás do Gruppetto)
  const gruppetto = workingRiders.find((r) => r.isGruppetto);
  for (let i = 0; i < workingRiders.length; i += 1) {
    const r = workingRiders[i]!;
    if (r.finished || r.isGruppetto || !r.isHuman) continue;

    const frontOccupied = workingRiders.some((other) => other.squareIndex === r.squareIndex + 1);
    if (frontOccupied) continue;

    // Regra OSK: atrás e descolado do Gruppetto não ganha Exhaustion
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
    events.push({
      kind: 'EXHAUSTION',
      riderId: r.id,
      message: `Exhaustion para ${r.name}${heatwaveNote}`,
    });
  }

  // 6. Super Combativo (OSK): líder da corrida ao fim do turno ganha +1 token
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
        events.push({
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
    turn: nextTurn,
    phase: allNonGruppettoFinished ? 'FINISHED' : 'RACING',
    riders: workingRiders,
    lastBotDecisions: botDecisions,
    lastTurnEvents: events,
    checkpointAwards: newAwards,
    history: [...state.history, snapshot],
  };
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
 * Desfaz o último turno resolvido.
 */
export function undoLastTurn(state: StageRaceState): StageRaceState {
  const last = state.history[state.history.length - 1];
  if (!last) return state;
  return {
    ...state,
    turn: last.turn,
    phase: last.phase,
    riders: last.riders,
    checkpointAwards: last.checkpointAwards,
    lastBotDecisions: last.lastBotDecisions,
    lastTurnEvents: last.lastTurnEvents,
    history: state.history.slice(0, -1),
  };
}
