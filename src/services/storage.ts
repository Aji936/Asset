import { SEED_DATA } from '../data/seed';
import type { AppDatabase } from '../types';

const DB_KEY = 'assetflow_inventory_db_v1';
const SESSION_KEY = 'assetflow_session_user_id_v1';

export function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      localStorage.setItem(DB_KEY, JSON.stringify(SEED_DATA));
      return structuredClone(SEED_DATA);
    }
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : structuredClone(SEED_DATA.users),
      categories: Array.isArray(parsed.categories) ? parsed.categories : structuredClone(SEED_DATA.categories),
      departments: Array.isArray(parsed.departments) ? parsed.departments : structuredClone(SEED_DATA.departments),
      assets: Array.isArray(parsed.assets) ? parsed.assets : structuredClone(SEED_DATA.assets),
      logs: Array.isArray(parsed.logs) ? parsed.logs : structuredClone(SEED_DATA.logs),
      pmRecords: Array.isArray(parsed.pmRecords) ? parsed.pmRecords : structuredClone(SEED_DATA.pmRecords),
    };
  } catch {
    return structuredClone(SEED_DATA);
  }
}

export function saveDatabase(db: AppDatabase): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Gagal menyimpan database ke localStorage:', err);
  }
}

export function resetDatabase(): AppDatabase {
  const fresh = structuredClone(SEED_DATA);
  saveDatabase(fresh);
  return fresh;
}

export function loadSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}
