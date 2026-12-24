import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const TEMP_FILE = path.join(DATA_DIR, 'state.json.tmp');

let saveTimer = null;
let persistenceDisabledRuntime = false;

/**
 * Loads persisted state from local JSON file when ENABLE_JSON_PERSISTENCE=true.
 *
 * To swap in MongoDB Atlas (free tier M0):
 * 1. Install `mongodb` and add `MONGODB_URI` to .env.
 * 2. Replace `loadState()` with `collection.findOne({ _id: 'global' })`.
 * 3. Replace `writeSnapshot()` with `collection.updateOne({ _id: 'global' }, { $set: snapshot }, { upsert: true })`.
 */
export const loadState = async () => {
  if (!CONFIG.enableJsonPersistence || persistenceDisabledRuntime) {
    return null;
  }
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return null;
    }
    console.warn('[persistence] Could not load state.json, starting fresh:', err.message);
    return null;
  }
};

const writeSnapshot = async (snapshot) => {
  if (!CONFIG.enableJsonPersistence || persistenceDisabledRuntime) {
    return;
  }
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(TEMP_FILE, JSON.stringify(snapshot, null, 2), 'utf8');
    await fs.rename(TEMP_FILE, STATE_FILE);
  } catch (err) {
    console.warn('[persistence] Disabled JSON persistence after write error:', err.message);
    persistenceDisabledRuntime = true;
  }
};

export const scheduleSaveState = (getSnapshot, delayMs = 400) => {
  if (!CONFIG.enableJsonPersistence || persistenceDisabledRuntime) {
    return;
  }
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void writeSnapshot(getSnapshot());
  }, delayMs);
};
