import { z } from 'zod';

export const gameModeWireSchema = z.enum(['OSK_SOLO', 'OFFICIAL_GRAND_TOUR']);

export const weatherConditionWireSchema = z.enum([
  'STORM',
  'WIND',
  'CLOUD',
  'SUN',
  'HEATWAVE',
]);

export const tourCampaignWireSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  name: z.string().min(1),
  tourCatalogId: z.string().min(1),
  currentStageNumber: z.number().int().min(1),
  currentWeather: weatherConditionWireSchema,
  nextWeather: weatherConditionWireSchema,
  config: z.object({
    mode: gameModeWireSchema,
    useMuscleBots: z.boolean(),
    useSpecialists: z.boolean(),
    initialPlayerExhaustion: z.number().int().min(0).max(15),
  }),
});

export type TourCampaignWire = z.infer<typeof tourCampaignWireSchema>;
