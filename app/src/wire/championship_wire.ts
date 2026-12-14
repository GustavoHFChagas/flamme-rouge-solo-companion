import { z } from 'zod';
import {
  riderProfileWireSchema,
  specialistIdWireSchema,
  stageRaceWireSchema,
} from './race_wire';
import { gameModeWireSchema, weatherConditionWireSchema } from './tour_wire';

export const championshipRiderStandingWireSchema = z.object({
  riderId: z.string(),
  name: z.string(),
  shortCode: z.string(),
  teamId: z.string(),
  teamName: z.string(),
  colorHex: z.string(),
  profile: riderProfileWireSchema,
  specialist: specialistIdWireSchema.optional(),
  isHuman: z.boolean(),
  gcTimeSeconds: z.number().int(),
  sprintPoints: z.number().int().min(0),
  komPoints: z.number().int().min(0),
  combativeStagePoints: z.number().int().min(0),
  combativeTotalTokens: z.number().int().min(0),
  tourPoints: z.number().int().min(0),
  carriedExhaustion: z.number().int().min(0),
  lastStageRank: z.number().int().nullable(),
  stageWins: z.number().int().min(0),
});

export const stageRiderResultWireSchema = z.object({
  riderId: z.string(),
  riderName: z.string(),
  teamId: z.string(),
  rank: z.number().int().min(1),
  stageTimeSeconds: z.number().int(),
  bonusSeconds: z.number().int(),
  sprintPoints: z.number().int().min(0),
  komPoints: z.number().int().min(0),
  combativeTokens: z.number().int().min(0),
  wonCombativePoint: z.boolean(),
  tourPointsEarned: z.number().int().min(0),
  exhaustionNextStage: z.number().int().min(0),
});

export const completedStageSummaryWireSchema = z.object({
  stageId: z.string(),
  stageNumber: z.number().int().min(1),
  stageName: z.string(),
  weather: weatherConditionWireSchema,
  turnsPlayed: z.number().int().min(0),
  winnerRiderId: z.string(),
  winnerName: z.string(),
  combativeWinnerId: z.string().nullable(),
  results: z.array(stageRiderResultWireSchema),
});

export const grandTourTraitIdWireSchema = z.enum([
  'CLIMBER',
  'SPRINTER',
  'ROULEUR_STEADY',
  'DESCENDER',
  'COBBLES_MASTER',
  'IRON_LUNGS',
]);

export const tourChampionshipWireSchema = z.object({
  schemaVersion: z.literal(1),
  kind: z.literal('CHAMPIONSHIP'),
  id: z.string().min(1),
  name: z.string().min(1),
  tourCatalogId: z.string().min(1),
  config: z.object({
    mode: gameModeWireSchema,
    useMuscleBots: z.boolean(),
    useSpecialists: z.boolean(),
    muscleTeamCount: z.union([z.literal(1), z.literal(2)]),
    initialPlayerExhaustion: z.number().int().min(0).max(15),
    playerSpecialists: z.record(z.string(), specialistIdWireSchema).optional(),
    playerTraits: z.record(z.string(), grandTourTraitIdWireSchema).optional(),
  }),
  currentStageIndex: z.number().int().min(0),
  status: z.enum(['IN_PROGRESS', 'COMPLETED']),
  currentWeather: weatherConditionWireSchema,
  nextWeather: weatherConditionWireSchema,
  standings: z.array(championshipRiderStandingWireSchema),
  completedStages: z.array(completedStageSummaryWireSchema),
  activeRace: stageRaceWireSchema.nullable(),
});

export type TourChampionshipWire = z.infer<typeof tourChampionshipWireSchema>;
