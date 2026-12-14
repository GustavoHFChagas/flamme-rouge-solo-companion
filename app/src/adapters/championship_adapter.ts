import type { ChampionshipRiderStanding, TourChampionship } from '../models/tour';
import {
  tourChampionshipWireSchema,
  type TourChampionshipWire,
} from '../wire/championship_wire';
import { raceModelToWire, raceWireToModel } from './race_adapter';

export function formatGcGap(seconds: number): string {
  if (seconds <= 0) {
    return '00:00';
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `+${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatStageDelta(seconds: number): string {
  if (seconds === 0) return '00:00';
  const sign = seconds < 0 ? '-' : '+';
  const abs = Math.abs(seconds);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  return `${sign}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function mapStandingFromWire(
  s: TourChampionshipWire['standings'][number],
): ChampionshipRiderStanding {
  return {
    riderId: s.riderId,
    name: s.name,
    shortCode: s.shortCode,
    teamId: s.teamId,
    teamName: s.teamName,
    colorHex: s.colorHex,
    profile: s.profile,
    ...(s.specialist ? { specialist: s.specialist } : {}),
    isHuman: s.isHuman,
    gcTimeSeconds: s.gcTimeSeconds,
    sprintPoints: s.sprintPoints,
    komPoints: s.komPoints,
    combativeStagePoints: s.combativeStagePoints,
    combativeTotalTokens: s.combativeTotalTokens,
    tourPoints: s.tourPoints,
    carriedExhaustion: s.carriedExhaustion,
    lastStageRank: s.lastStageRank,
    stageWins: s.stageWins,
  };
}

export function championshipModelToWire(model: TourChampionship): TourChampionshipWire {
  return {
    schemaVersion: 1,
    kind: 'CHAMPIONSHIP',
    id: model.id,
    name: model.name,
    tourCatalogId: model.tourCatalogId,
    config: {
      mode: model.config.mode,
      useMuscleBots: model.config.useMuscleBots,
      useSpecialists: model.config.useSpecialists,
      muscleTeamCount: model.config.muscleTeamCount,
      initialPlayerExhaustion: model.config.initialPlayerExhaustion,
      ...(model.config.playerSpecialists
        ? { playerSpecialists: { ...model.config.playerSpecialists } }
        : {}),
      ...(model.config.playerTraits ? { playerTraits: { ...model.config.playerTraits } } : {}),
    },
    currentStageIndex: model.currentStageIndex,
    status: model.status,
    currentWeather: model.currentWeather,
    nextWeather: model.nextWeather,
    standings: model.standings.map((s) => ({ ...s })),
    completedStages: model.completedStages.map((c) => ({
      ...c,
      results: c.results.map((r) => ({ ...r })),
    })),
    activeRace: model.activeRace ? raceModelToWire(model.activeRace) : null,
  };
}

export function championshipWireToModel(raw: unknown): TourChampionship {
  const parsed = tourChampionshipWireSchema.parse(raw);
  return {
    id: parsed.id,
    name: parsed.name,
    tourCatalogId: parsed.tourCatalogId,
    config: {
      mode: parsed.config.mode,
      useMuscleBots: parsed.config.useMuscleBots,
      useSpecialists: parsed.config.useSpecialists,
      muscleTeamCount: parsed.config.muscleTeamCount,
      initialPlayerExhaustion: parsed.config.initialPlayerExhaustion,
      ...(parsed.config.playerSpecialists
        ? { playerSpecialists: parsed.config.playerSpecialists }
        : {}),
      ...(parsed.config.playerTraits ? { playerTraits: parsed.config.playerTraits } : {}),
    },
    currentStageIndex: parsed.currentStageIndex,
    status: parsed.status,
    currentWeather: parsed.currentWeather,
    nextWeather: parsed.nextWeather,
    standings: parsed.standings.map(mapStandingFromWire),
    completedStages: parsed.completedStages,
    activeRace: parsed.activeRace ? raceWireToModel(parsed.activeRace) : null,
  };
}

export function serializeChampionshipToJson(model: TourChampionship): string {
  return JSON.stringify(championshipModelToWire(model), null, 2);
}

export function parseChampionshipFromJson(jsonText: string): TourChampionship {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    throw new Error('Arquivo JSON inválido ou malformado.');
  }
  try {
    return championshipWireToModel(raw);
  } catch {
    throw new Error('Arquivo JSON não corresponde a um Campeonato válido do Flamme Rouge.');
  }
}
