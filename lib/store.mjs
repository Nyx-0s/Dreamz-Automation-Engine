import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeedData } from '../data/seed.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? '/tmp' : path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, IS_VERCEL ? 'dreamz-db.json' : 'db.json');

let memoryDb = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeAtomic(data) {
  try {
    ensureDir();
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, DB_PATH);
  } catch (err) {
    console.warn('[store] Non-fatal persistence warning:', err.message);
  }
}

export function loadDb() {
  if (memoryDb) return memoryDb;
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    memoryDb = createSeedData();
    writeAtomic(memoryDb);
    return memoryDb;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    memoryDb = JSON.parse(raw);
    return memoryDb;
  } catch (err) {
    console.error('[store] Failed to parse db.json, recreating seed:', err.message);
    memoryDb = createSeedData();
    writeAtomic(memoryDb);
    return memoryDb;
  }
}

export function saveDb(nextDb) {
  memoryDb = nextDb;
  writeAtomic(memoryDb);
  return memoryDb;
}

export function updateDb(mutator) {
  const db = loadDb();
  const result = mutator(db);
  writeAtomic(db);
  return result;
}

export function resetDb() {
  memoryDb = createSeedData();
  writeAtomic(memoryDb);
  return memoryDb;
}

export function addLog(db, level, scope, message, meta = null) {
  if (!Array.isArray(db.logs)) db.logs = [];
  db.logs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    level,
    scope,
    message,
    meta
  });
  if (db.logs.length > 200) db.logs.length = 200;
}

export function makeId(prefix = 'item') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
