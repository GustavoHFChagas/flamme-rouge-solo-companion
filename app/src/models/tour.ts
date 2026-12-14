import type { SpecialistId } from './deck';
import type { StageRaceState } from './race';
import type { StageBlueprint } from './track';

export type GameMode = 'OSK_SOLO' | 'OFFICIAL_GRAND_TOUR';

export type RiderProfile =
  | 'ROULEUR'
  | 'SPRINTEUR'
  | 'BAROUDEUR'
  | 'PUNCHEUR'
  | 'GRIMPEUR'
  | 'PELOTON';

export type WeatherCondition = 'STORM' | 'WIND' | 'CLOUD' | 'SUN' | 'HEATWAVE';

export type StageClassification = 'FLAT' | 'HILLY' | 'MOUNTAIN';

export type GrandTourTraitId =
  | 'CLIMBER'
  | 'SPRINTER'
  | 'ROULEUR_STEADY'
  | 'DESCENDER'
  | 'COBBLES_MASTER'
  | 'IRON_LUNGS';

export interface TeamStanding {
  readonly teamId: string;
  readonly teamName: string;
  readonly colorHex: string;
  readonly isHuman: boolean;
  readonly totalGcSeconds: number;
  readonly gapSeconds: number;
  readonly stageWins: number;
  readonly tourPoints: number;
  readonly riderCount: number;
}

export interface TourCatalog {
  readonly id: string;
  readonly name: string;
  readonly year: number;
  readonly region: string;
  readonly description: string;
  readonly accentHex: string;
  readonly stages: readonly StageBlueprint[];
}

export interface ChampionshipRiderStanding {
  readonly riderId: string;
  readonly name: string;
  readonly shortCode: string;
  readonly teamId: string;
  readonly teamName: string;
  readonly colorHex: string;
  readonly profile: RiderProfile;
  readonly specialist?: SpecialistId;
  readonly isHuman: boolean;
  /** Tempo acumulado na Classificação Geral (segundos relativos; menor = melhor = Camisa Amarela) */
  readonly gcTimeSeconds: number;
  readonly sprintPoints: number;
  readonly komPoints: number;
  /** Pontos de etapa do Super Combativo OSK (+1 para vencedor de tokens da etapa) */
  readonly combativeStagePoints: number;
  /** Total acumulado de tokens de liderança (desempate do Super Combativo OSK) */
  readonly combativeTotalTokens: number;
  /** Tour Points (3/2/1 por pódio de etapa + GC final) */
  readonly tourPoints: number;
  /** Cartas de Exhaustion carregadas para a próxima etapa (jogador + bots vencedores de etapa) */
  readonly carriedExhaustion: number;
  readonly lastStageRank: number | null;
  readonly stageWins: number;
}

export interface StageRiderResult {
  readonly riderId: string;
  readonly riderName: string;
  readonly teamId: string;
  readonly rank: number;
  /** Diferença de tempo na etapa em segundos (0 = vencedor da etapa; pode ter bônus -10s) */
  readonly stageTimeSeconds: number;
  readonly bonusSeconds: number;
  readonly sprintPoints: number;
  readonly komPoints: number;
  readonly combativeTokens: number;
  readonly wonCombativePoint: boolean;
  readonly tourPointsEarned: number;
  readonly exhaustionNextStage: number;
}

export interface CompletedStageSummary {
  readonly stageId: string;
  readonly stageNumber: number;
  readonly stageName: string;
  readonly weather: WeatherCondition;
  readonly turnsPlayed: number;
  readonly winnerRiderId: string;
  readonly winnerName: string;
  readonly combativeWinnerId: string | null;
  readonly results: readonly StageRiderResult[];
}

export interface TourCampaignConfig {
  readonly mode: GameMode;
  readonly useMuscleBots: boolean;
  readonly useSpecialists: boolean;
  readonly muscleTeamCount: 1 | 2;
  readonly initialPlayerExhaustion: number;
  /** Especialistas selecionados pelo jogador humano (chave = riderId, ex.: 'player-spr') */
  readonly playerSpecialists?: Readonly<Record<string, SpecialistId>>;
  /** Special Traits do Grand Tour Oficial selecionados pelo jogador humano */
  readonly playerTraits?: Readonly<Record<string, GrandTourTraitId>>;
}

export interface TourChampionship {
  readonly id: string;
  readonly name: string;
  readonly tourCatalogId: string;
  readonly config: TourCampaignConfig;
  /** Índice 0-based na lista de etapas do campeonato */
  readonly currentStageIndex: number;
  readonly status: 'IN_PROGRESS' | 'COMPLETED';
  readonly currentWeather: WeatherCondition;
  readonly nextWeather: WeatherCondition;
  readonly standings: readonly ChampionshipRiderStanding[];
  readonly completedStages: readonly CompletedStageSummary[];
  /** Estado da etapa atualmente em andamento (ou null entre etapas/finalizado) */
  readonly activeRace: StageRaceState | null;
}
