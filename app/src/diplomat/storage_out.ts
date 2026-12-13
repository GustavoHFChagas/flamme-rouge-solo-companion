import { openDB } from 'idb';
import type { TourChampionshipWire } from '../wire/championship_wire';
import type { StageRaceWire } from '../wire/race_wire';
import type { TourCampaignWire } from '../wire/tour_wire';

const DB_NAME = 'flamme-rouge-solo-db';
const DB_VERSION = 3;
const STORE_CAMPAIGNS = 'campaigns';
const STORE_RACES = 'races';
const STORE_CHAMPIONSHIPS = 'championships';

export interface StoragePort {
  saveCampaign(campaign: TourCampaignWire): Promise<void>;
  loadCampaign(id: string): Promise<unknown | undefined>;
  saveRace(race: StageRaceWire): Promise<void>;
  loadRace(id: string): Promise<unknown | undefined>;
  saveChampionship(championship: TourChampionshipWire): Promise<void>;
  loadChampionship(id: string): Promise<unknown | undefined>;
  deleteChampionship(id: string): Promise<void>;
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
      if (!db.objectStoreNames.contains(STORE_CHAMPIONSHIPS)) {
        db.createObjectStore(STORE_CHAMPIONSHIPS, { keyPath: 'id' });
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
    async saveChampionship(championship: TourChampionshipWire): Promise<void> {
      const db = await getDb();
      await db.put(STORE_CHAMPIONSHIPS, championship);
    },
    async loadChampionship(id: string): Promise<unknown | undefined> {
      const db = await getDb();
      return db.get(STORE_CHAMPIONSHIPS, id);
    },
    async deleteChampionship(id: string): Promise<void> {
      const db = await getDb();
      await db.delete(STORE_CHAMPIONSHIPS, id);
    },
  };
}
