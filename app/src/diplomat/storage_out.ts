import { openDB } from 'idb';
import type { StageRaceWire } from '../wire/race_wire';
import type { TourCampaignWire } from '../wire/tour_wire';

const DB_NAME = 'flamme-rouge-solo-db';
const DB_VERSION = 2;
const STORE_CAMPAIGNS = 'campaigns';
const STORE_RACES = 'races';

export interface StoragePort {
  saveCampaign(campaign: TourCampaignWire): Promise<void>;
  loadCampaign(id: string): Promise<unknown | undefined>;
  saveRace(race: StageRaceWire): Promise<void>;
  loadRace(id: string): Promise<unknown | undefined>;
}

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_CAMPAIGNS)) {
        db.createObjectStore(STORE_CAMPAIGNS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RACES)) {
        db.createObjectStore(STORE_RACES, { keyPath: 'id' });
      }
    },
  });
}

export function createIndexedDbStorage(): StoragePort {
  return {
    async saveCampaign(campaign: TourCampaignWire): Promise<void> {
      const db = await getDb();
      await db.put(STORE_CAMPAIGNS, campaign);
    },
    async loadCampaign(id: string): Promise<unknown | undefined> {
      const db = await getDb();
      return db.get(STORE_CAMPAIGNS, id);
    },
    async saveRace(race: StageRaceWire): Promise<void> {
      const db = await getDb();
      await db.put(STORE_RACES, race);
    },
    async loadRace(id: string): Promise<unknown | undefined> {
      const db = await getDb();
      return db.get(STORE_RACES, id);
    },
  };
}
