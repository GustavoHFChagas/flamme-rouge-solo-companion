import { campaignModelToWire, campaignWireToModel } from '../adapters/tour_adapter';
import type { RngPort } from '../diplomat/rng_out';
import type { StoragePort } from '../diplomat/storage_out';
import { resolveInitialOskWeather, resolveNextOskWeather } from '../logic/weather_and_stage';
import type { GameMode, TourCampaign } from '../models/tour';

const DEFAULT_CAMPAIGN_ID = 'active-grand-tour';

export function createInitialCampaign(mode: GameMode, rng: RngPort): TourCampaign {
  const currentWeather = resolveInitialOskWeather(rng.roll2d6());
  const nextWeather = resolveNextOskWeather(currentWeather, rng.roll2d6());

  return {
    id: DEFAULT_CAMPAIGN_ID,
    name: mode === 'OSK_SOLO' ? 'Tour de France (OSK Solo)' : 'Grand Tour Oficial',
    tourCatalogId: 'tdf-2025',
    currentStageNumber: 1,
    currentWeather,
    nextWeather,
    config: {
      mode,
      useMuscleBots: mode === 'OFFICIAL_GRAND_TOUR',
      useSpecialists: true,
      initialPlayerExhaustion: mode === 'OFFICIAL_GRAND_TOUR' ? 3 : 0,
    },
  };
}

export interface TourController {
  loadOrCreateCampaign(): Promise<TourCampaign>;
  switchMode(mode: GameMode): Promise<TourCampaign>;
}

export function createTourController(storage: StoragePort, rng: RngPort): TourController {
  return {
    async loadOrCreateCampaign(): Promise<TourCampaign> {
      const raw = await storage.loadCampaign(DEFAULT_CAMPAIGN_ID);
      if (!raw) {
        const initial = createInitialCampaign('OSK_SOLO', rng);
        await storage.saveCampaign(campaignModelToWire(initial));
        return initial;
      }
      return campaignWireToModel(raw);
    },
    async switchMode(mode: GameMode): Promise<TourCampaign> {
      const next = createInitialCampaign(mode, rng);
      await storage.saveCampaign(campaignModelToWire(next));
      return next;
    },
  };
}
