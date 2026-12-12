import { openDB } from 'idb';
import type { TourCampaignWire } from '../wire/tour_wire';

const DB_NAME = 'flamme-rouge-solo-db';
const DB_VERSION = 1;
const STORE_CAMPAIGNS = 'campaigns';

export interface StoragePort {
  saveCampaign(campaign: TourCampaignWire): Promise<void>;
  loadCampaign(id: string): Promise<unknown | undefined>;
}

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_CAMPAIGNS)) {
        db.createObjectStore(STORE_CAMPAIGNS, { keyPath: 'id' });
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
  };
}
