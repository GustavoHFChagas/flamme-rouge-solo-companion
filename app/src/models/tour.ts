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

export interface TourCampaignConfig {
  readonly mode: GameMode;
  readonly useMuscleBots: boolean;
  readonly useSpecialists: boolean;
  readonly initialPlayerExhaustion: number;
}

export interface TourCampaign {
  readonly id: string;
  readonly name: string;
  readonly tourCatalogId: string;
  readonly currentStageNumber: number;
  readonly currentWeather: WeatherCondition;
  readonly nextWeather: WeatherCondition;
  readonly config: TourCampaignConfig;
}
