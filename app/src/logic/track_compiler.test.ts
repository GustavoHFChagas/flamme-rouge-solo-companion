import { describe, expect, it } from 'vitest';
import { STAGE_PRESETS } from './stage_presets';
import { parseSetupString } from './tile_catalog';
import { buildCustomStageBlueprint, compileTrack } from './track_compiler';

describe('track_compiler & tile_catalog', () => {
  it('faz parse tanto de strings separadas por espaço quanto compactas com verso numérico', () => {
    expect(parseSetupString('1 2 5b x e n 3 v')).toEqual([
      '1',
      '2',
      '5b',
      'x',
      'e',
      'n',
      '3',
      'v',
    ]);
    expect(parseSetupString('125bxen3v')).toEqual(['1', '2', '5b', 'x', 'e', 'n', '3', 'v']);
  });

  it('compila TdF 2025 Etapa 1 com estatísticas exatas do PDF oficial', () => {
    const stage1 = STAGE_PRESETS.find((s) => s.id === 'tdf-2025-s01')!;
    const track = compileTrack(stage1);

    expect(track.stats).toEqual({
      totalRaceSquares: 69,
      flat: 49,
      ascent: 0,
      descent: 0,
      supply: 12,
      cobblestones: 8,
    });
    expect(track.classification).toBe('FLAT');
    expect(track.startLineIndex).toBe(4);
    expect(track.finishLineIndex).toBe(73);
  });

  it('compila TdF 2025 Etapa 14 (Pirineus) com 24 subidas e 8 descidas', () => {
    const stage14 = STAGE_PRESETS.find((s) => s.id === 'tdf-2025-s14')!;
    const track = compileTrack(stage14);

    expect(track.stats.totalRaceSquares).toBe(70);
    expect(track.stats.ascent).toBe(24);
    expect(track.stats.descent).toBe(8);
    expect(track.classification).toBe('MOUNTAIN');
  });

  it('compila Giro 2026 Etapa 2 como Hilly (11 subidas) e detecta todas as curvas 90° de Storm', () => {
    const giro2 = STAGE_PRESETS.find((s) => s.id === 'giro-2026-s02')!;
    const track = compileTrack(giro2);

    expect(track.stats.ascent).toBe(11);
    expect(track.classification).toBe('HILLY');

    const stormTrack = compileTrack(
      buildCustomStageBlueprint('Curvas Storm', 'a e g i j o p I J P u'),
    );
    const sharpSquares = stormTrack.squares.filter(
      (s) => s.isSharpTurn && (s.terrain === 'FLAT' || s.terrain === 'DESCENT'),
    );
    expect(sharpSquares).toHaveLength(18); // 9 tiles x 2 casas cada
  });

  it('lança erro claro ao encontrar um tile inválido', () => {
    const bad = buildCustomStageBlueprint('Inválida', '1 2 ? u');
    expect(() => compileTrack(bad)).toThrowError(/Tile desconhecido/);
  });
});
