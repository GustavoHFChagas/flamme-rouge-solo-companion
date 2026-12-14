import { openDB } from 'idb';
import type { TourChampionshipWire } from '../wire/championship_wire';
import type { StageRaceWire } from '../wire/race_wire';
import type { TourCampaignWire } from '../wire/tour_wire';

const DB_NAME = 'flamme-rouge-solo-db';
const DB_VERSION = 4;
const STORE_CAMPAIGNS = 'campaigns';
const STORE_RACES = 'races';
const STORE_CHAMPIONSHIPS = 'championships';
const STORE_META = 'meta';
const META_ACTIVE_CHAMP_KEY = 'activeChampionshipId';

export interface StoragePort {
  saveCampaign(campaign: TourCampaignWire): Promise<void>;
  loadCampaign(id: string): Promise<unknown | undefined>;
  saveRace(race: StageRaceWire): Promise<void>;
  loadRace(id: string): Promise<unknown | undefined>;
  saveChampionship(championship: TourChampionshipWire): Promise<void>;
  loadChampionship(id: string): Promise<unknown | undefined>;
  listChampionships(): Promise<readonly unknown[]>;
  deleteChampionship(id: string): Promise<void>;
  saveActiveChampionshipId(id: string | null): Promise<void>;
  loadActiveChampionshipId(): Promise<string | null>;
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
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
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
    async listChampionships(): Promise<readonly unknown[]> {
      const db = await getDb();
      return db.getAll(STORE_CHAMPIONSHIPS);
    },
    async deleteChampionship(id: string): Promise<void> {
      const db = await getDb();
      await db.delete(STORE_CHAMPIONSHIPS, id);
    },
    async saveActiveChampionshipId(id: string | null): Promise<void> {
      const db = await getDb();
      await db.put(STORE_META, { key: META_ACTIVE_CHAMP_KEY, value: id });
    },
    async loadActiveChampionshipId(): Promise<string | null> {
      const db = await getDb();
      const row = (await db.get(STORE_META, META_ACTIVE_CHAMP_KEY)) as
        | { key: string; value: string | null }
        | undefined;
      return row?.value ?? null;
    },
  };
}
