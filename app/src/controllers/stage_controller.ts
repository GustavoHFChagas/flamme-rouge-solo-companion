import {
  parseRaceFromJson,
  raceModelToWire,
  raceWireToModel,
  serializeRaceToJson,
} from '../adapters/race_adapter';
import type { RngPort } from '../diplomat/rng_out';
import type { StoragePort } from '../diplomat/storage_out';
import { resolveOskBreakaway, type PlayerBreakawayBid } from '../logic/breakaway_engine';
import {
  moveRiderManually,
  resolveMovementPhase,
  resolveSlipstreamAndEndPhase,
  undoLastTurn,
} from '../logic/movement_engine';
import { STAGE_PRESETS } from '../logic/stage_presets';
import {
  confirmStartingGrid,
  createStageRace,
  placeRiderOnStartGrid,
  updateRiderColor,
} from '../logic/stage_setup';
import { buildCustomStageBlueprint } from '../logic/track_compiler';
import {
  dealMeteoTokens,
  resolveInitialOskWeather,
  resolveNextOskWeather,
} from '../logic/weather_and_stage';
import type { PlayerCardInput, StageRaceState } from '../models/race';
import type { GameMode, WeatherCondition } from '../models/tour';
import type { StageBlueprint } from '../models/track';

const ACTIVE_RACE_ID = 'active-stage-race';

export interface StartStageParams {
  readonly mode: GameMode;
  readonly stageId: string;
  readonly useMuscleBots: boolean;
  readonly useSpecialists: boolean;
  readonly muscleTeamCount?: 1 | 2;
  readonly weatherOverride?: WeatherCondition;
}

export interface StartCustomStageParams {
  readonly mode: GameMode;
  readonly name: string;
  readonly setupString: string;
  readonly useMuscleBots: boolean;
  readonly useSpecialists: boolean;
  readonly muscleTeamCount?: 1 | 2;
}

export interface StageController {
  getStagePresets(): readonly StageBlueprint[];
  loadOrCreateRace(): Promise<StageRaceState>;
  startPresetStage(params: StartStageParams): Promise<StageRaceState>;
  startCustomStage(params: StartCustomStageParams): Promise<StageRaceState>;
  restartCurrentStage(race: StageRaceState): Promise<StageRaceState>;
  exportRaceJson(race: StageRaceState): { readonly filename: string; readonly content: string };
  importRaceJson(jsonText: string): Promise<StageRaceState>;
  rerollWeather(race: StageRaceState): Promise<StageRaceState>;
  placeOnStartGrid(
    race: StageRaceState,
    riderId: string,
    targetSquareIndex: number,
    targetLane: number,
  ): Promise<StageRaceState>;
  confirmGrid(race: StageRaceState): Promise<StageRaceState>;
  setRiderColor(
    race: StageRaceState,
    riderId: string,
    colorHex: string,
    applyToTeam?: boolean,
  ): Promise<StageRaceState>;
  runBreakaway(race: StageRaceState, playerBid: PlayerBreakawayBid | null): Promise<StageRaceState>;
  skipBreakaway(race: StageRaceState): Promise<StageRaceState>;
  playMovementPhase(
    race: StageRaceState,
    playerInputs: readonly PlayerCardInput[],
  ): Promise<StageRaceState>;
  applySlipstreamPhase(race: StageRaceState): Promise<StageRaceState>;
  adjustRiderSquare(
    race: StageRaceState,
    riderId: string,
    deltaSquares: number,
  ): Promise<StageRaceState>;
  undoTurn(race: StageRaceState): Promise<StageRaceState>;
}

export function createStageController(storage: StoragePort, rng: RngPort): StageController {
  const persist = async (race: StageRaceState): Promise<StageRaceState> => {
    await storage.saveRace(raceModelToWire(race));
    return race;
  };

  const buildRaceFromBlueprint = (
    blueprint: StageBlueprint,
    mode: GameMode,
    useMuscleBots: boolean,
    useSpecialists: boolean,
    muscleTeamCount?: 1 | 2,
    weatherOverride?: WeatherCondition,
  ): StageRaceState => {
    const weather =
      weatherOverride ?? blueprint.baseWeatherHint ?? resolveInitialOskWeather(rng.roll2d6());
    const nextWeather = resolveNextOskWeather(weather, rng.roll2d6());
    return createStageRace({
      id: ACTIVE_RACE_ID,
      blueprint,
      mode,
      weather,
      nextWeather,
      useMuscleBots,
      useSpecialists,
      ...(muscleTeamCount ? { muscleTeamCount } : {}),
      nextInt: rng.nextInt,
    });
  };

  return {
    getStagePresets(): readonly StageBlueprint[] {
      return STAGE_PRESETS;
    },

    async loadOrCreateRace(): Promise<StageRaceState> {
      const raw = await storage.loadRace(ACTIVE_RACE_ID);
      if (raw) {
        try {
          return raceWireToModel(raw);
        } catch {
          // Schema antigo ou inválido: recria estado limpo
        }
      }
      const defaultStage = STAGE_PRESETS[0]!;
      const initial = buildRaceFromBlueprint(defaultStage, 'OSK_SOLO', false, true);
      return persist(initial);
    },

    async startPresetStage(params: StartStageParams): Promise<StageRaceState> {
      const blueprint = STAGE_PRESETS.find((s) => s.id === params.stageId) ?? STAGE_PRESETS[0]!;
      const race = buildRaceFromBlueprint(
        blueprint,
        params.mode,
        params.useMuscleBots,
        params.useSpecialists,
        params.muscleTeamCount,
        params.weatherOverride,
      );
      return persist(race);
    },

    async startCustomStage(params: StartCustomStageParams): Promise<StageRaceState> {
      const blueprint = buildCustomStageBlueprint(params.name, params.setupString);
      const race = buildRaceFromBlueprint(
        blueprint,
        params.mode,
        params.useMuscleBots,
        params.useSpecialists,
        params.muscleTeamCount,
      );
      return persist(race);
    },

    async restartCurrentStage(race: StageRaceState): Promise<StageRaceState> {
      const preset = STAGE_PRESETS.find((s) => s.id === race.stageId);
      const blueprint: StageBlueprint = preset ?? {
        id: race.stageId,
        tourId: 'custom',
        stageNumber: 1,
        name: race.track.name,
        subtitle: `Setup: ${race.track.setupTokens.join(' ')}`,
        setupTokens: race.track.setupTokens,
        isTimeTrial: race.isTimeTrial,
        checkpoints: race.track.checkpoints,
      };

      const hasSpecialists = race.riders.some((r) => r.specialist !== undefined);
      const muscleTeams = new Set(
        race.riders.filter((r) => r.teamKind === 'BOT_MUSCLE').map((r) => r.teamId),
      ).size;
      const muscleTeamCount: 1 | 2 = muscleTeams >= 2 ? 2 : 1;

      const fresh = buildRaceFromBlueprint(
        blueprint,
        race.mode,
        race.mode === 'OFFICIAL_GRAND_TOUR',
        hasSpecialists,
        muscleTeamCount,
      );

      // Preserva as cores customizadas das miniaturas escolhidas pelo jogador
      const colorById = new Map(race.riders.map((r) => [r.id, r.colorHex]));
      const withPreservedColors: StageRaceState = {
        ...fresh,
        riders: fresh.riders.map((r) => ({
          ...r,
          colorHex: colorById.get(r.id) ?? r.colorHex,
        })),
      };

      return persist(withPreservedColors);
    },

    exportRaceJson(race: StageRaceState): { readonly filename: string; readonly content: string } {
      const safeStage = race.stageId.replace(/[^a-zA-Z0-9_-]/g, '-');
      return {
        filename: `flamme-rouge-${safeStage}-t${race.turn}.json`,
        content: serializeRaceToJson(race),
      };
    },

    async importRaceJson(jsonText: string): Promise<StageRaceState> {
      const parsed = parseRaceFromJson(jsonText);
      const normalized: StageRaceState = {
        ...parsed,
        id: ACTIVE_RACE_ID,
      };
      return persist(normalized);
    },

    async rerollWeather(race: StageRaceState): Promise<StageRaceState> {
      const weather = resolveInitialOskWeather(rng.roll2d6());
      const nextWeather = resolveNextOskWeather(weather, rng.roll2d6());
      const tileWeatherTokens = dealMeteoTokens(
        race.mode,
        weather,
        race.track.straightTileIndices,
        rng.nextInt,
      );
      return persist({
        ...race,
        weather,
        nextWeather,
        tileWeatherTokens,
      });
    },

    async placeOnStartGrid(
      race: StageRaceState,
      riderId: string,
      targetSquareIndex: number,
      targetLane: number,
    ): Promise<StageRaceState> {
      const next = placeRiderOnStartGrid(race, riderId, targetSquareIndex, targetLane);
      return persist(next);
    },

    async confirmGrid(race: StageRaceState): Promise<StageRaceState> {
      const next = confirmStartingGrid(race);
      return persist(next);
    },

    async setRiderColor(
      race: StageRaceState,
      riderId: string,
      colorHex: string,
      applyToTeam = false,
    ): Promise<StageRaceState> {
      const next = updateRiderColor(race, riderId, colorHex, applyToTeam);
      return persist(next);
    },

    async runBreakaway(
      race: StageRaceState,
      playerBid: PlayerBreakawayBid | null,
    ): Promise<StageRaceState> {
      const breakawaySquare = Math.min(
        race.track.finishLineIndex - 1,
        race.track.startLineIndex + 5,
      );
      const result = resolveOskBreakaway(
        race.riders,
        playerBid,
        breakawaySquare,
        2,
        rng.nextInt,
      );
      return persist({
        ...race,
        phase: 'RACING',
        riders: result.updatedRiders,
        breakawaySummary: result.summary,
      });
    },

    async skipBreakaway(race: StageRaceState): Promise<StageRaceState> {
      return persist({
        ...race,
        phase: 'RACING',
      });
    },

    async playMovementPhase(
      race: StageRaceState,
      playerInputs: readonly PlayerCardInput[],
    ): Promise<StageRaceState> {
      const next = resolveMovementPhase(race, playerInputs, rng.nextInt);
      return persist(next);
    },

    async applySlipstreamPhase(race: StageRaceState): Promise<StageRaceState> {
      const next = resolveSlipstreamAndEndPhase(race);
      return persist(next);
    },

    async adjustRiderSquare(
      race: StageRaceState,
      riderId: string,
      deltaSquares: number,
    ): Promise<StageRaceState> {
      const next = moveRiderManually(race, riderId, deltaSquares);
      return persist(next);
    },

    async undoTurn(race: StageRaceState): Promise<StageRaceState> {
      const prev = undoLastTurn(race);
      return persist(prev);
    },
  };
}
