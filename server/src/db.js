import Database from 'better-sqlite3-multiple-ciphers';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
try { fs.chmodSync(DATA_DIR, 0o700); } catch { /* sin permisos para cambiarlo */ }

const DB_FILE = path.join(DATA_DIR, 'pondus.db');

// ---------- cifrado de la base de datos (SQLCipher, AES-256) ----------
const KEY = (process.env.DB_ENCRYPTION_KEY || '').trim();
const quoteKey = (k) => `'${k.replace(/'/g, "''")}'`;
function isPlainSqlite(file) {
  try {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(16);
    fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    return buf.toString('latin1') === 'SQLite format 3\u0000';
  } catch { return false; }
}
const exists = fs.existsSync(DB_FILE) && fs.statSync(DB_FILE).size > 0;

if (KEY) {
  if (KEY.length < 16) { console.error('DB_ENCRYPTION_KEY es demasiado corta (mínimo 16 caracteres).'); process.exit(1); }
  if (exists && isPlainSqlite(DB_FILE)) {
    // Migración única: la base de datos existente se cifra en el sitio
    const backup = path.join(DATA_DIR, 'pondus-sin-cifrar.bak');
    const plain = new Database(DB_FILE);
    plain.pragma('wal_checkpoint(TRUNCATE)');
    fs.copyFileSync(DB_FILE, backup);
    try { fs.chmodSync(backup, 0o600); } catch { /* nada */ }
    plain.pragma('journal_mode = DELETE');
    plain.pragma("cipher = 'sqlcipher'");
    plain.pragma(`rekey = ${quoteKey(KEY)}`);
    plain.close();
    console.log(`Base de datos cifrada. Copia SIN cifrar guardada en ${backup}: bórrala cuando compruebes que todo funciona.`);
  }
} else if (exists && !isPlainSqlite(DB_FILE)) {
  console.error('La base de datos está cifrada y falta DB_ENCRYPTION_KEY.');
  process.exit(1);
} else {
  console.warn('AVISO: base de datos SIN cifrar (define DB_ENCRYPTION_KEY para cifrarla).');
}

export const db = new Database(DB_FILE);
if (KEY) {
  db.pragma("cipher = 'sqlcipher'");
  db.pragma(`key = ${quoteKey(KEY)}`);
  try { db.prepare('SELECT count(*) FROM sqlite_master').get(); }
  catch { console.error('No se puede abrir la base de datos: DB_ENCRYPTION_KEY incorrecta.'); process.exit(1); }
}
export const DB_ENCRYPTED = !!KEY;
for (const f of [DB_FILE, DB_FILE + '-wal', DB_FILE + '-shm']) { try { fs.chmodSync(f, 0o600); } catch { /* aún no existe */ } }
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
db.pragma('secure_delete = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0,
  weekly_goal INTEGER NOT NULL DEFAULT 3,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS tokens (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS groups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color_idx INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  archived INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS workouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  duration_min INTEGER,
  UNIQUE(user_id, date)
);
CREATE TABLE IF NOT EXISTS workout_groups (
  workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  PRIMARY KEY (workout_id, group_id)
);
CREATE TABLE IF NOT EXISTS workout_sets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL DEFAULT 0,
  weight REAL NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'manual',
  workout_id INTEGER REFERENCES workouts(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_records_ex ON records(exercise_id, date);
CREATE INDEX IF NOT EXISTS idx_records_user ON records(user_id, date);
CREATE INDEX IF NOT EXISTS idx_workouts_user ON workouts(user_id, date);
CREATE INDEX IF NOT EXISTS idx_sets_workout ON workout_sets(workout_id);
`);

// migraciones suaves (columnas añadidas después)
const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userCols.includes('theme')) db.exec("ALTER TABLE users ADD COLUMN theme TEXT NOT NULL DEFAULT 'dark'");
if (!userCols.includes('accent')) db.exec("ALTER TABLE users ADD COLUMN accent TEXT NOT NULL DEFAULT 'lima'");
if (!userCols.includes('google_sub')) db.exec('ALTER TABLE users ADD COLUMN google_sub TEXT');
if (!userCols.includes('email')) db.exec('ALTER TABLE users ADD COLUMN email TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google ON users(google_sub) WHERE google_sub IS NOT NULL');
const exCols = db.prepare('PRAGMA table_info(exercises)').all().map((c) => c.name);
if (!userCols.includes('lang')) db.exec("ALTER TABLE users ADD COLUMN lang TEXT NOT NULL DEFAULT 'auto'");
if (!exCols.includes('equipment')) db.exec("ALTER TABLE exercises ADD COLUMN equipment TEXT NOT NULL DEFAULT ''");
// v2.0: técnica del catálogo vinculada al ejercicio (vacío = ninguna)
if (!exCols.includes('tecnica')) db.exec("ALTER TABLE exercises ADD COLUMN tecnica TEXT NOT NULL DEFAULT ''");

// v1.8: último nivel de cada logro del que ya se ha avisado
db.exec(`CREATE TABLE IF NOT EXISTS logros (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  familia TEXT NOT NULL,
  nivel INTEGER NOT NULL DEFAULT 0,
  fecha TEXT NOT NULL,
  PRIMARY KEY (user_id, familia)
)`);

db.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
// v1.2: los tokens se guardan hasheados (SHA-256). Los antiguos (en claro, 64 hex) se invalidan una vez.
if (!db.prepare("SELECT 1 FROM settings WHERE key = 'tokens_hashed'").get()) {
  db.exec('DELETE FROM tokens');
  db.prepare("INSERT INTO settings (key, value) VALUES ('tokens_hashed', '1')").run();
}

export function getSetting(key, def = null) {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return r ? r.value : def;
}
export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
}

export const EQUIPMENT = ['barra', 'mancuernas', 'polea', 'maquina', 'corporal', 'otro'];

export const THEMES = ['dark', 'light', 'auto'];
export const ACCENTS = ['lima', 'naranja', 'azul', 'rojo', 'violeta'];

export const DEFAULT_GROUPS = {
  es: ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Bíceps', 'Tríceps', 'Core', 'Cardio'],
  en: ['Chest', 'Back', 'Legs', 'Shoulders', 'Biceps', 'Triceps', 'Core', 'Cardio'],
};
export const LANGS = ['auto', 'es', 'en'];

/** Compara dos marcas: >0 si a es mejor que b. Más peso gana; a igualdad, más reps. */
export function compareMarks(a, b) {
  if (!b) return 1;
  if (!a) return -1;
  const dw = Number(a.weight) - Number(b.weight);
  if (Math.abs(dw) > 1e-9) return dw;
  return Number(a.reps) - Number(b.reps);
}

/** 1RM estimado (Epley). Con peso 0 (peso corporal) devuelve 0. */
export function e1rm(weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (w <= 0) return 0;
  if (r <= 1) return w;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}

export function bestRecord(records) {
  let best = null;
  for (const r of records) if (compareMarks(r, best) > 0) best = r;
  return best;
}

export function createDefaultGroups(userId, lang = 'es') {
  const ins = db.prepare('INSERT INTO groups (user_id, name, color_idx, sort) VALUES (?, ?, ?, ?)');
  (DEFAULT_GROUPS[lang] || DEFAULT_GROUPS.es).forEach((name, i) => ins.run(userId, name, i % 8, i));
}

export function cleanupTokens() {
  db.prepare("DELETE FROM tokens WHERE expires_at < datetime('now')").run();
}
