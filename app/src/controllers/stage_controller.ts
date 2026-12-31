import {
  championshipModelToWire,
  championshipWireToModel,
  parseChampionshipFromJson,
  serializeChampionshipToJson,
} from '../adapters/championship_adapter';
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
  completeStageAndAdvance,
  computeTeamStandings,
  createTourChampionship,
  selectChampionshipStage,
} from '../logic/championship_engine';
import {
  generateBalancedCompetitiveDraft,
  pickRandomStageByTerrain,
  rollCompetitiveStageMeteo,
} from '../logic/competitive_draft';
import {
  moveRiderManually,
  resolveMovementPhase,
  resolveSlipstreamAndEndPhase,
  undoLastTurn,
} from '../logic/movement_engine';
import { applyLongRaceRefresh } from '../logic/refresh_engine';
import { STAGE_PRESETS } from '../logic/stage_presets';
import {
  confirmStartingGrid,
  createStageRace,
  placeRiderOnStartGrid,
  updateRiderColor,
} from '../logic/stage_setup';
import { findStageInCatalogs, findTourCatalog, TOUR_CATALOGS } from '../logic/tour_catalogs';
import { buildCustomStageBlueprint, compileTrack } from '../logic/track_compiler';
import {
  dealMeteoTokens,
  resolveInitialOskWeather,
  resolveNextOskWeather,
} from '../logic/weather_and_stage';
import type {
  CompetitiveBalanceMode,
  CompetitiveDraftResult,
  CompetitivePlayerSeed,
  CompetitivePoolKind,
  CompetitiveStageMeteo,
  CompetitiveTerrainFocus,
} from '../models/competitive';
import type { SpecialistId } from '../models/deck';
import type { PlayerCardInput, StageRaceState } from '../models/race';
import type {
  GameMode,
  TeamStanding,
  TourCampaignConfig,
  TourCatalog,
  TourChampionship,
  WeatherCondition,
} from '../models/tour';
import type { CompiledTrack, StageBlueprint } from '../models/track';

const ACTIVE_RACE_ID = 'active-stage-race';
const ACTIVE_CHAMPIONSHIP_ID = 'active-championship';

export interface StartStageParams {
  readonly mode: GameMode;
  readonly stageId: string;
  readonly useMuscleBots: boolean;
  readonly useSpecialists: boolean;
  readonly muscleTeamCount?: 1 | 2;
  readonly playerSpecialists?: Readonly<Record<string, SpecialistId>>;
  readonly weatherOverride?: WeatherCondition;
}

export interface StartCustomStageParams {
  readonly mode: GameMode;
  readonly name: string;
  readonly setupString: string;
  readonly useMuscleBots: boolean;
  readonly useSpecialists: boolean;
  readonly muscleTeamCount?: 1 | 2;
  readonly playerSpecialists?: Readonly<Record<string, SpecialistId>>;
}

export interface StartChampionshipParams {
  readonly tourCatalogId: string;
  readonly config: TourCampaignConfig;
}

export type ImportedSaveResult =
  | { readonly kind: 'CHAMPIONSHIP'; readonly championship: TourChampionship }
  | { readonly kind: 'SINGLE_RACE'; readonly race: StageRaceState };

export interface StageController {
  getTourCatalogs(): readonly TourCatalog[];
  getStagePresets(): readonly StageBlueprint[];
  loadOrCreateRace(): Promise<StageRaceState>;
  loadActiveChampionship(): Promise<TourChampionship | null>;
  listSavedChampionships(): Promise<readonly TourChampionship[]>;
  switchChampionship(championshipId: string): Promise<TourChampionship | null>;
  deleteChampionship(championshipId: string): Promise<void>;
  getTeamStandings(championship: TourChampionship): readonly TeamStanding[];
  startChampionship(params: StartChampionshipParams): Promise<TourChampionship>;
  syncChampionshipRace(
    championship: TourChampionship,
    updatedRace: StageRaceState,
  ): Promise<TourChampionship>;
  completeChampionshipStage(championship: TourChampionship): Promise<TourChampionship>;
  jumpToChampionshipStage(
    championship: TourChampionship,
    stageIndex: number,
  ): Promise<TourChampionship>;
  exitChampionship(): Promise<void>;
  triggerLongRaceRefresh(race: StageRaceState): Promise<StageRaceState>;
  generateCompetitiveDraft(params: {
    readonly players: readonly CompetitivePlayerSeed[];
    readonly ridersPerTeam: 2 | 3;
    readonly poolKind: CompetitivePoolKind;
    readonly balanceMode: CompetitiveBalanceMode;
    readonly terrainFocus: CompetitiveTerrainFocus;
    readonly allowDuplicates?: boolean;
  }): CompetitiveDraftResult;
  pickCompetitiveStage(terrainFocus: CompetitiveTerrainFocus): StageBlueprint;
  compileStagePreview(stageId: string): CompiledTrack | null;
  rollCompetitiveMeteo(stageId: string, useOsk2d6: boolean): CompetitiveStageMeteo | null;
  startPresetStage(params: StartStageParams): Promise<StageRaceState>;
  startCustomStage(params: StartCustomStageParams): Promise<StageRaceState>;
  restartCurrentStage(race: StageRaceState): Promise<StageRaceState>;
  exportRaceJson(race: StageRaceState): { readonly filename: string; readonly content: string };
  exportChampionshipJson(championship: TourChampionship): {
    readonly filename: string;
    readonly content: string;
  };
  importRaceJson(jsonText: string): Promise<StageRaceState>;
  importSaveJson(jsonText: string): Promise<ImportedSaveResult>;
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
  const persistRace = async (race: StageRaceState): Promise<StageRaceState> => {
    await storage.saveRace(raceModelToWire(race));
    return race;
  };

  const persistChampionship = async (champ: TourChampionship): Promise<TourChampionship> => {
    await storage.saveChampionship(championshipModelToWire(champ));
    await storage.saveActiveChampionshipId(champ.id);
    if (champ.activeRace) {
      await storage.saveRace(raceModelToWire({ ...champ.activeRace, id: ACTIVE_RACE_ID }));
    }
    return champ;
  };

  const buildRaceFromBlueprint = (
    blueprint: StageBlueprint,
    mode: GameMode,
    useMuscleBots: boolean,
    useSpecialists: boolean,
    muscleTeamCount?: 1 | 2,
    weatherOverride?: WeatherCondition,
    playerSpecialists?: Readonly<Record<string, SpecialistId>>,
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
      ...(playerSpecialists ? { playerSpecialists } : {}),
      nextInt: rng.nextInt,
    });
  };

  return {
    getTourCatalogs(): readonly TourCatalog[] {
      return TOUR_CATALOGS;
    },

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
      const defaultStage = STAGE_PRESETS.find((s) => !s.isTimeTrial) ?? STAGE_PRESETS[0]!;
      const initial = buildRaceFromBlueprint(defaultStage, 'OSK_SOLO', false, true);
      return persistRace(initial);
    },

    async loadActiveChampionship(): Promise<TourChampionship | null> {
      const activeId = (await storage.loadActiveChampionshipId()) ?? ACTIVE_CHAMPIONSHIP_ID;
      const raw = await storage.loadChampionship(activeId);
      if (!raw) return null;
      try {
        return championshipWireToModel(raw);
      } catch {
        return null;
      }
    },

    async listSavedChampionships(): Promise<readonly TourChampionship[]> {
      const raws = await storage.listChampionships();
      const parsed: TourChampionship[] = [];
      for (const raw of raws) {
        try {
          parsed.push(championshipWireToModel(raw));
        } catch {
          // Ignora registros antigos corrompidos
        }
      }
      return parsed;
    },

    async switchChampionship(championshipId: string): Promise<TourChampionship | null> {
      const raw = await storage.loadChampionship(championshipId);
      if (!raw) return null;
      try {
        const model = championshipWireToModel(raw);
        await storage.saveActiveChampionshipId(model.id);
        if (model.activeRace) {
          await storage.saveRace(raceModelToWire({ ...model.activeRace, id: ACTIVE_RACE_ID }));
        }
        return model;
      } catch {
        return null;
      }
    },

    async deleteChampionship(championshipId: string): Promise<void> {
      await storage.deleteChampionship(championshipId);
      const activeId = await storage.loadActiveChampionshipId();
      if (activeId === championshipId) {
        await storage.saveActiveChampionshipId(null);
      }
    },

    getTeamStandings(championship: TourChampionship): readonly TeamStanding[] {
      return computeTeamStandings(championship.standings);
    },

    async startChampionship(params: StartChampionshipParams): Promise<TourChampionship> {
      const catalog = findTourCatalog(params.tourCatalogId) ?? TOUR_CATALOGS[0]!;
      const uniqueSuffix = `${Date.now().toString(36)}-${rng.nextInt(10000)}`;
      const champ = createTourChampionship({
        id: `champ-${catalog.id}-${uniqueSuffix}`,
        catalog,
        config: params.config,
        nextInt: rng.nextInt,
        roll2d6: rng.roll2d6,
      });
      return persistChampionship(champ);
    },

    async syncChampionshipRace(
      championship: TourChampionship,
      updatedRace: StageRaceState,
    ): Promise<TourChampionship> {
      const colorById = new Map(updatedRace.riders.map((r) => [r.id, r.colorHex]));
      const updated: TourChampionship = {
        ...championship,
        currentWeather: updatedRace.weather,
        nextWeather: updatedRace.nextWeather,
        standings: championship.standings.map((s) => ({
          ...s,
          colorHex: colorById.get(s.riderId) ?? s.colorHex,
        })),
        activeRace: updatedRace,
      };
      return persistChampionship(updated);
    },

    async completeChampionshipStage(championship: TourChampionship): Promise<TourChampionship> {
      const catalog = findTourCatalog(championship.tourCatalogId) ?? TOUR_CATALOGS[0]!;
      const next = completeStageAndAdvance({
        championship,
        catalog,
        nextInt: rng.nextInt,
        roll2d6: rng.roll2d6,
      });
      return persistChampionship(next);
    },

    async jumpToChampionshipStage(
      championship: TourChampionship,
      stageIndex: number,
    ): Promise<TourChampionship> {
      const catalog = findTourCatalog(championship.tourCatalogId) ?? TOUR_CATALOGS[0]!;
      const next = selectChampionshipStage({
        championship,
        catalog,
        stageIndex,
        nextInt: rng.nextInt,
        roll2d6: rng.roll2d6,
      });
      return persistChampionship(next);
    },

    async exitChampionship(): Promise<void> {
      await storage.saveActiveChampionshipId(null);
    },

    async triggerLongRaceRefresh(race: StageRaceState): Promise<StageRaceState> {
      const refreshed = applyLongRaceRefresh(race, rng.nextInt, rng.roll2d6);
      return persistRace(refreshed);
    },

    generateCompetitiveDraft(params): CompetitiveDraftResult {
      return generateBalancedCompetitiveDraft({
        ...params,
        nextInt: rng.nextInt,
      });
    },

    pickCompetitiveStage(terrainFocus: CompetitiveTerrainFocus): StageBlueprint {
      return pickRandomStageByTerrain(STAGE_PRESETS, terrainFocus, rng.nextInt);
    },

    compileStagePreview(stageId: string): CompiledTrack | null {
      const bp = findStageInCatalogs(stageId);
      return bp ? compileTrack(bp) : null;
    },

    rollCompetitiveMeteo(stageId: string, useOsk2d6: boolean): CompetitiveStageMeteo | null {
      const bp = findStageInCatalogs(stageId);
      if (!bp) return null;
      return rollCompetitiveStageMeteo(bp, useOsk2d6, rng.nextInt, rng.roll2d6);
    },

    async startPresetStage(params: StartStageParams): Promise<StageRaceState> {
      const blueprint = findStageInCatalogs(params.stageId) ?? STAGE_PRESETS[0]!;
      const race = buildRaceFromBlueprint(
        blueprint,
        params.mode,
        params.useMuscleBots,
        params.useSpecialists,
        params.muscleTeamCount,
        params.weatherOverride,
        params.playerSpecialists,
      );
      return persistRace(race);
    },

    async startCustomStage(params: StartCustomStageParams): Promise<StageRaceState> {
      const blueprint = buildCustomStageBlueprint(params.name, params.setupString);
      const race = buildRaceFromBlueprint(
        blueprint,
        params.mode,
        params.useMuscleBots,
        params.useSpecialists,
        params.muscleTeamCount,
        undefined,
        params.playerSpecialists,
      );
      return persistRace(race);
    },

    async restartCurrentStage(race: StageRaceState): Promise<StageRaceState> {
      const preset = findStageInCatalogs(race.stageId);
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

      const colorById = new Map(race.riders.map((r) => [r.id, r.colorHex]));
      const withPreservedColors: StageRaceState = {
        ...fresh,
        riders: fresh.riders.map((r) => ({
          ...r,
          colorHex: colorById.get(r.id) ?? r.colorHex,
        })),
      };

      return persistRace(withPreservedColors);
    },

    exportRaceJson(race: StageRaceState): { readonly filename: string; readonly content: string } {
      const safeStage = race.stageId.replace(/[^a-zA-Z0-9_-]/g, '-');
      return {
        filename: `flamme-rouge-${safeStage}-t${race.turn}.json`,
        content: serializeRaceToJson(race),
      };
    },

    exportChampionshipJson(championship: TourChampionship): {
      readonly filename: string;
      readonly content: string;
    } {
      const safeTour = championship.tourCatalogId.replace(/[^a-zA-Z0-9_-]/g, '-');
      const stageNum = championship.currentStageIndex + 1;
      return {
        filename: `flamme-rouge-campeonato-${safeTour}-e${stageNum}.json`,
        content: serializeChampionshipToJson(championship),
      };
    },

    async importRaceJson(jsonText: string): Promise<StageRaceState> {
      const parsed = parseRaceFromJson(jsonText);
      const normalized: StageRaceState = {
        ...parsed,
        id: ACTIVE_RACE_ID,
      };
      return persistRace(normalized);
    },

    async importSaveJson(jsonText: string): Promise<ImportedSaveResult> {
      let raw: unknown;
      try {
        raw = JSON.parse(jsonText);
      } catch {
        throw new Error('Arquivo JSON inválido ou malformado.');
      }

      if (
        typeof raw === 'object' &&
        raw !== null &&
        'kind' in raw &&
        (raw as { kind?: unknown }).kind === 'CHAMPIONSHIP'
      ) {
        const parsed = parseChampionshipFromJson(jsonText);
        const saved = await persistChampionship(parsed);
        return { kind: 'CHAMPIONSHIP', championship: saved };
      }

      const parsedRace = parseRaceFromJson(jsonText);
      const savedRace = await persistRace({ ...parsedRace, id: ACTIVE_RACE_ID });
      return { kind: 'SINGLE_RACE', race: savedRace };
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
      return persistRace({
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
      return persistRace(next);
    },

    async confirmGrid(race: StageRaceState): Promise<StageRaceState> {
      const next = confirmStartingGrid(race);
      return persistRace(next);
    },

    async setRiderColor(
      race: StageRaceState,
      riderId: string,
      colorHex: string,
      applyToTeam = false,
    ): Promise<StageRaceState> {
      const next = updateRiderColor(race, riderId, colorHex, applyToTeam);
      return persistRace(next);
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
      return persistRace({
        ...race,
        phase: 'RACING',
        riders: result.updatedRiders,
        breakawaySummary: result.summary,
      });
    },

    async skipBreakaway(race: StageRaceState): Promise<StageRaceState> {
      return persistRace({
        ...race,
        phase: 'RACING',
      });
    },

    async playMovementPhase(
      race: StageRaceState,
      playerInputs: readonly PlayerCardInput[],
    ): Promise<StageRaceState> {
      const next = resolveMovementPhase(race, playerInputs, rng.nextInt);
      return persistRace(next);
    },

    async applySlipstreamPhase(race: StageRaceState): Promise<StageRaceState> {
      const next = resolveSlipstreamAndEndPhase(race);
      return persistRace(next);
    },

    async adjustRiderSquare(
      race: StageRaceState,
      riderId: string,
      deltaSquares: number,
    ): Promise<StageRaceState> {
      const next = moveRiderManually(race, riderId, deltaSquares);
      return persistRace(next);
    },

    async undoTurn(race: StageRaceState): Promise<StageRaceState> {
      const prev = undoLastTurn(race);
      return persistRace(prev);
    },
  };
}
