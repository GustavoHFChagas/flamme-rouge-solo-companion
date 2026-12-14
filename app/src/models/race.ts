import type { EnergyCard, RiderDeck, SpecialistId } from './deck';
import type { GameMode, RiderProfile, WeatherCondition } from './tour';
import type { CompiledTrack, MeteoTokenType } from './track';

export type TeamKind =
  | 'PLAYER'
  | 'BOT_OSK_A'
  | 'BOT_OSK_B'
  | 'BOT_PELOTON'
  | 'BOT_MUSCLE'
  | 'GRUPPETTO';

export type RacePhase = 'GRID_SETUP' | 'BREAKAWAY' | 'RACING' | 'SLIPSTREAM' | 'FINISHED';

export interface RiderState {
  readonly id: string;
  readonly name: string;
  readonly shortCode: string;
  readonly teamId: string;
  readonly teamName: string;
  readonly teamKind: TeamKind;
  readonly colorHex: string;
  readonly profile: RiderProfile;
  readonly specialist?: SpecialistId;
  readonly isHuman: boolean;
  readonly isGruppetto: boolean;
  /** Índice em track.squares (casas < startLineIndex estão no grid de largada) */
  readonly squareIndex: number;
  /** 0 = faixa mais à direita (preferencial), 1 = meio/esquerda, 2 = esquerda (Supply) */
  readonly lane: number;
  readonly crashed: boolean;
  readonly finished: boolean;
  readonly finishTurn: number | null;
  readonly finishOrder: number | null;
  readonly bonusDrawNextTurn: number;
  readonly deck: RiderDeck | null;
  readonly combativeTokens: number;
  readonly sprintPoints: number;
  readonly komPoints: number;
  readonly inBreakaway: boolean;
  readonly exhaustionTaken: number;
}

export interface PlayerCardInput {
  readonly riderId: string;
  readonly cardValue: number;
  readonly isExhaustion?: boolean;
  readonly isRedAscent?: boolean;
  readonly ascentBonus?: 0 | 1;
  readonly isStrongDescent?: boolean;
}

export type EffectiveBotTerrain = 'FLAT' | 'ASCENT' | 'DESCENT' | 'SUPPLY';

export interface BotDecisionRecord {
  readonly riderId: string;
  readonly riderName: string;
  readonly drawnCards: readonly EnergyCard[];
  readonly chosenCard: EnergyCard;
  readonly returnedToBottom: readonly EnergyCard[];
  readonly effectiveTerrain: EffectiveBotTerrain;
  readonly priorityTier: 1 | 2 | 3 | 4 | null;
  readonly reason: string;
}

export type TurnEventKind =
  | 'MOVE'
  | 'CRASH'
  | 'GRUPPETTO_SWAP'
  | 'SLIPSTREAM'
  | 'EXHAUSTION'
  | 'CHECKPOINT'
  | 'FINISH'
  | 'COMBATIVE';

export interface TurnEvent {
  readonly kind: TurnEventKind;
  readonly riderId?: string;
  readonly message: string;
}

export interface CheckpointAward {
  readonly checkpointId: string;
  readonly kind: 'SPRINT' | 'KOM';
  readonly riderId: string;
  readonly points: number;
  readonly turn: number;
}

export interface BreakawayBidSummary {
  readonly riderId: string;
  readonly riderName: string;
  readonly teamId: string;
  readonly firstCard: number;
  readonly secondCard: number;
  readonly baroudeurBonus: number;
  readonly totalBid: number;
  readonly wonBreakaway: boolean;
}

export interface StageRaceSnapshot {
  readonly turn: number;
  readonly phase: RacePhase;
  readonly riders: readonly RiderState[];
  readonly turnStartSquares: Readonly<Record<string, number>>;
  readonly checkpointAwards: readonly CheckpointAward[];
  readonly lastBotDecisions: readonly BotDecisionRecord[];
  readonly lastTurnEvents: readonly TurnEvent[];
  readonly lastSlipstreamEvents: readonly TurnEvent[];
}

export interface StageRaceState {
  readonly id: string;
  readonly stageId: string;
  readonly mode: GameMode;
  readonly isTimeTrial: boolean;
  readonly phase: RacePhase;
  readonly turn: number;
  readonly track: CompiledTrack;
  readonly weather: WeatherCondition;
  readonly nextWeather: WeatherCondition;
  /** Mapa de tileIndex -> token Météo ativo naquele tile reto */
  readonly tileWeatherTokens: Readonly<Record<number, MeteoTokenType>>;
  readonly riders: readonly RiderState[];
  /** Posições no início do turno atual (para detectar checkpoints após movimentação + vácuo) */
  readonly turnStartSquares: Readonly<Record<string, number>>;
  readonly breakawaySummary: readonly BreakawayBidSummary[];
  readonly lastBotDecisions: readonly BotDecisionRecord[];
  readonly lastTurnEvents: readonly TurnEvent[];
  readonly lastSlipstreamEvents: readonly TurnEvent[];
  readonly checkpointAwards: readonly CheckpointAward[];
  readonly refreshesApplied?: number;
  readonly history: readonly StageRaceSnapshot[];
}
