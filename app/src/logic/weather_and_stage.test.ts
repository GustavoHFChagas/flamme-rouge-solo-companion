import { describe, expect, it } from 'vitest';
import type { WeatherCondition } from '../models/tour';
import {
  classifyStageByAscentCount,
  resolveInitialOskWeather,
  resolveNextOskWeather,
} from './weather_and_stage';

describe('weather_and_stage (Cânone OSK Rules_2026.06)', () => {
  it('resolve corretamente todos os 11 resultados 2d6 da tabela inicial de Météo', () => {
    expect(resolveInitialOskWeather(2)).toBe('STORM');
    expect(resolveInitialOskWeather(3)).toBe('STORM');
    expect(resolveInitialOskWeather(4)).toBe('WIND');
    expect(resolveInitialOskWeather(6)).toBe('WIND');
    expect(resolveInitialOskWeather(5)).toBe('CLOUD');
    expect(resolveInitialOskWeather(7)).toBe('CLOUD');
    expect(resolveInitialOskWeather(9)).toBe('CLOUD');
    expect(resolveInitialOskWeather(8)).toBe('SUN');
    expect(resolveInitialOskWeather(10)).toBe('SUN');
    expect(resolveInitialOskWeather(11)).toBe('HEATWAVE');
    expect(resolveInitialOskWeather(12)).toBe('HEATWAVE');
  });

  it('cobre todos os resultados 2..12 na matriz de transição para cada clima', () => {
    const weathers: readonly WeatherCondition[] = [
      'STORM',
      'WIND',
      'CLOUD',
      'SUN',
      'HEATWAVE',
    ];
    for (const current of weathers) {
      for (let roll = 2; roll <= 12; roll += 1) {
        const next = resolveNextOskWeather(current, roll);
        expect(weathers).toContain(next);
      }
    }

    // Amostras específicas da tabela OSK p. 1
    expect(resolveNextOskWeather('STORM', 12)).toBe('HEATWAVE');
    expect(resolveNextOskWeather('WIND', 10)).toBe('STORM');
    expect(resolveNextOskWeather('CLOUD', 9)).toBe('STORM');
    expect(resolveNextOskWeather('SUN', 7)).toBe('WIND');
    expect(resolveNextOskWeather('HEATWAVE', 12)).toBe('STORM');
  });

  it('rejeita valores fora do intervalo 2..12', () => {
    expect(() => resolveInitialOskWeather(1)).toThrow(RangeError);
    expect(() => resolveNextOskWeather('SUN', 13)).toThrow(RangeError);
  });

  it('classifica corretamente Flat (<6), Hilly (6-11) e Mountain (>11)', () => {
    expect(classifyStageByAscentCount(0)).toBe('FLAT');
    expect(classifyStageByAscentCount(5)).toBe('FLAT');
    expect(classifyStageByAscentCount(6)).toBe('HILLY');
    expect(classifyStageByAscentCount(11)).toBe('HILLY');
    expect(classifyStageByAscentCount(12)).toBe('MOUNTAIN');
    expect(classifyStageByAscentCount(24)).toBe('MOUNTAIN');
  });
});
