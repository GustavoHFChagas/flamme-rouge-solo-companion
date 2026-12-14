import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../diplomat/rng_out';
import type { StoragePort } from '../diplomat/storage_out';
import { createStageController } from './stage_controller';

function createMemoryStorage(): StoragePort {
  const campaigns = new Map<string, unknown>();
  const races = new Map<string, unknown>();
  const championships = new Map<string, unknown>();
  let activeChampId: string | null = null;
  return {
    async saveCampaign(c) {
      campaigns.set(c.id, c);
    },
    async loadCampaign(id) {
      return campaigns.get(id);
    },
    async saveRace(r) {
      races.set(r.id, r);
    },
    async loadRace(id) {
      return races.get(id);
    },
    async saveChampionship(ch) {
      championships.set(ch.id, ch);
    },
    async loadChampionship(id) {
      return championships.get(id);
    },
    async listChampionships() {
      return Array.from(championships.values());
    },
    async deleteChampionship(id) {
      championships.delete(id);
    },
    async saveActiveChampionshipId(id) {
      activeChampId = id;
    },
    async loadActiveChampionshipId() {
      return activeChampId;
    },
  };
}

describe('stage_controller (Restart + Export/Import JSON)', () => {
  it('reinicia a etapa preservando as cores customizadas das miniaturas', async () => {
    const controller = createStageController(createMemoryStorage(), createSeededRng(42));
    const initial = await controller.loadOrCreateRace();
    const withCustomColor = await controller.setRiderColor(initial, 'player-spr', '#ec4899', false);
    const racing = await controller.skipBreakaway(await controller.confirmGrid(withCustomColor));
    const afterMove = await controller.playMovementPhase(racing, [
      { riderId: 'player-spr', cardValue: 9 },
      { riderId: 'player-grm', cardValue: 5 },
      { riderId: 'player-rlr', cardValue: 6 },
    ]);
    expect(afterMove.turn).toBe(1);

    const restarted = await controller.restartCurrentStage(afterMove);
    expect(restarted.turn).toBe(0);
    expect(restarted.phase).toBe('GRID_SETUP');
    expect(restarted.riders.find((r) => r.id === 'player-spr')?.colorHex).toBe('#ec4899');
  });

  it('exporta e reimporta o status da corrida em JSON mantendo estado exato', async () => {
    const controller = createStageController(createMemoryStorage(), createSeededRng(99));
    const initial = await controller.loadOrCreateRace();
    const { filename, content } = controller.exportRaceJson(initial);

    expect(filename).toMatch(/^flamme-rouge-.*-t0\.json$/);
    const restored = await controller.importRaceJson(content);
    expect(restored.stageId).toBe(initial.stageId);
    expect(restored.riders).toEqual(initial.riders);

    await expect(controller.importRaceJson('{invalid')).rejects.toThrowError(/malformado/);
    await expect(controller.importRaceJson('{"schemaVersion":99}')).rejects.toThrowError(
      /save válido/,
    );
  });

  it('inicia Campeonato TdF 2025, exporta/reimporta JSON do campeonato e avança etapa', async () => {
    const controller = createStageController(createMemoryStorage(), createSeededRng(7));
    const champ = await controller.startChampionship({
      tourCatalogId: 'tdf-2025',
      config: {
        mode: 'OSK_SOLO',
        useMuscleBots: false,
        useSpecialists: true,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 0,
      },
    });

    expect(champ.currentStageIndex).toBe(0);
    expect(champ.activeRace?.stageId).toBe('tdf-2025-s01');

    const { filename, content } = controller.exportChampionshipJson(champ);
    expect(filename).toBe('flamme-rouge-campeonato-tdf-2025-e1.json');

    const imported = await controller.importSaveJson(content);
    expect(imported.kind).toBe('CHAMPIONSHIP');
    if (imported.kind === 'CHAMPIONSHIP') {
      expect(imported.championship.tourCatalogId).toBe('tdf-2025');
      expect(imported.championship.standings).toHaveLength(9);
    }
  });

  it('mantém múltiplos campeonatos salvos em paralelo e alterna entre eles sem perda de dados', async () => {
    const controller = createStageController(createMemoryStorage(), createSeededRng(11));
    const tdf = await controller.startChampionship({
      tourCatalogId: 'tdf-2026',
      config: {
        mode: 'OSK_SOLO',
        useMuscleBots: false,
        useSpecialists: true,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 0,
      },
    });
    const giro = await controller.startChampionship({
      tourCatalogId: 'giro-2026',
      config: {
        mode: 'OFFICIAL_GRAND_TOUR',
        useMuscleBots: true,
        useSpecialists: false,
        muscleTeamCount: 1,
        initialPlayerExhaustion: 3,
      },
    });

    const saved = await controller.listSavedChampionships();
    expect(saved).toHaveLength(2);

    const switched = await controller.switchChampionship(tdf.id);
    expect(switched?.tourCatalogId).toBe('tdf-2026');

    const active = await controller.loadActiveChampionship();
    expect(active?.id).toBe(tdf.id);

    await controller.deleteChampionship(giro.id);
    expect(await controller.listSavedChampionships()).toHaveLength(1);
  });
});
