import { describe, expect, it } from 'vitest';
import { TOUR_CATALOGS } from './tour_catalogs';
import { compileTrack } from './track_compiler';

describe('tour_catalogs (Integridade de todas as 195 etapas dos 10 Campeonatos)', () => {
  it('contém os 9 Grand Tours completos de 21 etapas (incluindo TdF 2026 em 1º) + Grand Tour Oficial de 6 etapas', () => {
    expect(TOUR_CATALOGS[0]?.id).toBe('tdf-2026');

    const expected21 = [
      'tdf-2026',
      'giro-2026',
      'vuelta-2026',
      'tdf-2025',
      'tdf-2024',
      'tdf-2023',
      'tdf-2022',
      'tdf-2021',
      'tdf-2020',
    ];

    for (const id of expected21) {
      const cat = TOUR_CATALOGS.find((t) => t.id === id);
      expect(cat, `Campeonato ausente: ${id}`).toBeDefined();
      expect(cat!.stages).toHaveLength(21);
      expect(cat!.stages.map((s) => s.stageNumber)).toEqual(
        Array.from({ length: 21 }, (_, idx) => idx + 1),
      );
    }

    const classic = TOUR_CATALOGS.find((t) => t.id === 'official-classic')!;
    expect(classic.stages).toHaveLength(6);
    expect(TOUR_CATALOGS).toHaveLength(10);
  });

  it('compila todas as 195 etapas sem nenhum tile inválido e com IDs únicos', () => {
    const seenIds = new Set<string>();
    for (const catalog of TOUR_CATALOGS) {
      for (const stage of catalog.stages) {
        expect(seenIds.has(stage.id), `ID duplicado: ${stage.id}`).toBe(false);
        seenIds.add(stage.id);

        const compiled = compileTrack(stage);
        expect(compiled.stats.totalRaceSquares).toBeGreaterThan(20);
        expect(compiled.finishLineIndex).toBeGreaterThan(compiled.startLineIndex);
      }
    }
    expect(seenIds.size).toBe(195);
  });
});
