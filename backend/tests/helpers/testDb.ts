import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { createDatabase } from '../../src/db/database.js';

export interface TestDbContext {
  db: DatabaseSync;
  dbPath: string;
  cleanup: () => void;
}

export function createTestDb(): TestDbContext {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(dir, 'test.db');
  const db = createDatabase(dbPath);

  return {
    db,
    dbPath,
    cleanup: () => {
      try {
        db.close();
      } catch {
        // Ignore if already closed
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
}
