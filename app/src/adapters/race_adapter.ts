import type { SpecialistId } from '../models/deck';
import type { RiderState, StageRaceState, TurnEvent } from '../models/race';
import type {
  GameMode,
  GrandTourTraitId,
  RiderProfile,
  StageClassification,
  WeatherCondition,
} from '../models/tour';
import type { MeteoTokenType, TerrainType } from '../models/track';
import { stageRaceWireSchema, type StageRaceWire } from '../wire/race_wire';

export interface RiderColorPreset {
  readonly id: string;
  readonly name: string;
  readonly hex: string;
  readonly lightText: boolean;
}

/** Cores oficiais das miniaturas de Flamme Rouge (Base + Peloton + extras) */
export const RIDER_COLOR_PRESETS: readonly RiderColorPreset[] = [
  { id: 'red', name: 'Vermelho', hex: '#dc2626', lightText: true },
  { id: 'blue', name: 'Azul', hex: '#2563eb', lightText: true },
  { id: 'green', name: 'Verde', hex: '#16a34a', lightText: true },
  { id: 'black', name: 'Preto', hex: '#18181b', lightText: true },
  { id: 'pink', name: 'Rosa', hex: '#ec4899', lightText: true },
  { id: 'white', name: 'Branco', hex: '#f4f4f5', lightText: false },
  { id: 'yellow', name: 'Amarelo', hex: '#eab308', lightText: false },
  { id: 'orange', name: 'Laranja', hex: '#ea580c', lightText: true },
  { id: 'purple', name: 'Roxo', hex: '#9333ea', lightText: true },
  { id: 'gray', name: 'Cinza', hex: '#71717a', lightText: true },
];

export function isLightRiderColor(hex: string): boolean {
  const preset = RIDER_COLOR_PRESETS.find((c) => c.hex.toLowerCase() === hex.toLowerCase());
  return preset ? !preset.lightText : false;
}

export const MODE_LABELS: Readonly<Record<GameMode, string>> = {
  OSK_SOLO: 'OSK Solo (3 ciclistas + Gruppetto)',
  OFFICIAL_GRAND_TOUR: 'Grand Tour Oficial (2 ciclistas + Peloton/Muscle)',
};

export const WEATHER_LABELS: Readonly<
  Record<WeatherCondition, { readonly name: string; readonly summary: string }>
> = {
  STORM: {
    name: 'Storm',
    summary: 'Chuva ativa + risco de queda em curvas fechadas (e, g, i, j, o, p, I, J, P)',
  },
  WIND: {
    name: 'Wind',
    summary: '3 tokens de vento obrigatórios (Crosswind, Tailwind, Headwind), sem Fog',
  },
  CLOUD: {
    name: 'Cloud',
    summary: 'Expansão Météo completa (incluindo Wet e Fog)',
  },
  SUN: {
    name: 'Sun',
    summary: 'Sem tokens de chuva (Wet) nem neblina (Fog)',
  },
  HEATWAVE: {
    name: 'Heatwave',
    summary: 'Calor extremo: toda Exhaustion vai para o TOPO do baralho!',
  },
};

export const METEO_TOKEN_LABELS: Readonly<Record<MeteoTokenType, string>> = {
  FAIR: 'Tempo Bom',
  CROSSWIND: 'Crosswind (sem slipstream)',
  TAILWIND: 'Tailwind (+1 carta)',
  HEADWIND: 'Headwind (-1 carta / bot 1 carta)',
  WET: 'Wet (queda se bloqueado)',
  FOG: 'Fog (queda se maior carta bloqueada)',
};

export const TERRAIN_LABELS: Readonly<Record<TerrainType, string>> = {
  START: 'Largada',
  FLAT: 'Plano',
  ASCENT: 'Subida (Ascent · máx 5)',
  DESCENT: 'Descida (Descent · mín 5)',
  SUPPLY: 'Supply Zone (mín 4 · 3 faixas)',
  COBBLESTONES: 'Cobblestones (sem slipstream)',
  FINISH: 'Chegada',
};

export const STAGE_CLASS_LABELS: Readonly<Record<StageClassification, string>> = {
  FLAT: 'Flat (< 6 subidas)',
  HILLY: 'Hilly (6–11 subidas)',
  MOUNTAIN: 'Mountain (> 11 subidas)',
};

export const PROFILE_LABELS: Readonly<Record<RiderProfile, string>> = {
  ROULEUR: 'Rouleur',
  SPRINTEUR: 'Sprinteur',
  BAROUDEUR: 'Baroudeur',
  PUNCHEUR: 'Puncheur',
  GRIMPEUR: 'Grimpeur',
  PELOTON: 'Peloton',
};

export const SPECIALIST_LABELS: Readonly<Record<SpecialistId, string>> = {
  ROULEUR_BAROUDEUR: 'Baroudeur',
  ROULEUR_FLANDRIEN: 'Flandrien',
  ROULEUR_GRIMPEUR: 'Grimpeur',
  ROULEUR_DOMESTIQUE: 'Domestique',
  ROULEUR_ROULEUR: 'Super Rouleur',
  ROULEUR_PUNCHEUR: 'Puncheur',
  SPRINTEUR_DESCENDEUR: 'Descendeur',
  SPRINTEUR_POLYVALENT: 'Polyvalent',
  SPRINTEUR_MOUNTAINEER: 'Mountaineer',
  SPRINTEUR_SQUIRREL: 'Squirrel',
  SPRINTEUR_SPRINTEUR: 'Super Sprinteur',
  SPRINTEUR_FLAHUTE: 'Flahute',
};

export interface SpecialistDetail {
  readonly id: SpecialistId;
  readonly name: string;
  readonly baseGroup: 'ROULEUR' | 'SPRINTEUR';
  readonly swapSummary: string;
  readonly powerHint: string;
}

export const SPECIALIST_DETAILS: readonly SpecialistDetail[] = [
  {
    id: 'ROULEUR_GRIMPEUR',
    name: 'Grimpeur',
    baseGroup: 'ROULEUR',
    swapSummary: '-3, -4 · +6+, +7+',
    powerHint: 'Cartas 6+ e 7+ sobem com bônus +1 em Ascent (7/8 casas).',
  },
  {
    id: 'ROULEUR_BAROUDEUR',
    name: 'Baroudeur',
    baseGroup: 'ROULEUR',
    swapSummary: '-3, -4 · +6▲, +8',
    powerHint: '+1 no leilão de Breakaway e forte em fugas longas.',
  },
  {
    id: 'ROULEUR_PUNCHEUR',
    name: 'Puncheur',
    baseGroup: 'ROULEUR',
    swapSummary: '-3, -5 · +7▲, +8',
    powerHint: 'Aceleração explosiva em cotas curtas e finais ondulados.',
  },
  {
    id: 'ROULEUR_FLANDRIEN',
    name: 'Flandrien',
    baseGroup: 'ROULEUR',
    swapSummary: '-3 · +6 (Relentless)',
    powerHint: 'Excelente em Cobblestones (pavé) e perseguições.',
  },
  {
    id: 'ROULEUR_DOMESTIQUE',
    name: 'Domestique',
    baseGroup: 'ROULEUR',
    swapSummary: '-7 · +5 (Recovery)',
    powerHint: 'Ritmo constante para puxar o time e proteger o líder.',
  },
  {
    id: 'ROULEUR_ROULEUR',
    name: 'Super Rouleur',
    baseGroup: 'ROULEUR',
    swapSummary: '-3 · +8',
    powerHint: 'Alta velocidade sustentada no plano e em ITTs.',
  },
  {
    id: 'SPRINTEUR_SPRINTEUR',
    name: 'Super Sprinteur',
    baseGroup: 'SPRINTEUR',
    swapSummary: '-2, -3 · +10, +11',
    powerHint: 'Cartas 10 e 11 devastadoras na chegada massiva no plano.',
  },
  {
    id: 'SPRINTEUR_DESCENDEUR',
    name: 'Descendeur',
    baseGroup: 'SPRINTEUR',
    swapSummary: '-4 · +3[7▼]',
    powerHint: 'Carta 3[7▼] vale mínimo 7 casas quando começa em Descida (Descent).',
  },
  {
    id: 'SPRINTEUR_MOUNTAINEER',
    name: 'Mountaineer',
    baseGroup: 'SPRINTEUR',
    swapSummary: '-2, -9 · +6▲, +7▲',
    powerHint: 'Sprinteur resistente que sobrevive a subidas íngremes.',
  },
  {
    id: 'SPRINTEUR_POLYVALENT',
    name: 'Polyvalent',
    baseGroup: 'SPRINTEUR',
    swapSummary: '-2 · +6',
    powerHint: 'Deck equilibrado entre velocidade de ponta e resistência.',
  },
  {
    id: 'SPRINTEUR_SQUIRREL',
    name: 'Squirrel',
    baseGroup: 'SPRINTEUR',
    swapSummary: '-3 · +5 (Nimble)',
    powerHint: 'Ágil no pelotão para escapar de bloqueios e curvas fechadas.',
  },
  {
    id: 'SPRINTEUR_FLAHUTE',
    name: 'Flahute',
    baseGroup: 'SPRINTEUR',
    swapSummary: '-2 · +6 (Chase)',
    powerHint: 'Especialista em clássicas com paralelepípedos e vento.',
  },
];

export interface GrandTourTraitDetail {
  readonly id: GrandTourTraitId;
  readonly name: string;
  readonly summary: string;
}

export const GRAND_TOUR_TRAIT_DETAILS: readonly GrandTourTraitDetail[] = [
  {
    id: 'CLIMBER',
    name: 'Escalador (Climber)',
    summary: 'Em Ascent, pode usar carta 6 sem ser limitado a 5 (1× por subida / mesa).',
  },
  {
    id: 'SPRINTER',
    name: 'Velocista (Sprinter)',
    summary: 'Na reta final (último tile), +1 de alcance em cartas 9 ou mais altas.',
  },
  {
    id: 'ROULEUR_STEADY',
    name: 'Rodador (Steady Pace)',
    summary: 'No plano em solitário, ignora 1ª Exhaustion da etapa.',
  },
  {
    id: 'DESCENDER',
    name: 'Descedor (Daredevil)',
    summary: 'Em Descent, velocidade mínima sobe para 6 em vez de 5.',
  },
  {
    id: 'COBBLES_MASTER',
    name: 'Rei dos Pavés (Cobbles)',
    summary: 'Pode receber Slipstreaming mesmo entrando/saindo de Cobblestones.',
  },
  {
    id: 'IRON_LUNGS',
    name: 'Pulmão de Aço (Iron Lungs)',
    summary: 'Entre etapas do Grand Tour, descarta +1 carta extra de Exhaustion.',
  },
];

function mapRiderFromWire(r: StageRaceWire['riders'][number]): RiderState {
  return {
    id: r.id,
    name: r.name,
    shortCode: r.shortCode,
    teamId: r.teamId,
    teamName: r.teamName,
    teamKind: r.teamKind,
    colorHex: r.colorHex,
    profile: r.profile,
    ...(r.specialist ? { specialist: r.specialist } : {}),
    isHuman: r.isHuman,
    isGruppetto: r.isGruppetto,
    squareIndex: r.squareIndex,
    lane: r.lane,
    crashed: r.crashed,
    finished: r.finished,
    finishTurn: r.finishTurn,
    finishOrder: r.finishOrder,
    bonusDrawNextTurn: r.bonusDrawNextTurn,
    deck: r.deck,
    combativeTokens: r.combativeTokens,
    sprintPoints: r.sprintPoints,
    komPoints: r.komPoints,
    inBreakaway: r.inBreakaway,
    exhaustionTaken: r.exhaustionTaken,
  };
}

function mapEventFromWire(e: StageRaceWire['lastTurnEvents'][number]): TurnEvent {
  return {
    kind: e.kind,
    ...(e.riderId ? { riderId: e.riderId } : {}),
    message: e.message,
  };
}

export function raceModelToWire(model: StageRaceState): StageRaceWire {
  const stringTokens: Record<string, MeteoTokenType> = {};
  for (const [k, v] of Object.entries(model.tileWeatherTokens)) {
    stringTokens[String(k)] = v;
  }

  // Limita o histórico persistido aos últimos 15 turnos para manter o IndexedDB ultraleve
  const trimmedHistory = model.history.slice(-15);

  return {
    schemaVersion: 2,
    id: model.id,
    stageId: model.stageId,
    mode: model.mode,
    isTimeTrial: model.isTimeTrial,
    phase: model.phase,
    turn: model.turn,
    track: {
      ...model.track,
      setupTokens: [...model.track.setupTokens],
      squares: [...model.track.squares],
      straightTileIndices: [...model.track.straightTileIndices],
      checkpoints: model.track.checkpoints.map((c) => ({ ...c, points: [...c.points] })),
    },
    weather: model.weather,
    nextWeather: model.nextWeather,
    tileWeatherTokens: stringTokens,
    riders: model.riders.map((r) => ({
      ...r,
      deck: r.deck
        ? {
            drawPile: [...r.deck.drawPile],
            playedCards: [...r.deck.playedCards],
            exhaustionAdded: r.deck.exhaustionAdded,
          }
        : null,
    })),
    turnStartSquares: { ...model.turnStartSquares },
    breakawaySummary: [...model.breakawaySummary],
    lastBotDecisions: model.lastBotDecisions.map((d) => ({
      ...d,
      drawnCards: [...d.drawnCards],
      returnedToBottom: [...d.returnedToBottom],
    })),
    lastTurnEvents: [...model.lastTurnEvents],
    lastSlipstreamEvents: [...model.lastSlipstreamEvents],
    checkpointAwards: [...model.checkpointAwards],
    ...(model.refreshesApplied !== undefined ? { refreshesApplied: model.refreshesApplied } : {}),
    history: trimmedHistory.map((h) => ({
      turn: h.turn,
      phase: h.phase,
      riders: h.riders.map((r) => ({
        ...r,
        deck: r.deck
          ? {
              drawPile: [...r.deck.drawPile],
              playedCards: [...r.deck.playedCards],
              exhaustionAdded: r.deck.exhaustionAdded,
            }
          : null,
      })),
      turnStartSquares: { ...h.turnStartSquares },
      checkpointAwards: [...h.checkpointAwards],
      lastBotDecisions: h.lastBotDecisions.map((d) => ({
        ...d,
        drawnCards: [...d.drawnCards],
        returnedToBottom: [...d.returnedToBottom],
      })),
      lastTurnEvents: [...h.lastTurnEvents],
      lastSlipstreamEvents: [...h.lastSlipstreamEvents],
    })),
  };
}

export function raceWireToModel(raw: unknown): StageRaceState {
  const parsed = stageRaceWireSchema.parse(raw);
  const numericTokens: Record<number, MeteoTokenType> = {};
  for (const [k, v] of Object.entries(parsed.tileWeatherTokens)) {
    const num = Number(k);
    if (!Number.isNaN(num)) {
      numericTokens[num] = v;
    }
  }

  return {
    id: parsed.id,
    stageId: parsed.stageId,
    mode: parsed.mode,
    isTimeTrial: parsed.isTimeTrial,
    phase: parsed.phase,
    turn: parsed.turn,
    track: parsed.track,
    weather: parsed.weather,
    nextWeather: parsed.nextWeather,
    tileWeatherTokens: numericTokens,
    riders: parsed.riders.map(mapRiderFromWire),
    turnStartSquares: parsed.turnStartSquares,
    breakawaySummary: parsed.breakawaySummary,
    lastBotDecisions: parsed.lastBotDecisions,
    lastTurnEvents: parsed.lastTurnEvents.map(mapEventFromWire),
    lastSlipstreamEvents: parsed.lastSlipstreamEvents.map(mapEventFromWire),
    checkpointAwards: parsed.checkpointAwards,
    ...(parsed.refreshesApplied !== undefined ? { refreshesApplied: parsed.refreshesApplied } : {}),
    history: parsed.history.map((h) => ({
      turn: h.turn,
      phase: h.phase,
      riders: h.riders.map(mapRiderFromWire),
      turnStartSquares: h.turnStartSquares,
      checkpointAwards: h.checkpointAwards,
      lastBotDecisions: h.lastBotDecisions,
      lastTurnEvents: h.lastTurnEvents.map(mapEventFromWire),
      lastSlipstreamEvents: h.lastSlipstreamEvents.map(mapEventFromWire),
    })),
  };
}

export function serializeRaceToJson(model: StageRaceState): string {
  return JSON.stringify(raceModelToWire(model), null, 2);
}

export function parseRaceFromJson(jsonText: string): StageRaceState {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    throw new Error('Arquivo JSON inválido ou malformado.');
  }
  try {
    return raceWireToModel(raw);
  } catch {
    throw new Error('Este arquivo JSON não corresponde a um save válido do Flamme Rouge (schema v2).');
  }
}
