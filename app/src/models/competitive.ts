import type { SpecialistId } from './deck';
import type { RiderProfile, StageClassification, WeatherCondition } from './tour';
import type { MeteoTokenType } from './track';

export type CompetitivePoolKind =
  | 'GRAND_TOUR_SPECIALISTS'
  | 'ASYMMETRIC_PROFILES'
  | 'HYBRID_ALL';

export type CompetitiveBalanceMode =
  | 'BALANCED_ASYMMETRIC'
  | 'MIRROR_NONSTANDARD'
  | 'SNAKE_DRAFT_POOL';

export type CompetitiveTerrainFocus = 'BALANCED' | StageClassification;

export interface CompetitivePlayerSeed {
  readonly id: string;
  readonly name: string;
  readonly colorHex: string;
}

export interface DraftedRiderOption {
  readonly id: string;
  readonly slotLabel: string;
  readonly profile: RiderProfile;
  readonly specialist?: SpecialistId;
  readonly displayName: string;
  /** Resumo ordenado das cartas reais do baralho físico (ex.: "3×3, 3×4, 3×5, 3×6▲, 3×7") */
  readonly cardValuesSummary: string;
  readonly totalEnergy: number;
  readonly ascentRating: number;
  readonly sprintRating: number;
  readonly powerScore: number;
  readonly swapInstruction?: string;
}

export interface CompetitivePlayerTeam {
  readonly playerId: string;
  readonly playerName: string;
  readonly colorHex: string;
  readonly riders: readonly DraftedRiderOption[];
  readonly teamEnergy: number;
  readonly teamPowerScore: number;
  /** Ordem sorteada (1..N) para escolher posição no Grid de Largada / Snake Draft */
  readonly draftPickOrder: number;
}

export interface CompetitiveDraftResult {
  readonly poolKind: CompetitivePoolKind;
  readonly balanceMode: CompetitiveBalanceMode;
  readonly terrainFocus: CompetitiveTerrainFocus;
  readonly ridersPerTeam: 2 | 3;
  readonly teams: readonly CompetitivePlayerTeam[];
  /** Pool comum balanceado quando o modo é SNAKE_DRAFT_POOL */
  readonly draftPool: readonly DraftedRiderOption[];
  /** Diferença exata de Power Score entre o time mais forte e o mais fraco */
  readonly maxPowerSpread: number;
  readonly fairnessLabel: 'EXCELENTE' | 'BOM' | 'VARIADO';
}

export interface CompetitiveStageMeteo {
  readonly stageId: string;
  readonly stageName: string;
  readonly weather: WeatherCondition;
  readonly nextWeather: WeatherCondition;
  readonly straightTokens: readonly {
    readonly tileIndex: number;
    readonly tileCode: string;
    readonly token: MeteoTokenType;
  }[];
}
