import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../diplomat/rng_out';
import type { StoragePort } from '../diplomat/storage_out';
import { createStageController } from './stage_controller';

function createMemoryStorage(): StoragePort {
  const campaigns = new Map<string, unknown>();
  const races = new Map<string, unknown>();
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
});
