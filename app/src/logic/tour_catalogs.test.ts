import { describe, expect, it } from 'vitest';
import { TOUR_CATALOGS } from './tour_catalogs';
import { compileTrack } from './track_compiler';

describe('tour_catalogs (Integridade de todas as 69 etapas dos 4 Campeonatos)', () => {
  it('contém os 3 Grand Tours completos de 21 etapas + Grand Tour Oficial de 6 etapas', () => {
    const tdf = TOUR_CATALOGS.find((t) => t.id === 'tdf-2025')!;
    const giro = TOUR_CATALOGS.find((t) => t.id === 'giro-2026')!;
    const vuelta = TOUR_CATALOGS.find((t) => t.id === 'vuelta-2026')!;
    const classic = TOUR_CATALOGS.find((t) => t.id === 'official-classic')!;

    expect(tdf.stages).toHaveLength(21);
    expect(giro.stages).toHaveLength(21);
    expect(vuelta.stages).toHaveLength(21);
    expect(classic.stages).toHaveLength(6);
  });

  it('compila todas as 69 etapas sem nenhum tile inválido e com IDs únicos', () => {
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
    expect(seenIds.size).toBe(69);
  });
});
