import type { GameMode, StageClassification, WeatherCondition } from '../models/tour';
import type { MeteoTokenType } from '../models/track';
import { shuffleCards, type NextIntFn } from './deck_builder';

const INITIAL_WEATHER_MAP: Readonly<Record<number, WeatherCondition>> = {
  2: 'STORM',
  3: 'STORM',
  4: 'WIND',
  5: 'CLOUD',
  6: 'WIND',
  7: 'CLOUD',
  8: 'SUN',
  9: 'CLOUD',
  10: 'SUN',
  11: 'HEATWAVE',
  12: 'HEATWAVE',
};

const NEXT_WEATHER_MATRIX: Readonly<
  Record<WeatherCondition, Readonly<Record<number, WeatherCondition>>>
> = {
  STORM: {
    2: 'SUN',
    3: 'SUN',
    4: 'WIND',
    5: 'STORM',
    6: 'STORM',
    7: 'WIND',
    8: 'CLOUD',
    9: 'WIND',
    10: 'CLOUD',
    11: 'SUN',
    12: 'HEATWAVE',
  },
  WIND: {
    2: 'HEATWAVE',
    3: 'HEATWAVE',
    4: 'WIND',
    5: 'WIND',
    6: 'WIND',
    7: 'SUN',
    8: 'CLOUD',
    9: 'CLOUD',
    10: 'STORM',
    11: 'STORM',
    12: 'STORM',
  },
  CLOUD: {
    2: 'WIND',
    3: 'WIND',
    4: 'CLOUD',
    5: 'CLOUD',
    6: 'CLOUD',
    7: 'SUN',
    8: 'WIND',
    9: 'STORM',
    10: 'HEATWAVE',
    11: 'SUN',
    12: 'HEATWAVE',
  },
  SUN: {
    2: 'STORM',
    3: 'STORM',
    4: 'SUN',
    5: 'SUN',
    6: 'SUN',
    7: 'WIND',
    8: 'CLOUD',
    9: 'CLOUD',
    10: 'HEATWAVE',
    11: 'HEATWAVE',
    12: 'HEATWAVE',
  },
  HEATWAVE: {
    2: 'WIND',
    3: 'WIND',
    4: 'SUN',
    5: 'HEATWAVE',
    6: 'HEATWAVE',
    7: 'SUN',
    8: 'CLOUD',
    9: 'SUN',
    10: 'CLOUD',
    11: 'WIND',
    12: 'STORM',
  },
};

function assertValid2d6(roll2d6: number): void {
  if (!Number.isInteger(roll2d6) || roll2d6 < 2 || roll2d6 > 12) {
    throw new RangeError(`Roll 2d6 inválido: ${roll2d6}. Esperado inteiro entre 2 e 12.`);
  }
}

/**
 * Clima OSK na 1ª etapa ou após um Rest Day (Rules_2026.06.pdf p. 1).
 */
export function resolveInitialOskWeather(roll2d6: number): WeatherCondition {
  assertValid2d6(roll2d6);
  return INITIAL_WEATHER_MAP[roll2d6] ?? 'CLOUD';
}

/**
 * Clima OSK da próxima etapa baseado no clima atual (cadeia de Markov 2d6).
 */
export function resolveNextOskWeather(
  current: WeatherCondition,
  roll2d6: number,
): WeatherCondition {
  assertValid2d6(roll2d6);
  return NEXT_WEATHER_MATRIX[current][roll2d6] ?? 'CLOUD';
}

/**
 * Classificação oficial OSK da etapa pelo total de casas de subida (Ascent).
 * Flat (< 6), Hilly (6–11), Mountain (> 11).
 */
export function classifyStageByAscentCount(ascentSquares: number): StageClassification {
  if (ascentSquares < 6) {
    return 'FLAT';
  }
  if (ascentSquares <= 11) {
    return 'HILLY';
  }
  return 'MOUNTAIN';
}

/**
 * Distribui tokens de Météo nos tiles retos intermediários segundo o modo (OSK vs Oficial).
 */
export function dealMeteoTokens(
  mode: GameMode,
  weather: WeatherCondition,
  straightTileIndices: readonly number[],
  nextInt: NextIntFn,
): Readonly<Record<number, MeteoTokenType>> {
  if (straightTileIndices.length === 0) {
    return {};
  }

  let pool: MeteoTokenType[];
  let required: MeteoTokenType[] = [];

  if (mode === 'OFFICIAL_GRAND_TOUR') {
    // Regra oficial Météo: 4 especiais + 9 Fair Weather
    pool = [
      'CROSSWIND',
      'TAILWIND',
      'HEADWIND',
      'WET',
      'FAIR',
      'FAIR',
      'FAIR',
      'FAIR',
      'FAIR',
      'FAIR',
      'FAIR',
      'FAIR',
      'FAIR',
    ];
  } else {
    switch (weather) {
      case 'STORM':
        required = ['WET'];
        pool = ['CROSSWIND', 'TAILWIND', 'HEADWIND', 'FOG', 'FAIR', 'FAIR', 'FAIR', 'FAIR', 'FAIR'];
        break;
      case 'WIND':
        required = ['CROSSWIND', 'TAILWIND', 'HEADWIND'];
        pool = ['WET', 'FAIR', 'FAIR', 'FAIR', 'FAIR', 'FAIR', 'FAIR'];
        break;
      case 'CLOUD':
        pool = [
          'CROSSWIND',
          'TAILWIND',
          'HEADWIND',
          'WET',
          'FOG',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
        ];
        break;
      case 'SUN':
        pool = [
          'CROSSWIND',
          'TAILWIND',
          'HEADWIND',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
          'FAIR',
        ];
        break;
      case 'HEATWAVE':
        pool = ['CROSSWIND', 'FAIR', 'FAIR', 'FAIR', 'FAIR', 'FAIR', 'FAIR', 'FAIR', 'FAIR'];
        break;
    }
  }

  const remainingSlots = Math.max(0, straightTileIndices.length - required.length);
  const shuffledPool = shuffleCards(pool, nextInt).slice(0, remainingSlots);
  const chosen = shuffleCards([...required, ...shuffledPool], nextInt);

  const assignment: Record<number, MeteoTokenType> = {};
  straightTileIndices.forEach((tileIdx, i) => {
    const token = chosen[i];
    if (token && token !== 'FAIR') {
      assignment[tileIdx] = token;
    }
  });
  return assignment;
}
