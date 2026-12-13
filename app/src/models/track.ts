import type { StageClassification, WeatherCondition } from './tour';

export type TerrainType =
  | 'START'
  | 'FLAT'
  | 'ASCENT'
  | 'DESCENT'
  | 'SUPPLY'
  | 'COBBLESTONES'
  | 'FINISH';

export type MeteoTokenType =
  | 'FAIR'
  | 'CROSSWIND'
  | 'TAILWIND'
  | 'HEADWIND'
  | 'WET'
  | 'FOG';

export interface TileSquareSpec {
  readonly terrain: TerrainType;
  readonly lanes: 1 | 2 | 3;
  readonly isSharpTurn?: boolean;
  readonly isRoundabout?: boolean;
  readonly isAfterFinish?: boolean;
}

export interface TileSpec {
  readonly code: string;
  readonly label: string;
  readonly isStraight: boolean;
  readonly isStart?: boolean;
  readonly isFinish?: boolean;
  readonly squares: readonly TileSquareSpec[];
}

export interface CheckpointSpec {
  readonly id: string;
  readonly kind: 'SPRINT' | 'KOM' | 'REFRESH';
  readonly squareIndex: number;
  readonly label: string;
  readonly points: readonly number[];
}

export interface StageBlueprint {
  readonly id: string;
  readonly tourId: string;
  readonly stageNumber: number;
  readonly name: string;
  readonly subtitle: string;
  readonly setupTokens: readonly string[];
  readonly isTimeTrial?: boolean;
  readonly ittDeckFraction?: 'ONE_THIRD' | 'TWO_THIRDS';
  readonly isLongRace?: boolean;
  readonly restDayAfter?: boolean;
  readonly baseWeatherHint?: WeatherCondition;
  readonly checkpoints: readonly CheckpointSpec[];
  readonly notes?: string;
}

export interface CompiledSquare {
  readonly index: number;
  readonly tileCode: string;
  readonly tileIndex: number;
  readonly terrain: TerrainType;
  readonly lanes: 1 | 2 | 3;
  readonly isSharpTurn: boolean;
  readonly isRoundabout: boolean;
  readonly isFinishLine: boolean;
  readonly isAfterFinish: boolean;
  readonly elevation: number;
}

export interface TrackStats {
  readonly totalRaceSquares: number;
  readonly flat: number;
  readonly ascent: number;
  readonly descent: number;
  readonly supply: number;
  readonly cobblestones: number;
}

export interface CompiledTrack {
  readonly stageId: string;
  readonly name: string;
  readonly setupTokens: readonly string[];
  readonly squares: readonly CompiledSquare[];
  readonly startLineIndex: number;
  readonly finishLineIndex: number;
  readonly stats: TrackStats;
  readonly classification: StageClassification;
  readonly straightTileIndices: readonly number[];
  readonly checkpoints: readonly CheckpointSpec[];
}
