import type { ActivityEvent, BirthdayPage } from '@/features/birthdays/model/types';
import { LOCAL_DB_KEY } from '@/shared/constants/app';
import { AppError } from '@/shared/lib/errors';

export interface LocalAccount {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface LocalDb {
  version: 1;
  accounts: LocalAccount[];
  pages: BirthdayPage[];
  activities: ActivityEvent[];
}

const EMPTY_DB: LocalDb = { version: 1, accounts: [], pages: [], activities: [] };

function emptyDb(): LocalDb {
  return { version: 1, accounts: [], pages: [], activities: [] };
}

export function readDb(): LocalDb {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    return {
      version: 1,
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      pages: Array.isArray(parsed.pages) ? parsed.pages : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
    };
  } catch {
    // Corrupted local demo state should not crash the app; treat it as empty.
    return { ...EMPTY_DB, accounts: [], pages: [], activities: [] };
  }
}

export function writeDb(db: LocalDb): void {
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch (error) {
    throw new AppError(
      'STORAGE',
      'Local demo storage is full or unavailable. Delete some media or reset the demo data.',
      { cause: error },
    );
  }
}

export function mutateDb<T>(mutator: (db: LocalDb) => T): T {
  const db = readDb();
  const result = mutator(db);
  writeDb(db);
  return result;
}

export function findOwnedPage(db: LocalDb, ownerId: string, pageId: string): BirthdayPage | undefined {
  return db.pages.find((page) => page.id === pageId && page.ownerId === ownerId);
}

export function requireOwnedPage(db: LocalDb, ownerId: string, pageId: string): BirthdayPage {
  const page = findOwnedPage(db, ownerId, pageId);
  if (!page) throw new AppError('NOT_FOUND', 'We couldn’t find that birthday page.');
  return page;
}
