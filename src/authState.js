// Single-file, atomic Baileys auth store.
// Replaces useMultiFileAuthState (thousands of tiny files -> KataBump "High file
// creation rate" kill -> half-written session -> "Bad MAC" / no replies).
import fs from 'fs';
import path from 'path';
import { initAuthCreds, BufferJSON, proto } from '@whiskeysockets/baileys';

export function useSingleFileAuthState(dir, debounceMs = 1500) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'auth.json');
  const tmp = `${file}.tmp`;
  const bak = `${file}.bak`;

  let data = null;
  for (const f of [file, bak]) {
    try {
      if (fs.existsSync(f)) {
        data = JSON.parse(fs.readFileSync(f, 'utf8'), BufferJSON.reviver);
        break;
      }
    } catch (e) {
      console.warn(`Auth file ${path.basename(f)} unreadable (${e.message}), trying backup...`);
    }
  }

  const creds = data?.creds || initAuthCreds();
  const keys = data?.keys || {};
  let timer = null;
  let dirty = false;

  const flush = async () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!dirty) return;
    dirty = false;
    try {
      fs.writeFileSync(tmp, JSON.stringify({ creds, keys }, BufferJSON.replacer));
      if (fs.existsSync(file)) fs.copyFileSync(file, bak);
      fs.renameSync(tmp, file);
    } catch (e) {
      dirty = true;
      console.error('Auth save failed:', e.message);
    }
  };

  const schedule = () => {
    dirty = true;
    if (!timer) timer = setTimeout(flush, debounceMs);
  };

  const state = {
    creds,
    keys: {
      get: (type, ids) => {
        const out = {};
        const bucket = keys[type] || {};
        for (const id of ids) {
          let v = bucket[id];
          if (v && type === 'app-state-sync-key') v = proto.Message.AppStateSyncKeyData.fromObject(v);
          if (v !== undefined) out[id] = v;
        }
        return out;
      },
      set: (incoming) => {
        for (const type of Object.keys(incoming)) {
          keys[type] = keys[type] || {};
          for (const id of Object.keys(incoming[type])) {
            const v = incoming[type][id];
            if (v === null || v === undefined) delete keys[type][id];
            else keys[type][id] = v;
          }
        }
        schedule();
      }
    }
  };

  return { state, saveCreds: async () => schedule(), flush };
}
