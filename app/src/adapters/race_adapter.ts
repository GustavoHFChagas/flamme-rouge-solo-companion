import type { SpecialistId } from '../models/deck';
import type { RiderState, StageRaceState, TurnEvent } from '../models/race';
import type { GameMode, RiderProfile, StageClassification, WeatherCondition } from '../models/tour';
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
