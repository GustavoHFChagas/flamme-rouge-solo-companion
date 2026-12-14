import { z } from 'zod';
import { gameModeWireSchema, weatherConditionWireSchema } from './tour_wire';

export const terrainTypeWireSchema = z.enum([
  'START',
  'FLAT',
  'ASCENT',
  'DESCENT',
  'SUPPLY',
  'COBBLESTONES',
  'FINISH',
]);

export const meteoTokenWireSchema = z.enum([
  'FAIR',
  'CROSSWIND',
  'TAILWIND',
  'HEADWIND',
  'WET',
  'FOG',
]);

export const riderProfileWireSchema = z.enum([
  'ROULEUR',
  'SPRINTEUR',
  'BAROUDEUR',
  'PUNCHEUR',
  'GRIMPEUR',
  'PELOTON',
]);

export const specialistIdWireSchema = z.enum([
  'ROULEUR_BAROUDEUR',
  'ROULEUR_FLANDRIEN',
  'ROULEUR_GRIMPEUR',
  'ROULEUR_DOMESTIQUE',
  'ROULEUR_ROULEUR',
  'ROULEUR_PUNCHEUR',
  'SPRINTEUR_DESCENDEUR',
  'SPRINTEUR_POLYVALENT',
  'SPRINTEUR_MOUNTAINEER',
  'SPRINTEUR_SQUIRREL',
  'SPRINTEUR_SPRINTEUR',
  'SPRINTEUR_FLAHUTE',
]);

export const cardPowerWireSchema = z.enum([
  'NONE',
  'RECOVERY',
  'RELENTLESS',
  'BREAKAWAY',
  'CHASE',
  'NIMBLE',
  'STRONG_DESCENT',
  'STRONG_ASCENT',
]);

export const energyCardWireSchema = z.object({
  id: z.string(),
  value: z.number().int(),
  label: z.string(),
  isExhaustion: z.boolean(),
  isRedAscent: z.boolean(),
  ascentBonus: z.union([z.literal(0), z.literal(1)]),
  isAttack29: z.boolean(),
  isStrongDescent: z.boolean(),
  power: cardPowerWireSchema,
});

export const riderDeckWireSchema = z.object({
  drawPile: z.array(energyCardWireSchema),
  playedCards: z.array(energyCardWireSchema),
  exhaustionAdded: z.number().int().min(0),
});

export const riderStateWireSchema = z.object({
  id: z.string(),
  name: z.string(),
  shortCode: z.string(),
  teamId: z.string(),
  teamName: z.string(),
  teamKind: z.enum([
    'PLAYER',
    'BOT_OSK_A',
    'BOT_OSK_B',
    'BOT_PELOTON',
    'BOT_MUSCLE',
    'GRUPPETTO',
  ]),
  colorHex: z.string(),
  profile: riderProfileWireSchema,
  specialist: specialistIdWireSchema.optional(),
  isHuman: z.boolean(),
  isGruppetto: z.boolean(),
  squareIndex: z.number().int().min(0),
  lane: z.number().int().min(0),
  crashed: z.boolean(),
  finished: z.boolean(),
  finishTurn: z.number().int().nullable(),
  finishOrder: z.number().int().nullable(),
  bonusDrawNextTurn: z.number().int().min(0),
  deck: riderDeckWireSchema.nullable(),
  combativeTokens: z.number().int().min(0),
  sprintPoints: z.number().int().min(0),
  komPoints: z.number().int().min(0),
  inBreakaway: z.boolean(),
  exhaustionTaken: z.number().int().min(0),
});

export const checkpointSpecWireSchema = z.object({
  id: z.string(),
  kind: z.enum(['SPRINT', 'KOM', 'REFRESH']),
  squareIndex: z.number().int().min(0),
  label: z.string(),
  points: z.array(z.number().int()),
});

export const compiledSquareWireSchema = z.object({
  index: z.number().int().min(0),
  tileCode: z.string(),
  tileIndex: z.number().int().min(0),
  terrain: terrainTypeWireSchema,
  lanes: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  isSharpTurn: z.boolean(),
  isRoundabout: z.boolean(),
  isFinishLine: z.boolean(),
  isAfterFinish: z.boolean(),
  elevation: z.number(),
});

export const compiledTrackWireSchema = z.object({
  stageId: z.string(),
  name: z.string(),
  setupTokens: z.array(z.string()),
  squares: z.array(compiledSquareWireSchema),
  startLineIndex: z.number().int().min(0),
  finishLineIndex: z.number().int().min(0),
  stats: z.object({
    totalRaceSquares: z.number().int().min(0),
    flat: z.number().int().min(0),
    ascent: z.number().int().min(0),
    descent: z.number().int().min(0),
    supply: z.number().int().min(0),
    cobblestones: z.number().int().min(0),
  }),
  classification: z.enum(['FLAT', 'HILLY', 'MOUNTAIN']),
  straightTileIndices: z.array(z.number().int().min(0)),
  checkpoints: z.array(checkpointSpecWireSchema),
});

export const botDecisionWireSchema = z.object({
  riderId: z.string(),
  riderName: z.string(),
  drawnCards: z.array(energyCardWireSchema),
  chosenCard: energyCardWireSchema,
  returnedToBottom: z.array(energyCardWireSchema),
  effectiveTerrain: z.enum(['FLAT', 'ASCENT', 'DESCENT', 'SUPPLY']),
  priorityTier: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).nullable(),
  reason: z.string(),
});

export const turnEventWireSchema = z.object({
  kind: z.enum([
    'MOVE',
    'CRASH',
    'GRUPPETTO_SWAP',
    'SLIPSTREAM',
    'EXHAUSTION',
    'CHECKPOINT',
    'FINISH',
    'COMBATIVE',
  ]),
  riderId: z.string().optional(),
  message: z.string(),
});

export const checkpointAwardWireSchema = z.object({
  checkpointId: z.string(),
  kind: z.enum(['SPRINT', 'KOM']),
  riderId: z.string(),
  points: z.number().int(),
  turn: z.number().int(),
});

export const breakawayBidSummaryWireSchema = z.object({
  riderId: z.string(),
  riderName: z.string(),
  teamId: z.string(),
  firstCard: z.number().int(),
  secondCard: z.number().int(),
  baroudeurBonus: z.number().int(),
  totalBid: z.number().int(),
  wonBreakaway: z.boolean(),
});

export const racePhaseWireSchema = z.enum([
  'GRID_SETUP',
  'BREAKAWAY',
  'RACING',
  'SLIPSTREAM',
  'FINISHED',
]);

export const stageRaceSnapshotWireSchema = z.object({
  turn: z.number().int().min(0),
  phase: racePhaseWireSchema,
  riders: z.array(riderStateWireSchema),
  turnStartSquares: z.record(z.string(), z.number().int().min(0)),
  checkpointAwards: z.array(checkpointAwardWireSchema),
  lastBotDecisions: z.array(botDecisionWireSchema),
  lastTurnEvents: z.array(turnEventWireSchema),
  lastSlipstreamEvents: z.array(turnEventWireSchema),
});

export const stageRaceWireSchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string().min(1),
  stageId: z.string().min(1),
  mode: gameModeWireSchema,
  isTimeTrial: z.boolean(),
  phase: racePhaseWireSchema,
  turn: z.number().int().min(0),
  track: compiledTrackWireSchema,
  weather: weatherConditionWireSchema,
  nextWeather: weatherConditionWireSchema,
  tileWeatherTokens: z.record(z.string(), meteoTokenWireSchema),
  riders: z.array(riderStateWireSchema),
  turnStartSquares: z.record(z.string(), z.number().int().min(0)),
  breakawaySummary: z.array(breakawayBidSummaryWireSchema),
  lastBotDecisions: z.array(botDecisionWireSchema),
  lastTurnEvents: z.array(turnEventWireSchema),
  lastSlipstreamEvents: z.array(turnEventWireSchema),
  checkpointAwards: z.array(checkpointAwardWireSchema),
  refreshesApplied: z.number().int().min(0).optional(),
  history: z.array(stageRaceSnapshotWireSchema),
});

export type StageRaceWire = z.infer<typeof stageRaceWireSchema>;
