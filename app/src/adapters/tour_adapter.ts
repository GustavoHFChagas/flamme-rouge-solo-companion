import type { TourCampaign } from '../models/tour';
import { tourCampaignWireSchema, type TourCampaignWire } from '../wire/tour_wire';

export function campaignModelToWire(model: TourCampaign): TourCampaignWire {
  return {
    schemaVersion: 1,
    id: model.id,
    name: model.name,
    tourCatalogId: model.tourCatalogId,
    currentStageNumber: model.currentStageNumber,
    currentWeather: model.currentWeather,
    nextWeather: model.nextWeather,
    config: {
      mode: model.config.mode,
      useMuscleBots: model.config.useMuscleBots,
      useSpecialists: model.config.useSpecialists,
      initialPlayerExhaustion: model.config.initialPlayerExhaustion,
    },
  };
}

export function campaignWireToModel(raw: unknown): TourCampaign {
  const parsed = tourCampaignWireSchema.parse(raw);
  return {
    id: parsed.id,
    name: parsed.name,
    tourCatalogId: parsed.tourCatalogId,
    currentStageNumber: parsed.currentStageNumber,
    currentWeather: parsed.currentWeather,
    nextWeather: parsed.nextWeather,
    config: {
      mode: parsed.config.mode,
      useMuscleBots: parsed.config.useMuscleBots,
      useSpecialists: parsed.config.useSpecialists,
      initialPlayerExhaustion: parsed.config.initialPlayerExhaustion,
    },
  };
}
