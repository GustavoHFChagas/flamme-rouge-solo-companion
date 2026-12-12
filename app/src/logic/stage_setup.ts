import type { SpecialistId } from '../models/deck';
import type { RiderState, StageRaceState } from '../models/race';
import type { GameMode, WeatherCondition } from '../models/tour';
import type { StageBlueprint } from '../models/track';
import { buildRiderDeck, type NextIntFn } from './deck_builder';
import { compileTrack } from './track_compiler';
import { dealMeteoTokens } from './weather_and_stage';

export interface CreateStageRaceOptions {
  readonly id: string;
  readonly blueprint: StageBlueprint;
  readonly mode: GameMode;
  readonly weather: WeatherCondition;
  readonly nextWeather: WeatherCondition;
  readonly useMuscleBots: boolean;
  readonly useSpecialists: boolean;
  readonly muscleTeamCount?: 1 | 2;
  readonly nextInt: NextIntFn;
}

const DEFAULT_OSK_SPECIALISTS: Readonly<Record<string, SpecialistId>> = {
  'botA-spr': 'SPRINTEUR_SPRINTEUR',
  'botA-grm': 'ROULEUR_GRIMPEUR',
  'botA-rlr': 'ROULEUR_DOMESTIQUE',
  'botB-bar': 'ROULEUR_BAROUDEUR',
  'botB-pun': 'SPRINTEUR_MOUNTAINEER',
};

/**
 * Inicializa o estado completo de uma etapa para o modo OSK Solo (3x3x3 + Gruppetto)
 * ou para o modo Grand Tour Oficial Solo (2 ciclistas + Peloton Team + Muscle Team(s)).
 */
export function createStageRace(options: CreateStageRaceOptions): StageRaceState {
  const track = compileTrack(options.blueprint);
  const startRowFront = Math.max(0, track.startLineIndex - 1);
  const startRowBack = 0;
  const ittFraction = options.blueprint.isTimeTrial
    ? (options.blueprint.ittDeckFraction ?? 'ONE_THIRD')
    : undefined;

  const riders: RiderState[] = [];

  if (options.mode === 'OSK_SOLO') {
    const muscleMode = options.useMuscleBots ? 'OSK_MUSCLE' : 'NONE';
    const maybeSpec = (id: string): SpecialistId | undefined =>
      options.useSpecialists ? DEFAULT_OSK_SPECIALISTS[id] : undefined;

    // Seu Time (3 ciclistas — cartas físicas)
    riders.push(
      {
        id: 'player-spr',
        name: 'Seu Sprinteur',
        shortCode: 'SP',
        teamId: 'player',
        teamName: 'Seu Time',
        teamKind: 'PLAYER',
        colorHex: '#ef4444',
        profile: 'SPRINTEUR',
        isHuman: true,
        isGruppetto: false,
        squareIndex: startRowFront,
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
        id: 'player-grm',
        name: 'Seu Grimpeur',
        shortCode: 'GR',
        teamId: 'player',
        teamName: 'Seu Time',
        teamKind: 'PLAYER',
        colorHex: '#ef4444',
        profile: 'GRIMPEUR',
        isHuman: true,
        isGruppetto: false,
        squareIndex: Math.max(0, startRowFront - 1),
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
        id: 'player-rlr',
        name: 'Seu Rouleur',
        shortCode: 'RL',
        teamId: 'player',
        teamName: 'Seu Time',
        teamKind: 'PLAYER',
        colorHex: '#ef4444',
        profile: 'ROULEUR',
        isHuman: true,
        isGruppetto: false,
        squareIndex: Math.max(0, startRowFront - 2),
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
    );

    // Bot Time A (Azul): Sprinteur, Grimpeur, Rouleur
    const botADefs: readonly {
      id: string;
      name: string;
      shortCode: string;
      profile: 'SPRINTEUR' | 'GRIMPEUR' | 'ROULEUR';
      sqOffset: number;
    }[] = [
      { id: 'botA-spr', name: 'Bot A Sprinteur', shortCode: 'AS', profile: 'SPRINTEUR', sqOffset: 0 },
      { id: 'botA-grm', name: 'Bot A Grimpeur', shortCode: 'AG', profile: 'GRIMPEUR', sqOffset: 1 },
      { id: 'botA-rlr', name: 'Bot A Rouleur', shortCode: 'AR', profile: 'ROULEUR', sqOffset: 2 },
    ];

    for (const def of botADefs) {
      const spec = maybeSpec(def.id);
      riders.push({
        id: def.id,
        name: def.name,
        shortCode: def.shortCode,
        teamId: 'bot-a',
        teamName: 'Bot Azul',
        teamKind: 'BOT_OSK_A',
        colorHex: '#3b82f6',
        profile: def.profile,
        ...(spec ? { specialist: spec } : {}),
        isHuman: false,
        isGruppetto: false,
        squareIndex: Math.max(0, startRowFront - def.sqOffset),
        lane: 1,
        crashed: false,
        finished: false,
        finishTurn: null,
        finishOrder: null,
        bonusDrawNextTurn: 0,
        deck: buildRiderDeck({
          riderId: def.id,
          profile: def.profile,
          ...(spec ? { specialist: spec } : {}),
          muscleMode,
          ...(ittFraction ? { ittFraction } : {}),
          nextInt: options.nextInt,
        }),
        combativeTokens: 0,
        sprintPoints: 0,
        komPoints: 0,
        inBreakaway: false,
        exhaustionTaken: 0,
      });
    }

    // Bot Time B (Verde): Peloton, Baroudeur, Puncheur
    const botBDefs: readonly {
      id: string;
      name: string;
      shortCode: string;
      profile: 'PELOTON' | 'BAROUDEUR' | 'PUNCHEUR';
      sqOffset: number;
    }[] = [
      { id: 'botB-pel', name: 'Bot B Peloton', shortCode: 'BP', profile: 'PELOTON', sqOffset: 0 },
      { id: 'botB-bar', name: 'Bot B Baroudeur', shortCode: 'BB', profile: 'BAROUDEUR', sqOffset: 1 },
      { id: 'botB-pun', name: 'Bot B Puncheur', shortCode: 'BU', profile: 'PUNCHEUR', sqOffset: 2 },
    ];

    for (const def of botBDefs) {
      const spec = maybeSpec(def.id);
      riders.push({
        id: def.id,
        name: def.name,
        shortCode: def.shortCode,
        teamId: 'bot-b',
        teamName: 'Bot Verde',
        teamKind: 'BOT_OSK_B',
        colorHex: '#10b981',
        profile: def.profile,
        ...(spec ? { specialist: spec } : {}),
        isHuman: false,
        isGruppetto: false,
        squareIndex: Math.max(0, startRowFront - def.sqOffset),
        lane: track.squares[startRowFront]?.lanes === 3 ? 2 : 1,
        crashed: false,
        finished: false,
        finishTurn: null,
        finishOrder: null,
        bonusDrawNextTurn: 0,
        deck: buildRiderDeck({
          riderId: def.id,
          profile: def.profile,
          ...(spec ? { specialist: spec } : {}),
          muscleMode,
          ...(ittFraction ? { ittFraction } : {}),
          nextInt: options.nextInt,
        }),
        combativeTokens: 0,
        sprintPoints: 0,
        komPoints: 0,
        inBreakaway: false,
        exhaustionTaken: 0,
      });
    }

    // Gruppetto (sempre na última linha do tile de largada)
    if (!options.blueprint.isTimeTrial) {
      riders.push({
        id: 'gruppetto',
        name: 'Gruppetto',
        shortCode: 'GP',
        teamId: 'gruppetto',
        teamName: 'Gruppetto',
        teamKind: 'GRUPPETTO',
        colorHex: '#71717a',
        profile: 'PELOTON',
        isHuman: false,
        isGruppetto: true,
        squareIndex: startRowBack,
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
      });
    }
  } else {
    // === MODO GRAND TOUR OFICIAL SOLO (2 ciclistas + Peloton Team + Muscle Team(s)) ===
    // 1. Peloton Team (coloca primeiro à frente na faixa direita)
    const pelotonSharedDeck = buildRiderDeck({
      riderId: 'peloton-team',
      profile: 'PELOTON',
      ...(ittFraction ? { ittFraction } : {}),
      nextInt: options.nextInt,
    });
    riders.push(
      {
        id: 'pel-front',
        name: 'Peloton #1',
        shortCode: 'P1',
        teamId: 'peloton-team',
        teamName: 'Peloton Team',
        teamKind: 'BOT_PELOTON',
        colorHex: '#a1a1aa',
        profile: 'PELOTON',
        isHuman: false,
        isGruppetto: false,
        squareIndex: startRowFront,
        lane: 0,
        crashed: false,
        finished: false,
        finishTurn: null,
        finishOrder: null,
        bonusDrawNextTurn: 0,
        deck: pelotonSharedDeck,
        combativeTokens: 0,
        sprintPoints: 0,
        komPoints: 0,
        inBreakaway: false,
        exhaustionTaken: 0,
      },
      {
        id: 'pel-back',
        name: 'Peloton #2',
        shortCode: 'P2',
        teamId: 'peloton-team',
        teamName: 'Peloton Team',
        teamKind: 'BOT_PELOTON',
        colorHex: '#a1a1aa',
        profile: 'PELOTON',
        isHuman: false,
        isGruppetto: false,
        squareIndex: Math.max(0, startRowFront - 1),
        lane: 0,
        crashed: false,
        finished: false,
        finishTurn: null,
        finishOrder: null,
        bonusDrawNextTurn: 0,
        deck: null, // Compartilha deck do pel-front
        combativeTokens: 0,
        sprintPoints: 0,
        komPoints: 0,
        inBreakaway: false,
        exhaustionTaken: 0,
      },
    );

    // 2. Muscle Team(s) (Sprinteur à frente do Rouleur)
    const muscleCount = options.muscleTeamCount ?? 1;
    const muscleColors = ['#3b82f6', '#ec4899'];
    for (let m = 0; m < muscleCount; m += 1) {
      const mColor = muscleColors[m] ?? '#3b82f6';
      const teamLabel = muscleCount > 1 ? `Muscle Team ${m + 1}` : 'Muscle Team';
      const teamId = `muscle-${m + 1}`;
      riders.push(
        {
          id: `${teamId}-spr`,
          name: `${teamLabel} Sprinteur`,
          shortCode: `M${m + 1}S`,
          teamId,
          teamName: teamLabel,
          teamKind: 'BOT_MUSCLE',
          colorHex: mColor,
          profile: 'SPRINTEUR',
          isHuman: false,
          isGruppetto: false,
          squareIndex: startRowFront,
          lane: Math.min(m + 1, (track.squares[startRowFront]?.lanes ?? 2) - 1),
          crashed: false,
          finished: false,
          finishTurn: null,
          finishOrder: null,
          bonusDrawNextTurn: 0,
          deck: buildRiderDeck({
            riderId: `${teamId}-spr`,
            profile: 'SPRINTEUR',
            muscleMode: 'OFFICIAL_MUSCLE',
            ...(ittFraction ? { ittFraction } : {}),
            nextInt: options.nextInt,
          }),
          combativeTokens: 0,
          sprintPoints: 0,
          komPoints: 0,
          inBreakaway: false,
          exhaustionTaken: 0,
        },
        {
          id: `${teamId}-rlr`,
          name: `${teamLabel} Rouleur`,
          shortCode: `M${m + 1}R`,
          teamId,
          teamName: teamLabel,
          teamKind: 'BOT_MUSCLE',
          colorHex: mColor,
          profile: 'ROULEUR',
          isHuman: false,
          isGruppetto: false,
          squareIndex: Math.max(0, startRowFront - 1),
          lane: Math.min(m + 1, (track.squares[startRowFront]?.lanes ?? 2) - 1),
          crashed: false,
          finished: false,
          finishTurn: null,
          finishOrder: null,
          bonusDrawNextTurn: 0,
          deck: buildRiderDeck({
            riderId: `${teamId}-rlr`,
            profile: 'ROULEUR',
            muscleMode: 'OFFICIAL_MUSCLE',
            ...(ittFraction ? { ittFraction } : {}),
            nextInt: options.nextInt,
          }),
          combativeTokens: 0,
          sprintPoints: 0,
          komPoints: 0,
          inBreakaway: false,
          exhaustionTaken: 0,
        },
      );
    }

    // 3. Seu Time (2 ciclistas — cartas físicas)
    riders.push(
      {
        id: 'player-rlr',
        name: 'Seu Rouleur',
        shortCode: 'RL',
        teamId: 'player',
        teamName: 'Seu Time',
        teamKind: 'PLAYER',
        colorHex: '#ef4444',
        profile: 'ROULEUR',
        isHuman: true,
        isGruppetto: false,
        squareIndex: Math.max(0, startRowFront - 2),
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
        id: 'player-spr',
        name: 'Seu Sprinteur',
        shortCode: 'SP',
        teamId: 'player',
        teamName: 'Seu Time',
        teamKind: 'PLAYER',
        colorHex: '#ef4444',
        profile: 'SPRINTEUR',
        isHuman: true,
        isGruppetto: false,
        squareIndex: Math.max(0, startRowFront - 2),
        lane: 1,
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
    );
  }

  const tileWeatherTokens = dealMeteoTokens(
    options.mode,
    options.weather,
    track.straightTileIndices,
    options.nextInt,
  );

  const hasBreakawayTile =
    options.mode === 'OSK_SOLO' &&
    !options.blueprint.isTimeTrial &&
    options.blueprint.setupTokens.includes('2');

  return {
    id: options.id,
    stageId: options.blueprint.id,
    mode: options.mode,
    isTimeTrial: options.blueprint.isTimeTrial ?? false,
    phase: hasBreakawayTile ? 'BREAKAWAY' : 'RACING',
    turn: 0,
    track,
    weather: options.weather,
    nextWeather: options.nextWeather,
    tileWeatherTokens,
    riders,
    breakawaySummary: [],
    lastBotDecisions: [],
    lastTurnEvents: [],
    checkpointAwards: [],
    history: [],
  };
}
