import { describe, expect, it } from 'vitest';
import type { EnergyCard } from '../models/deck';
import type { RiderState } from '../models/race';
import { decideBotCard } from './bot_ai';
import {
  resolveMovementPhase,
  resolveRaceTurn,
  resolveSlipstreamAndEndPhase,
  undoLastTurn,
} from './movement_engine';
import { STAGE_PRESETS } from './stage_presets';
import {
  confirmStartingGrid,
  createStageRace,
  placeRiderOnStartGrid,
  updateRiderColor,
} from './stage_setup';
import { buildCustomStageBlueprint, compileTrack } from './track_compiler';

function createTestRng(seed = 101) {
  let s = seed;
  return (max: number) => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s % max;
  };
}

function simpleCard(id: string, value: number, extra?: Partial<EnergyCard>): EnergyCard {
  return {
    id,
    value,
    label: String(value),
    isExhaustion: false,
    isRedAscent: false,
    ascentBonus: 0,
    isAttack29: false,
    isStrongDescent: false,
    power: 'NONE',
    ...extra,
  };
}

describe('bot_ai & movement_engine (OSK Solo + Grand Tour Oficial)', () => {
  it('Bot OSK joga 1ª carta se for Verde e compra 2ª devolvendo a preterida ao fundo do deck', () => {
    const track = compileTrack(buildCustomStageBlueprint('Flat Test', 'a b c d u'));
    const bot: RiderState = {
      id: 'b1',
      name: 'Bot Rouleur',
      shortCode: 'BR',
      teamId: 'bot-a',
      teamName: 'Bot A',
      teamKind: 'BOT_OSK_A',
      colorHex: '#3b82f6',
      profile: 'ROULEUR',
      isHuman: false,
      isGruppetto: false,
      squareIndex: 5, // FLAT
      lane: 0,
      crashed: false,
      finished: false,
      finishTurn: null,
      finishOrder: null,
      bonusDrawNextTurn: 0,
      deck: {
        // 2 (Laranja=3 no Flat) seguido de 6 (Verde=1 no Flat) e 4 no fundo
        drawPile: [simpleCard('c1', 2), simpleCard('c2', 6), simpleCard('c3', 4)],
        playedCards: [],
        exhaustionAdded: 0,
      },
      combativeTokens: 0,
      sprintPoints: 0,
      komPoints: 0,
      inBreakaway: false,
      exhaustionTaken: 0,
    };

    const res = decideBotCard({
      rider: bot,
      mode: 'OSK_SOLO',
      track,
      tileWeatherTokens: {},
      turn: 1,
      nextInt: createTestRng(),
    });

    expect(res.chosenCard.value).toBe(6);
    expect(res.decision.drawnCards).toHaveLength(2);
    expect(res.decision.priorityTier).toBe(1);
    // Carta não usada (2) volta para o FUNDO do baralho (após c3)
    expect(res.updatedDeck.drawPile.map((c) => c.id)).toEqual(['c3', 'c1']);
  });

  it('Bot OSK aplica lookahead de subida à frente e escolhe carta de escalada em etapa Mountain', () => {
    // Etapa Mountain (>11 subidas): a N N N u -> N começa na casa 6 (índice 6)!
    const track = compileTrack(buildCustomStageBlueprint('Mountain Test', 'a N N N u'));
    expect(track.classification).toBe('MOUNTAIN');

    const bot: RiderState = {
      id: 'b-grm',
      name: 'Bot Grimpeur',
      shortCode: 'BG',
      teamId: 'bot-a',
      teamName: 'Bot A',
      teamKind: 'BOT_OSK_A',
      colorHex: '#3b82f6',
      profile: 'GRIMPEUR',
      isHuman: false,
      isGruppetto: false,
      squareIndex: 4, // FLAT, 2 casas antes de N (ascent no índice 6)
      lane: 0,
      crashed: false,
      finished: false,
      finishTurn: null,
      finishOrder: null,
      bonusDrawNextTurn: 0,
      deck: {
        // 7 normal (prioridade 4 na subida!) vs 6 vermelho (prioridade 1 na subida!)
        drawPile: [
          simpleCard('c-7', 7),
          simpleCard('c-6red', 6, { isRedAscent: true, label: '6▲' }),
        ],
        playedCards: [],
        exhaustionAdded: 0,
      },
      combativeTokens: 0,
      sprintPoints: 0,
      komPoints: 0,
      inBreakaway: false,
      exhaustionTaken: 0,
    };

    const res = decideBotCard({
      rider: bot,
      mode: 'OSK_SOLO',
      track,
      tileWeatherTokens: {},
      turn: 1,
      nextInt: createTestRng(),
    });

    expect(res.chosenCard.id).toBe('c-6red');
    expect(res.decision.effectiveTerrain).toBe('ASCENT');
    expect(res.decision.priorityTier).toBe(1);
  });

  it('resolve turno OSK completo com Gruppetto, Slipstreaming, Exhaustion, Super Combativo e Undo', () => {
    const rng = createTestRng(77);
    const stage1 = STAGE_PRESETS.find((s) => s.id === 'tdf-2025-s01')!;
    const initial = createStageRace({
      id: 'race-test',
      blueprint: stage1,
      mode: 'OSK_SOLO',
      weather: 'HEATWAVE',
      nextWeather: 'SUN',
      useMuscleBots: false,
      useSpecialists: true,
      nextInt: rng,
    });

    // OSK Solo cria 3 humanos + 3 Bot A + 3 Bot B + 1 Gruppetto = 10 peças
    expect(initial.riders).toHaveLength(10);

    const afterTurn1 = resolveRaceTurn(
      { ...initial, phase: 'RACING' },
      [
        { riderId: 'player-spr', cardValue: 9 },
        { riderId: 'player-grm', cardValue: 5 },
        { riderId: 'player-rlr', cardValue: 6 },
      ],
      rng,
    );

    expect(afterTurn1.turn).toBe(1);
    // Gruppetto começou na casa 0 (START) e avança até 5 (ou para atrás de casa ocupada por ciclista)
    const gruppetto = afterTurn1.riders.find((r) => r.isGruppetto)!;
    expect(gruppetto.squareIndex).toBeGreaterThanOrEqual(4);
    expect(gruppetto.squareIndex).toBeLessThanOrEqual(6);

    // Pelo menos 1 ciclista recebeu token de Super Combativo
    const totalCombative = afterTurn1.riders.reduce((sum, r) => sum + r.combativeTokens, 0);
    expect(totalCombative).toBe(1);

    // Undo desfaz 1 passo por vez (Vácuo -> SLIPSTREAM, depois Movimentação -> RACING turno 0)
    const afterUndoSlipstream = undoLastTurn(afterTurn1);
    expect(afterUndoSlipstream.phase).toBe('SLIPSTREAM');
    const reverted = undoLastTurn(afterUndoSlipstream);
    expect(reverted.turn).toBe(0);
    expect(reverted.riders).toEqual(initial.riders);
  });

  it('separa fase de Movimentação e fase de Vácuo (Slipstreaming), permite grid customizado e troca de cores', () => {
    const rng = createTestRng(21);
    const stage1 = STAGE_PRESETS.find((s) => s.id === 'tdf-2025-s01')!;
    const initial = createStageRace({
      id: 'split-test',
      blueprint: stage1,
      mode: 'OSK_SOLO',
      weather: 'SUN',
      nextWeather: 'SUN',
      useMuscleBots: false,
      useSpecialists: false,
      nextInt: rng,
    });

    // Começa na fase GRID_SETUP
    expect(initial.phase).toBe('GRID_SETUP');

    // Troca Seu Rouleur com Seu Sprinteur na largada e muda cor do Sprinteur para Rosa
    const withSwappedGrid = placeRiderOnStartGrid(initial, 'player-rlr', 3, 0);
    expect(withSwappedGrid.riders.find((r) => r.id === 'player-rlr')?.squareIndex).toBe(3);
    expect(withSwappedGrid.riders.find((r) => r.id === 'player-spr')?.squareIndex).toBe(1);

    const withPink = updateRiderColor(withSwappedGrid, 'player-spr', '#ec4899', false);
    expect(withPink.riders.find((r) => r.id === 'player-spr')?.colorHex).toBe('#ec4899');
    expect(withPink.riders.find((r) => r.id === 'player-rlr')?.colorHex).not.toBe('#ec4899');

    // Confirma grid -> vai para BREAKAWAY (tile 2)
    expect(confirmStartingGrid(withPink).phase).toBe('BREAKAWAY');

    // Teste isolado da separação Movimento vs Vácuo:
    // Ciclista A em #10, Ciclista B em #8 (gap de 1 casa vazia #9) -> após Movimento fica em SLIPSTREAM; após Vácuo B puxa para #9!
    const twoRiders = {
      ...initial,
      phase: 'RACING' as const,
      riders: initial.riders
        .filter((r) => r.id === 'player-spr' || r.id === 'player-rlr')
        .map((r) =>
          r.id === 'player-spr'
            ? { ...r, squareIndex: 6, lane: 0 }
            : { ...r, squareIndex: 4, lane: 0 },
        ),
    };

    const afterMove = resolveMovementPhase(
      twoRiders,
      [
        { riderId: 'player-spr', cardValue: 4 }, // 6 -> 10
        { riderId: 'player-rlr', cardValue: 4 }, // 4 -> 8
      ],
      rng,
    );

    expect(afterMove.phase).toBe('SLIPSTREAM');
    expect(afterMove.riders.find((r) => r.id === 'player-spr')?.squareIndex).toBe(10);
    // Antes de aplicar vácuo, Rouleur ainda está na 8!
    expect(afterMove.riders.find((r) => r.id === 'player-rlr')?.squareIndex).toBe(8);

    const afterSlipstream = resolveSlipstreamAndEndPhase(afterMove);
    expect(afterSlipstream.phase).toBe('RACING');
    // Após fase de vácuo, Rouleur puxou para a casa 9!
    expect(afterSlipstream.riders.find((r) => r.id === 'player-rlr')?.squareIndex).toBe(9);
  });

  it('inverte posições quando um ciclista é bloqueado pelo Gruppetto e aplica Slipstreaming', () => {
    const rng = createTestRng(9);
    const track = compileTrack(buildCustomStageBlueprint('Flat Gruppetto', 'a b c d u'));
    const baseState = createStageRace({
      id: 'g-swap',
      blueprint: buildCustomStageBlueprint('Flat Gruppetto', 'a b c d u'),
      mode: 'OSK_SOLO',
      weather: 'SUN',
      nextWeather: 'SUN',
      useMuscleBots: false,
      useSpecialists: false,
      nextInt: rng,
    });

    // Coloca apenas Seu Sprinteur atrás do Gruppetto para testar swap exato:
    // Gruppetto na casa 8 (move 5 -> 13); Sprinteur na casa 6 (joga 7 -> tenta cair em 13 onde Gruppetto está!)
    const focused = {
      ...baseState,
      track,
      phase: 'RACING' as const,
      riders: baseState.riders
        .filter((r) => r.id === 'player-spr' || r.isGruppetto)
        .map((r) =>
          r.isGruppetto
            ? { ...r, squareIndex: 8, lane: 0 }
            : { ...r, squareIndex: 6, lane: 0 },
        ),
    };

    const next = resolveRaceTurn(focused, [{ riderId: 'player-spr', cardValue: 7 }], rng);
    const spr = next.riders.find((r) => r.id === 'player-spr')!;
    const grp = next.riders.find((r) => r.isGruppetto)!;

    // Sprinteur assume casa 13 e Gruppetto volta para casa 6 (posição original do Sprinteur)
    expect(spr.squareIndex).toBe(13);
    expect(grp.squareIndex).toBe(6);
    expect(next.lastTurnEvents.some((e) => e.kind === 'GRUPPETTO_SWAP')).toBe(true);
  });

  it('Modo Grand Tour Oficial cria 2 humanos + Peloton Team (deck compartilhado) + Muscle Team e aplica Attack! 2/9', () => {
    const rng = createTestRng(55);
    const baseStage = STAGE_PRESETS.find((s) => s.id === 'official-classic-s01')!;
    const race = createStageRace({
      id: 'official-test',
      blueprint: baseStage,
      mode: 'OFFICIAL_GRAND_TOUR',
      weather: 'SUN',
      nextWeather: 'SUN',
      useMuscleBots: true,
      useSpecialists: false,
      muscleTeamCount: 1,
      nextInt: rng,
    });

    expect(race.riders).toHaveLength(6); // 2 humanos + 2 Peloton + 2 Muscle

    // Força carta Attack! 2/9 no topo do baralho do Peloton
    const withAttack = {
      ...race,
      riders: race.riders.map((r) =>
        r.id === 'pel-front' && r.deck
          ? {
              ...r,
              deck: {
                ...r.deck,
                drawPile: [
                  simpleCard('atk', 9, { isAttack29: true, label: '2/9!' }),
                  ...r.deck.drawPile,
                ],
              },
            }
          : r,
      ),
    };

    const next = resolveRaceTurn(
      withAttack,
      [
        { riderId: 'player-rlr', cardValue: 5 },
        { riderId: 'player-spr', cardValue: 4 },
      ],
      rng,
    );

    const p1 = next.riders.find((r) => r.id === 'pel-front')!;
    const p2 = next.riders.find((r) => r.id === 'pel-back')!;
    // pel-front iniciou na casa 3 (+2 = 5); pel-back iniciou na casa 2 (+9 = 11) -> p2 ultrapassa p1!
    expect(p2.squareIndex).toBeGreaterThan(p1.squareIndex);
  });
});
