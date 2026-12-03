// Copia de seguridad en caliente de la base de datos, pensada para scripts/backup.sh:
//   docker compose exec -T -u node pondus node src/backup.js > copia.db
// Usa VACUUM INTO: la copia es una instantánea consistente (incluye lo que aún está en el WAL)
// y sale cifrada con la misma DB_ENCRYPTION_KEY. Antes de enviarla se comprueba que se abre
// con la clave y que pasa quick_check. La copia sale por stdout y no queda nada en /data.
import Database from 'better-sqlite3-multiple-ciphers';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'pondus.db');
const TMP = path.join(DATA_DIR, `.backup-${process.pid}.db`);
const KEY = (process.env.DB_ENCRYPTION_KEY || '').trim();
const quoteKey = (k) => `'${k.replace(/'/g, "''")}'`;

function fail(msg) {
  try { fs.rmSync(TMP, { force: true }); } catch { /* nada */ }
  console.error(`backup: ${msg}`);
  process.exit(1);
}

function open(file) {
  const db = new Database(file, { fileMustExist: true });
  if (KEY) {
    db.pragma("cipher = 'sqlcipher'");
    db.pragma(`key = ${quoteKey(KEY)}`);
  }
  db.pragma('busy_timeout = 10000');
  return db;
}

if (process.stdout.isTTY) fail('redirige la salida a un fichero (… > copia.db)');
if (!fs.existsSync(DB_FILE)) fail(`no existe ${DB_FILE}`);

try {
  const src = open(DB_FILE);
  src.prepare('VACUUM INTO ?').run(TMP);
  src.close();
  fs.chmodSync(TMP, 0o600);

  const copy = open(TMP);
  const check = copy.pragma('quick_check', { simple: true });
  copy.close();
  if (check !== 'ok') fail(`la copia no pasa quick_check: ${check}`);
} catch (e) {
  fail(e.message);
}

const out = fs.createReadStream(TMP);
out.on('error', (e) => fail(e.message));
process.stdout.on('error', (e) => fail(e.message));
out.pipe(process.stdout);
out.on('end', () => { fs.rmSync(TMP, { force: true }); });
