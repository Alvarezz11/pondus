import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { OAuth2Client } from 'google-auth-library';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, compareMarks, e1rm, bestRecord, createDefaultGroups, cleanupTokens, THEMES, ACCENTS, EQUIPMENT, LANGS, getSetting, setSetting } from './db.js';
import { calcularLogros, logrosNuevos, mejorMes } from './logros.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const WEB_DIR = process.env.WEB_DIR || path.resolve(__dirname, '../../web/dist');
const COOKIE = 'pondus_token';
const TOKEN_DAYS = 180;
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
// URL pública (p. ej. https://pondus.tudominio.com). Si está definida, la app asume que va detrás de Cloudflare.
const PUBLIC_URL = (process.env.PUBLIC_URL || '').trim().replace(/\/$/, '');
const PUBLIC_HOST = PUBLIC_URL ? new URL(PUBLIC_URL).host : null;
const BEHIND_PROXY = !!PUBLIC_URL || process.env.TRUST_PROXY === '1';
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;
const PW_MIN = 8, PW_MAX = 72; // bcrypt solo usa 72 bytes

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', BEHIND_PROXY ? 1 : false);

// ---------- cabeceras de seguridad ----------
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'", 'https://accounts.google.com/gsi/client'],
      'style-src': ["'self'", "'unsafe-inline'", 'https://accounts.google.com/gsi/style'],
      'img-src': ["'self'", 'data:', 'https://*.googleusercontent.com'],
      'font-src': ["'self'"],
      'connect-src': ["'self'", 'https://accounts.google.com/gsi/'],
      'frame-src': ['https://accounts.google.com/gsi/'],
      'manifest-src': ["'self'"],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'form-action': ["'self'"],
      'frame-ancestors': ["'none'"],
    },
  },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  crossOriginEmbedderPolicy: false,
  strictTransportSecurity: PUBLIC_URL.startsWith('https://') ? { maxAge: 31536000, includeSubDomains: false } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }, // Google Sign-In lo necesita
}));
app.use((_req, res, next) => { res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'); next(); });

// registro de peticiones a la API (sin datos personales: IP recortada, sin query ni cuerpo)
const maskIp = (ip) => String(ip || '?').replace(/^::ffff:/, '').replace(/(\d+\.\d+)\.\d+\.\d+$/, '$1.x.x').replace(/^([0-9a-f]+:[0-9a-f]+):.*$/i, '$1::');
app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next();
  const t0 = process.hrtime.bigint();
  const path0 = req.path;
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    const ip = (BEHIND_PROXY && req.get('CF-Connecting-IP')) || req.ip;
    console.log(`${new Date().toISOString()} ${req.method} ${path0} ${res.statusCode} ${ms.toFixed(0)}ms ${maskIp(ip)}`);
  });
  res.on('close', () => { if (!res.writableFinished) console.log(`${new Date().toISOString()} ${req.method} ${path0} CANCELADA por el cliente`); });
  next();
});

app.use(express.json({ limit: '512kb', strict: true }));
app.use(cookieParser());

// ---------- utilidades ----------
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);
const notFound = (msg = 'No encontrado') => new HttpError(404, msg);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function isDate(s) { return typeof s === 'string' && DATE_RE.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')); }
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function todayFrom(req) { const t = req.query.today; return isDate(t) ? t : localToday(); }
const toUTC = (s) => new Date(s + 'T00:00:00Z');
const fmt = (d) => d.toISOString().slice(0, 10);
function addDays(s, n) { const d = toUTC(s); d.setUTCDate(d.getUTCDate() + n); return fmt(d); }
/** Lunes de la semana de la fecha dada */
function weekStart(s) { const d = toUTC(s); const dow = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - dow); return fmt(d); }
function num(v, def = 0) { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : def; }
function int(v, def = 0) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : def; }
function str(v, max = 200) { return String(v ?? '').trim().slice(0, max); }
function normName(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); }

function publicUser(u) {
  return { id: u.id, username: u.username, display_name: u.display_name, is_admin: !!u.is_admin, weekly_goal: u.weekly_goal,
    theme: u.theme, accent: u.accent, lang: u.lang || 'auto', google: !!u.google_sub, email: u.email || null, created_at: u.created_at };
}

// ---------- limitación de peticiones (en memoria) ----------
const buckets = new Map();
function hit(key, limit, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.reset < now) { b = { n: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.n++;
  return b.n <= limit;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k); }, 60e3).unref();
// Detrás de Cloudflare la IP real del visitante llega en CF-Connecting-IP
const clientIp = (req) => (BEHIND_PROXY && req.get('CF-Connecting-IP')) || req.ip || req.socket.remoteAddress || '?';
function rateLimit(name, limit, windowMs) {
  return (req, _res, next) => {
    if (!hit(`${name}:${clientIp(req)}`, limit, windowMs)) return next(new HttpError(429, 'Demasiados intentos. Espera unos minutos.'));
    next();
  };
}
// bloqueo por usuario tras varios fallos de contraseña
const failures = new Map();
function isLocked(username) { const f = failures.get(username.toLowerCase()); return f && f.until > Date.now(); }
function registerFailure(username) {
  const k = username.toLowerCase();
  const f = failures.get(k) || { n: 0, until: 0 };
  f.n++;
  if (f.n >= 5) { f.until = Date.now() + 15 * 60e3; f.n = 0; }
  failures.set(k, f);
}

// ---------- sesiones ----------
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

function issueToken(req, res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + TOKEN_DAYS * 86400e3);
  db.prepare('INSERT INTO tokens (token, user_id, expires_at) VALUES (?, ?, ?)')
    .run(hashToken(token), userId, expires.toISOString().replace('T', ' ').slice(0, 19));
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: TOKEN_DAYS * 86400e3, path: '/' });
}

function auth(req, _res, next) {
  const token = req.cookies?.[COOKIE];
  if (!token || typeof token !== 'string' || token.length > 100) return next(new HttpError(401, 'No autenticado'));
  const row = db.prepare(`SELECT u.* FROM tokens t JOIN users u ON u.id = t.user_id
                          WHERE t.token = ? AND t.expires_at > datetime('now')`).get(hashToken(token));
  if (!row) return next(new HttpError(401, 'Sesión caducada'));
  req.user = row;
  req.tokenHash = hashToken(token);
  next();
}

// Anti-CSRF: toda petición que cambia datos debe llevar la cabecera propia de la app
// (un sitio externo no puede enviarla sin CORS) y, si hay Origin, debe ser el nuestro.
function csrf(req, _res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Pondus') !== '1') return next(new HttpError(403, 'Petición no permitida'));
  const origin = req.get('Origin');
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch { return next(new HttpError(403, 'Origen no permitido')); }
    if (host !== req.get('Host') && host !== PUBLIC_HOST) return next(new HttpError(403, 'Origen no permitido'));
  }
  next();
}

function validPassword(pw) {
  const p = String(pw ?? '');
  if (p.length < PW_MIN) throw bad(`La contraseña debe tener al menos ${PW_MIN} caracteres`);
  if (Buffer.byteLength(p) > PW_MAX) throw bad('La contraseña es demasiado larga');
  return p;
}
const reqLang = (req) => (/^en/i.test(req.get('X-Lang') || '') ? 'en' : 'es');
const signupOpen = () => getSetting('allow_signup', '1') === '1';
const DUMMY_HASH = bcrypt.hashSync('pondus-dummy-password', 12);
function adminOnly(req, _res, next) {
  if (!req.user?.is_admin) return next(new HttpError(403, 'Solo para administradores'));
  next();
}

function ownGroup(userId, id) {
  if (id === null || id === undefined || id === '') return null;
  const g = db.prepare('SELECT * FROM groups WHERE id = ? AND user_id = ?').get(int(id), userId);
  if (!g) throw bad('Grupo no válido');
  return g;
}
function ownExercise(userId, id) {
  const e = db.prepare('SELECT * FROM exercises WHERE id = ? AND user_id = ?').get(int(id), userId);
  if (!e) throw notFound('Ejercicio no encontrado');
  return e;
}

/** Marca cada récord con isPR = si al registrarse superaba a todos los anteriores. */
/** isPR = supera una marca anterior. La primera marca de un ejercicio es el punto de partida, no un récord. */
function annotatePRs(records) {
  const sorted = [...records].sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1));
  const bestByEx = new Map();
  for (const r of sorted) {
    const prev = bestByEx.get(r.exercise_id);
    const mejor = compareMarks(r, prev) > 0;
    r.isPR = !!prev && mejor;
    if (mejor) bestByEx.set(r.exercise_id, r);
  }
  return sorted;
}

// ---------- auth ----------
const api = express.Router();

// ---------- Google ----------
async function verifyGoogle(credential) {
  if (!googleClient) throw new HttpError(404, 'El inicio de sesión con Google no está configurado');
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: String(credential || '').slice(0, 4096), audience: GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch { throw new HttpError(401, 'No se pudo verificar la cuenta de Google'); }
  if (!payload?.sub || !payload.email_verified) throw new HttpError(401, 'Cuenta de Google no verificada');
  return payload;
}
function googleUser(payload, lang = 'es') {
  let u = db.prepare('SELECT * FROM users WHERE google_sub = ?').get(payload.sub);
  if (u) return u;
  const n = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (n > 0 && !signupOpen()) throw new HttpError(403, 'El registro está cerrado.');
  const base = (payload.email.split('@')[0] || 'usuario').replace(/[^\w.\-]/g, '').slice(0, 24) || 'usuario';
  let username = base.length >= 3 ? base : `${base}usr`, i = 1;
  while (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) username = `${base}${++i}`;
  return createUser({ username, display: str(payload.given_name || payload.name, 60) || username, google_sub: payload.sub, email: payload.email, lang });
}
// Google devuelve al usuario con un POST de formulario (modo redirección, el que funciona en la app instalada).
// Protección CSRF propia de Google: el token g_csrf_token debe coincidir en cookie y formulario.
api.post('/auth/google/redirect', rateLimit('google', 30, 15 * 60e3), express.urlencoded({ extended: false, limit: '16kb' }), async (req, res) => {
  const fail = (code) => res.redirect(303, `/?gerror=${code}#/`);
  try {
    const c = req.cookies?.g_csrf_token, b = req.body?.g_csrf_token;
    if (!c || !b || c !== b) return fail('csrf');
    const payload = await verifyGoogle(req.body.credential);
    const u = googleUser(payload, /^en/i.test(req.get('Accept-Language') || '') ? 'en' : 'es');
    cleanupTokens();
    issueToken(req, res, u.id);
    res.redirect(303, '/#/');
  } catch (e) {
    return fail(e.status === 403 ? 'closed' : 'auth');
  }
});

api.use(csrf);
api.use(rateLimit('api', 600, 60e3));

api.get('/auth/status', (_req, res) => {
  const n = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  res.json({ needsSetup: n === 0, allowSignup: n === 0 || signupOpen(), googleClientId: GOOGLE_CLIENT_ID || null });
});

function createUser({ username, display, password, google_sub = null, email = null, lang = 'es' }) {
  const first = db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0;
  const hash = bcrypt.hashSync(password ?? crypto.randomBytes(32).toString('hex'), 12);
  const info = db.prepare(`INSERT INTO users (username, display_name, password_hash, is_admin, weekly_goal, google_sub, email)
                           VALUES (?, ?, ?, ?, 0, ?, ?)`).run(username, display, hash, first ? 1 : 0, google_sub, email);
  createDefaultGroups(info.lastInsertRowid, lang);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
}

api.post('/auth/register', rateLimit('register', 10, 60 * 60e3), (req, res) => {
  const n = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (n > 0 && !signupOpen()) throw new HttpError(403, 'El registro está cerrado.');
  const username = str(req.body.username, 40);
  const display = str(req.body.display_name, 60) || username;
  if (!/^[\w.\-]{3,30}$/.test(username)) throw bad('Usuario no válido: 3–30 caracteres (letras, números, . _ -)');
  const password = validPassword(req.body.password);
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) throw bad('Ese usuario ya existe');
  const u = createUser({ username, display, password, lang: reqLang(req) });
  issueToken(req, res, u.id);
  res.json({ user: publicUser(u) });
});

api.post('/auth/login', rateLimit('login', 20, 15 * 60e3), async (req, res) => {
  const username = str(req.body.username, 40);
  const password = String(req.body.password ?? '').slice(0, 200);
  if (isLocked(username)) throw new HttpError(429, 'Cuenta bloqueada temporalmente por demasiados intentos. Prueba en 15 minutos.');
  const u = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  const ok = bcrypt.compareSync(password, u ? u.password_hash : DUMMY_HASH) && !!u;
  if (!ok) {
    registerFailure(username);
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 300));
    throw new HttpError(401, 'Usuario o contraseña incorrectos');
  }
  failures.delete(username.toLowerCase());
  cleanupTokens();
  issueToken(req, res, u.id);
  res.json({ user: publicUser(u) });
});

api.post('/auth/logout', (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (typeof token === 'string') db.prepare('DELETE FROM tokens WHERE token = ?').run(hashToken(token));
  res.clearCookie(COOKIE, { path: '/', httpOnly: true, sameSite: 'lax' });
  res.json({ ok: true });
});

// A partir de aquí, todo requiere sesión
api.use(auth);

api.get('/me', (req, res) => res.json({ user: publicUser(req.user) }));

api.patch('/me', (req, res) => {
  const u = req.user;
  const display = req.body.display_name !== undefined ? str(req.body.display_name, 60) || u.display_name : u.display_name;
  const goal = req.body.weekly_goal !== undefined ? Math.min(7, Math.max(0, int(req.body.weekly_goal, u.weekly_goal))) : u.weekly_goal;
  const theme = THEMES.includes(req.body.theme) ? req.body.theme : u.theme;
  const accent = ACCENTS.includes(req.body.accent) ? req.body.accent : u.accent;
  const lang = LANGS.includes(req.body.lang) ? req.body.lang : (u.lang || 'auto');
  db.prepare('UPDATE users SET display_name = ?, weekly_goal = ?, theme = ?, accent = ?, lang = ? WHERE id = ?').run(display, goal, theme, accent, lang, u.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(u.id)) });
});

api.post('/me/password', rateLimit('pw', 10, 15 * 60e3), (req, res) => {
  const { current, next } = req.body;
  if (!bcrypt.compareSync(String(current ?? '').slice(0, 200), req.user.password_hash)) throw bad('La contraseña actual no es correcta');
  const pw = validPassword(next);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(pw, 12), req.user.id);
  // cierra el resto de sesiones abiertas
  db.prepare('DELETE FROM tokens WHERE user_id = ? AND token != ?').run(req.user.id, req.tokenHash);
  res.json({ ok: true });
});

api.post('/me/google', rateLimit('google', 30, 15 * 60e3), async (req, res) => {
  const payload = await verifyGoogle(req.body.credential);
  const other = db.prepare('SELECT id FROM users WHERE google_sub = ?').get(payload.sub);
  if (other && other.id !== req.user.id) throw bad('Esa cuenta de Google ya está vinculada a otro usuario');
  db.prepare('UPDATE users SET google_sub = ?, email = ? WHERE id = ?').run(payload.sub, payload.email, req.user.id);
  res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
});

api.delete('/me', (req, res) => {
  if (req.user.is_admin) throw bad('El administrador no puede borrar su cuenta desde aquí');
  if (!bcrypt.compareSync(String(req.body?.password ?? '').slice(0, 200), req.user.password_hash) && !req.user.google_sub) throw bad('Contraseña incorrecta');
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

// ---------- usuarios (admin) ----------
api.get('/users', adminOnly, (_req, res) => {
  const rows = db.prepare('SELECT * FROM users ORDER BY id').all();
  res.json({ users: rows.map(publicUser) });
});

api.get('/admin/settings', adminOnly, (_req, res) => res.json({ allowSignup: signupOpen() }));
api.patch('/admin/settings', adminOnly, (req, res) => {
  if (req.body.allowSignup !== undefined) setSetting('allow_signup', req.body.allowSignup ? '1' : '0');
  res.json({ allowSignup: signupOpen() });
});

api.post('/users/:id/password', adminOnly, (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(int(req.params.id));
  if (!u) throw notFound('Usuario no encontrado');
  const pw = validPassword(req.body.password);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(pw, 12), u.id);
  db.prepare('DELETE FROM tokens WHERE user_id = ?').run(u.id);
  res.json({ ok: true });
});

api.delete('/users/:id', adminOnly, (req, res) => {
  const id = int(req.params.id);
  if (id === req.user.id) throw bad('No puedes borrar tu propia cuenta');
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ---------- grupos ----------
api.get('/groups', (req, res) => {
  res.json({ groups: db.prepare('SELECT * FROM groups WHERE user_id = ? ORDER BY sort, id').all(req.user.id) });
});

api.post('/groups', (req, res) => {
  const name = str(req.body.name, 40);
  if (!name) throw bad('Pon un nombre');
  const max = db.prepare('SELECT COALESCE(MAX(sort), -1) AS m, COUNT(*) AS n FROM groups WHERE user_id = ?').get(req.user.id);
  const color = req.body.color_idx !== undefined ? int(req.body.color_idx) % 8 : max.n % 8;
  const info = db.prepare('INSERT INTO groups (user_id, name, color_idx, sort) VALUES (?, ?, ?, ?)')
    .run(req.user.id, name, color, max.m + 1);
  res.json({ group: db.prepare('SELECT * FROM groups WHERE id = ?').get(info.lastInsertRowid) });
});

api.patch('/groups/:id', (req, res) => {
  const g = ownGroup(req.user.id, req.params.id);
  const name = req.body.name !== undefined ? str(req.body.name, 40) || g.name : g.name;
  const color = req.body.color_idx !== undefined ? int(req.body.color_idx) % 8 : g.color_idx;
  const sort = req.body.sort !== undefined ? int(req.body.sort) : g.sort;
  db.prepare('UPDATE groups SET name = ?, color_idx = ?, sort = ? WHERE id = ?').run(name, color, sort, g.id);
  res.json({ group: db.prepare('SELECT * FROM groups WHERE id = ?').get(g.id) });
});

api.post('/groups/reorder', (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(int) : [];
  const upd = db.prepare('UPDATE groups SET sort = ? WHERE id = ? AND user_id = ?');
  db.transaction(() => ids.forEach((id, i) => upd.run(i, id, req.user.id)))();
  res.json({ ok: true });
});

api.delete('/groups/:id', (req, res) => {
  const g = ownGroup(req.user.id, req.params.id);
  db.prepare('DELETE FROM groups WHERE id = ?').run(g.id);
  res.json({ ok: true });
});

// ---------- ejercicios ----------
function exerciseSummaries(userId) {
  const exs = db.prepare('SELECT * FROM exercises WHERE user_id = ? ORDER BY sort, name COLLATE NOCASE').all(userId);
  const recs = db.prepare('SELECT * FROM records WHERE user_id = ? ORDER BY date, id').all(userId);
  const byEx = new Map();
  for (const r of recs) {
    if (!byEx.has(r.exercise_id)) byEx.set(r.exercise_id, []);
    byEx.get(r.exercise_id).push(r);
  }
  return exs.map((e) => {
    const list = byEx.get(e.id) || [];
    const pr = bestRecord(list);
    // progresión: evolución del mejor valor acumulado
    let best = null;
    const spark = [];
    for (const r of list) {
      if (compareMarks(r, best) > 0) best = r;
      spark.push(best.weight > 0 ? e1rm(best.weight, best.reps) : best.reps);
    }
    return {
      ...e,
      archived: !!e.archived,
      pr: pr ? { id: pr.id, weight: pr.weight, reps: pr.reps, date: pr.date, e1rm: e1rm(pr.weight, pr.reps) } : null,
      last_date: list.length ? list[list.length - 1].date : null,
      count: list.length,
      spark: spark.slice(-10),
    };
  });
}

api.get('/exercises', (req, res) => res.json({ exercises: exerciseSummaries(req.user.id) }));

function insertRecord(userId, exerciseId, { date, weight, reps, note = '', source = 'manual', workout_id = null }) {
  const info = db.prepare(`INSERT INTO records (user_id, exercise_id, date, weight, reps, note, source, workout_id)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(userId, exerciseId, date, weight, reps, note, source, workout_id);
  return db.prepare('SELECT * FROM records WHERE id = ?').get(info.lastInsertRowid);
}

function validMark(body) {
  const weight = Math.max(0, Math.round(num(body.weight) * 100) / 100);
  const reps = Math.max(0, int(body.reps));
  if (weight === 0 && reps === 0) throw bad('Indica peso o repeticiones');
  if (weight > 2000 || reps > 10000) throw bad('Valores fuera de rango');
  return { weight, reps };
}

api.post('/exercises', (req, res) => {
  const name = str(req.body.name, 80);
  if (!name) throw bad('Pon un nombre');
  const g = ownGroup(req.user.id, req.body.group_id);
  const equipment = EQUIPMENT.includes(req.body.equipment) ? req.body.equipment : '';
  const info = db.prepare('INSERT INTO exercises (user_id, group_id, name, notes, equipment) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, g?.id ?? null, name, str(req.body.notes, 500), equipment);
  if (req.body.weight !== undefined || req.body.reps !== undefined) {
    const w = num(req.body.weight), r = int(req.body.reps);
    if (w > 0 || r > 0) {
      const m = validMark(req.body);
      insertRecord(req.user.id, info.lastInsertRowid, { ...m, date: isDate(req.body.date) ? req.body.date : localToday() });
    }
  }
  res.json({ exercise: exerciseSummaries(req.user.id).find((e) => e.id === info.lastInsertRowid) });
});

api.get('/exercises/:id', (req, res) => {
  const e = ownExercise(req.user.id, req.params.id);
  const records = annotatePRs(db.prepare('SELECT * FROM records WHERE exercise_id = ? ORDER BY date, id').all(e.id))
    .map((r) => ({ ...r, e1rm: e1rm(r.weight, r.reps) }));
  const summary = exerciseSummaries(req.user.id).find((x) => x.id === e.id);
  res.json({ exercise: summary, records, first: records[0] || null });
});

api.patch('/exercises/:id', (req, res) => {
  const e = ownExercise(req.user.id, req.params.id);
  const name = req.body.name !== undefined ? str(req.body.name, 80) || e.name : e.name;
  const group = req.body.group_id !== undefined ? ownGroup(req.user.id, req.body.group_id)?.id ?? null : e.group_id;
  const notes = req.body.notes !== undefined ? str(req.body.notes, 500) : e.notes;
  const archived = req.body.archived !== undefined ? (req.body.archived ? 1 : 0) : e.archived;
  const equipment = req.body.equipment !== undefined ? (EQUIPMENT.includes(req.body.equipment) ? req.body.equipment : '') : e.equipment;
  const tecnica = req.body.tecnica !== undefined ? str(req.body.tecnica, 60) : e.tecnica;
  if (!/^[a-z0-9-]*$/.test(tecnica)) throw bad('Técnica no válida');
  db.prepare('UPDATE exercises SET name = ?, group_id = ?, notes = ?, archived = ?, equipment = ?, tecnica = ? WHERE id = ?').run(name, group, notes, archived, equipment, tecnica, e.id);
  res.json({ exercise: exerciseSummaries(req.user.id).find((x) => x.id === e.id) });
});

api.delete('/exercises/:id', (req, res) => {
  const e = ownExercise(req.user.id, req.params.id);
  db.prepare('DELETE FROM exercises WHERE id = ?').run(e.id);
  res.json({ ok: true });
});

// ---------- récords ----------
api.get('/records/recent', (req, res) => {
  const limit = Math.min(100, Math.max(1, int(req.query.limit, 10)));
  const all = annotatePRs(db.prepare(`SELECT r.*, e.name AS exercise_name, e.group_id
                                      FROM records r JOIN exercises e ON e.id = r.exercise_id
                                      WHERE r.user_id = ?`).all(req.user.id));
  const out = all.reverse().slice(0, limit).map((r) => ({ ...r, e1rm: e1rm(r.weight, r.reps) }));
  res.json({ records: out });
});

api.post('/records', (req, res) => {
  const e = ownExercise(req.user.id, req.body.exercise_id);
  const m = validMark(req.body);
  const date = isDate(req.body.date) ? req.body.date : localToday();
  const prev = bestRecord(db.prepare('SELECT * FROM records WHERE exercise_id = ?').all(e.id));
  const rec = insertRecord(req.user.id, e.id, { ...m, date, note: str(req.body.note, 300) });
  res.json({ record: rec, isPR: !!prev && compareMarks(rec, prev) > 0 });
});

api.patch('/records/:id', (req, res) => {
  const r = db.prepare('SELECT * FROM records WHERE id = ? AND user_id = ?').get(int(req.params.id), req.user.id);
  if (!r) throw notFound('Marca no encontrada');
  const m = validMark({ weight: req.body.weight ?? r.weight, reps: req.body.reps ?? r.reps });
  const date = isDate(req.body.date) ? req.body.date : r.date;
  const note = req.body.note !== undefined ? str(req.body.note, 300) : r.note;
  db.prepare('UPDATE records SET weight = ?, reps = ?, date = ?, note = ? WHERE id = ?').run(m.weight, m.reps, date, note, r.id);
  res.json({ record: db.prepare('SELECT * FROM records WHERE id = ?').get(r.id) });
});

api.delete('/records/:id', (req, res) => {
  db.prepare('DELETE FROM records WHERE id = ? AND user_id = ?').run(int(req.params.id), req.user.id);
  res.json({ ok: true });
});

// ---------- entrenos (días) ----------
function workoutFull(w) {
  if (!w) return null;
  const groups = db.prepare('SELECT group_id FROM workout_groups WHERE workout_id = ?').all(w.id).map((r) => r.group_id);
  const sets = db.prepare(`SELECT s.*, e.name AS exercise_name, e.group_id FROM workout_sets s
                           JOIN exercises e ON e.id = s.exercise_id WHERE s.workout_id = ? ORDER BY s.exercise_id, s.idx, s.id`).all(w.id);
  return { ...w, group_ids: groups, sets };
}

api.get('/workouts', (req, res) => {
  const from = isDate(req.query.from) ? req.query.from : '0000-01-01';
  const to = isDate(req.query.to) ? req.query.to : '9999-12-31';
  const rows = db.prepare(`SELECT w.*, (SELECT COUNT(*) FROM workout_sets s WHERE s.workout_id = w.id) AS set_count
                           FROM workouts w WHERE w.user_id = ? AND w.date BETWEEN ? AND ? ORDER BY w.date`).all(req.user.id, from, to);
  const gq = db.prepare('SELECT group_id FROM workout_groups WHERE workout_id = ?');
  res.json({ workouts: rows.map((w) => ({ ...w, group_ids: gq.all(w.id).map((r) => r.group_id) })) });
});

// Último entreno con series (anterior a `before`) que comparta algún grupo: para "repetir última sesión"
api.get('/workouts/last', (req, res) => {
  const groups = [...new Set(String(req.query.groups ?? '').split(',').map((g) => int(g, NaN)).filter(Number.isFinite))].slice(0, 50);
  if (!groups.length) return res.json({ workout: null });
  const before = isDate(req.query.before) ? req.query.before : '9999-12-31';
  const w = db.prepare(`SELECT w.* FROM workouts w WHERE w.user_id = ? AND w.date < ?
      AND EXISTS (SELECT 1 FROM workout_sets s WHERE s.workout_id = w.id)
      AND EXISTS (SELECT 1 FROM workout_groups g WHERE g.workout_id = w.id AND g.group_id IN (${groups.map(() => '?').join(',')}))
      ORDER BY w.date DESC LIMIT 1`).get(req.user.id, before, ...groups);
  res.json({ workout: workoutFull(w) });
});

api.get('/workouts/:date', (req, res) => {
  if (!isDate(req.params.date)) throw bad('Fecha no válida');
  const w = db.prepare('SELECT * FROM workouts WHERE user_id = ? AND date = ?').get(req.user.id, req.params.date);
  res.json({ workout: workoutFull(w) });
});

api.put('/workouts/:date', (req, res) => {
  const date = req.params.date;
  if (!isDate(date)) throw bad('Fecha no válida');
  const uid = req.user.id;
  const notes = str(req.body.notes, 1000);
  const duration = req.body.duration_min === null || req.body.duration_min === '' || req.body.duration_min === undefined
    ? null : Math.max(0, Math.min(600, int(req.body.duration_min)));
  const groupIds = Array.isArray(req.body.group_ids) ? [...new Set(req.body.group_ids.map(int))] : null;
  const sets = Array.isArray(req.body.sets) ? req.body.sets : null;

  const newPRs = [];
  const result = db.transaction(() => {
    let w = db.prepare('SELECT * FROM workouts WHERE user_id = ? AND date = ?').get(uid, date);
    if (!w) {
      const info = db.prepare('INSERT INTO workouts (user_id, date, notes, duration_min) VALUES (?, ?, ?, ?)').run(uid, date, notes, duration);
      w = db.prepare('SELECT * FROM workouts WHERE id = ?').get(info.lastInsertRowid);
    } else {
      db.prepare('UPDATE workouts SET notes = ?, duration_min = ? WHERE id = ?').run(
        req.body.notes !== undefined ? notes : w.notes,
        req.body.duration_min !== undefined ? duration : w.duration_min, w.id);
    }

    const autoGroups = new Set(groupIds ?? db.prepare('SELECT group_id FROM workout_groups WHERE workout_id = ?').all(w.id).map((r) => r.group_id));

    if (sets) {
      db.prepare('DELETE FROM workout_sets WHERE workout_id = ?').run(w.id);
      db.prepare("DELETE FROM records WHERE workout_id = ? AND source = 'session'").run(w.id);
      const ins = db.prepare('INSERT INTO workout_sets (workout_id, exercise_id, idx, weight, reps) VALUES (?, ?, ?, ?, ?)');
      const bestByEx = new Map();
      const counter = new Map();
      for (const s of sets) {
        const ex = ownExercise(uid, s.exercise_id);
        const weight = Math.max(0, Math.round(num(s.weight) * 100) / 100);
        const reps = Math.max(0, int(s.reps));
        if (weight === 0 && reps === 0) continue;
        const idx = counter.get(ex.id) ?? 0;
        counter.set(ex.id, idx + 1);
        ins.run(w.id, ex.id, idx, weight, reps);
        if (ex.group_id) autoGroups.add(ex.group_id);
        if (compareMarks({ weight, reps }, bestByEx.get(ex.id)) > 0) bestByEx.set(ex.id, { weight, reps, ex });
      }
      for (const [exId, best] of bestByEx) {
        const prev = bestRecord(db.prepare('SELECT * FROM records WHERE exercise_id = ?').all(exId));
        if (compareMarks(best, prev) > 0) {
          insertRecord(uid, exId, { date, weight: best.weight, reps: best.reps, source: 'session', workout_id: w.id });
          if (prev) newPRs.push({ exercise_id: exId, exercise_name: best.ex.name, weight: best.weight, reps: best.reps,
            prev: { weight: prev.weight, reps: prev.reps } });
        }
      }
    }

    db.prepare('DELETE FROM workout_groups WHERE workout_id = ?').run(w.id);
    const gi = db.prepare('INSERT OR IGNORE INTO workout_groups (workout_id, group_id) VALUES (?, ?)');
    for (const gid of autoGroups) if (db.prepare('SELECT 1 FROM groups WHERE id = ? AND user_id = ?').get(gid, uid)) gi.run(w.id, gid);
    return workoutFull(db.prepare('SELECT * FROM workouts WHERE id = ?').get(w.id));
  })();
  res.json({ workout: result, newPRs });
});

api.delete('/workouts/:date', (req, res) => {
  if (!isDate(req.params.date)) throw bad('Fecha no válida');
  const w = db.prepare('SELECT * FROM workouts WHERE user_id = ? AND date = ?').get(req.user.id, req.params.date);
  if (w) {
    db.transaction(() => {
      db.prepare("DELETE FROM records WHERE workout_id = ? AND source = 'session'").run(w.id);
      db.prepare('DELETE FROM workouts WHERE id = ?').run(w.id);
    })();
  }
  res.json({ ok: true });
});

// ---------- estadísticas ----------
function weekCounts(dates) {
  const m = new Map();
  for (const d of dates) { const ws = weekStart(d); m.set(ws, (m.get(ws) || 0) + 1); }
  return m;
}
/** Racha: semanas seguidas entrenando. Basta con ir 1 día; el objetivo semanal va aparte. */
function streaks(dates, today) {
  const goal = 1;
  if (!dates.length) return { current: 0, best: 0 };
  const counts = weekCounts(dates);
  const thisWeek = weekStart(today);
  // mejor racha
  let best = 0, run = 0;
  let ws = weekStart(dates[0]);
  while (ws <= thisWeek) {
    if ((counts.get(ws) || 0) >= goal) { run++; best = Math.max(best, run); } else if (ws !== thisWeek) run = 0;
    ws = addDays(ws, 7);
  }
  // racha actual: la semana en curso no rompe la racha si aún no se ha cumplido
  let current = (counts.get(thisWeek) || 0) >= goal ? 1 : 0;
  ws = addDays(thisWeek, -7);
  while ((counts.get(ws) || 0) >= goal) { current++; ws = addDays(ws, -7); }
  return { current, best: Math.max(best, current) };
}

function logrosDe(uid, dates, recs, s) {
  return calcularLogros({ racha: s.best, entrenos: dates.length, records: recs.filter((r) => r.isPR).length,
    fuerza: Math.max(0, ...recs.map((r) => r.weight)), mes: mejorMes(dates) });
}
function datosLogros(uid, today) {
  const dates = db.prepare('SELECT date FROM workouts WHERE user_id = ? AND date <= ? ORDER BY date').all(uid, today).map((r) => r.date);
  const recs = annotatePRs(db.prepare('SELECT * FROM records WHERE user_id = ?').all(uid));
  return logrosDe(uid, dates, recs, streaks(dates, today));
}
/** Frase corta con un dato del usuario para Inicio. Cambia cada día; el texto lo traduce el cliente. */
function pista(user, today, dates, recs, s) {
  const uid = user.id, out = [];
  const ws = weekStart(today);
  const left = user.weekly_goal - dates.filter((d) => d >= ws).length;
  if (left === 1) out.push({ id: 'semana' });
  if (s.current >= 2) out.push({ id: 'racha', n: s.current });
  const ent = logrosDe(uid, dates, recs, s).find((l) => l.id === 'entrenos');
  if (dates.length && ent.siguiente && ent.siguiente - ent.valor <= 10) out.push({ id: 'entrenos', n: ent.siguiente - ent.valor, total: ent.siguiente });
  const parado = db.prepare(`SELECT g.name, MAX(w.date) AS d FROM workout_groups wg JOIN workouts w ON w.id = wg.workout_id JOIN groups g ON g.id = wg.group_id
                             WHERE w.user_id = ? AND w.date <= ? GROUP BY g.id HAVING d BETWEEN ? AND ? ORDER BY d LIMIT 1`).get(uid, today, addDays(today, -30), addDays(today, -7));
  if (parado) out.push({ id: 'grupo', name: parado.name, n: Math.round((toUTC(today) - toUTC(parado.d)) / 86400e3) });
  const porEx = new Map();
  for (const r of recs) { const x = porEx.get(r.exercise_id) || { first: r, best: r }; if (compareMarks(r, x.best) > 0) x.best = r; porEx.set(r.exercise_id, x); }
  let top = null;
  for (const [id, x] of porEx) { const kg = x.first.weight > 0 ? x.best.weight - x.first.weight : 0; if (kg > (top?.kg ?? 0)) top = { id, kg }; }
  if (top) out.push({ id: 'progreso', kg: Math.round(top.kg * 100) / 100, name: db.prepare('SELECT name FROM exercises WHERE id = ?').get(top.id)?.name });
  if (!out.length) return dates.length ? { id: 'dias', n: dates.length } : null;
  return out[Math.round(toUTC(today) / 86400e3) % out.length];
}

api.get('/logros', (req, res) => res.json({ logros: datosLogros(req.user.id, todayFrom(req)) }));
api.post('/logros/avisos', (req, res) => {
  const today = todayFrom(req);
  res.json({ nuevos: logrosNuevos(db, req.user.id, datosLogros(req.user.id, today), today) });
});

api.get('/stats/summary', (req, res) => {
  const uid = req.user.id;
  const today = todayFrom(req);
  const goal = req.user.weekly_goal;
  const dates = db.prepare('SELECT date FROM workouts WHERE user_id = ? AND date <= ? ORDER BY date').all(uid, today).map((r) => r.date);
  const ws = weekStart(today);
  const we = addDays(ws, 6);
  const month = today.slice(0, 7);
  const recs = annotatePRs(db.prepare('SELECT * FROM records WHERE user_id = ?').all(uid));
  const s = streaks(dates, today);
  res.json({
    today,
    hint: pista(req.user, today, dates, recs, s),
    weekly_goal: goal,
    week: { start: ws, dates: dates.filter((d) => d >= ws && d <= we) },
    month_days: dates.filter((d) => d.startsWith(month)).length,
    month_prs: recs.filter((r) => r.isPR && r.date.startsWith(month)).length,
    streak: s.current,
    best_streak: s.best,
    total_days: dates.length,
    trained_today: dates.includes(today),
  });
});

api.get('/stats', (req, res) => {
  const uid = req.user.id;
  const today = todayFrom(req);
  const goal = req.user.weekly_goal;
  const workouts = db.prepare('SELECT id, date FROM workouts WHERE user_id = ? AND date <= ? ORDER BY date').all(uid, today);
  const dates = workouts.map((w) => w.date);
  const counts = weekCounts(dates);
  const thisWeek = weekStart(today);

  // mapa de calor: 26 semanas
  const heatStart = addDays(thisWeek, -25 * 7);
  const heatmap = { start: heatStart, end: today, dates: dates.filter((d) => d >= heatStart) };

  // días por semana: últimas 12
  const weeks = [];
  for (let i = 11; i >= 0; i--) { const w = addDays(thisWeek, -7 * i); weeks.push({ start: w, count: counts.get(w) || 0 }); }
  const completed = weeks.slice(0, 11);
  const avg = completed.reduce((a, w) => a + w.count, 0) / completed.length;

  // reparto por grupo (últimos 90 días)
  const since90 = addDays(today, -89);
  const groupDist = db.prepare(`SELECT wg.group_id, COUNT(*) AS n FROM workout_groups wg JOIN workouts w ON w.id = wg.workout_id
                                WHERE w.user_id = ? AND w.date BETWEEN ? AND ? GROUP BY wg.group_id ORDER BY n DESC`).all(uid, since90, today);

  // progresión de ejercicios
  const exs = db.prepare('SELECT id, name, group_id FROM exercises WHERE user_id = ? AND archived = 0').all(uid);
  const recs = db.prepare('SELECT * FROM records WHERE user_id = ? ORDER BY date, id').all(uid);
  const progress = [];
  for (const e of exs) {
    const list = recs.filter((r) => r.exercise_id === e.id);
    if (list.length < 2) continue;
    const first = list[0];
    const best = bestRecord(list);
    const bw = best.weight === 0;
    const a = bw ? first.reps : e1rm(first.weight, first.reps);
    const b = bw ? best.reps : e1rm(best.weight, best.reps);
    if (a <= 0 || b <= a) continue;
    progress.push({ exercise_id: e.id, name: e.name, group_id: e.group_id, bodyweight: bw,
      from: { weight: first.weight, reps: first.reps, date: first.date },
      to: { weight: best.weight, reps: best.reps, date: best.date },
      pct: Math.round(((b - a) / a) * 1000) / 10 });
  }
  progress.sort((x, y) => y.pct - x.pct);

  const s = streaks(dates, today);
  const since6m = addDays(today, -182);
  res.json({
    today, weekly_goal: goal,
    streak: s.current, best_streak: s.best,
    avg_per_week: Math.round(avg * 10) / 10,
    total_days: dates.length,
    days_6m: dates.filter((d) => d >= since6m).length,
    heatmap, weeks, groups: groupDist, progress: progress.slice(0, 6),
    total_records: recs.length,
  });
});

// ---------- importar desde el bloc ----------
const NUM = '(\\d+(?:[.,]\\d+)?)';
const KG = '\\s*(?:kgs?|kilos?|k)?';
export function parseNotepad(text) {
  const out = [];
  let group = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/^[\s\-–—•*·>]+/, '').trim();
    if (!line) continue;
    if (!/\d/.test(line)) {
      group = line.replace(/[:\-–—=#*]+$/g, '').replace(/^#+\s*/, '').trim();
      if (group) out.push({ type: 'group', name: group });
      continue;
    }
    // nombre = todo lo anterior al primer número o a un "x 12"
    const cut = line.search(/(?:\s[x×]\s*\d|\d)/i);
    let name = line.slice(0, cut).replace(/[\s:\-–—=,(]+$/g, '').trim();
    const rest = line.slice(cut);
    if (!name) continue;
    let weight = 0, reps = 0, m;
    if ((m = rest.match(new RegExp(`${NUM}${KG}\\s*(?:[x×*]|por)\\s*(\\d+)`, 'i')))) {
      weight = num(m[1]); reps = int(m[2]);
    } else if ((m = rest.match(new RegExp(`${NUM}\\s*(?:kgs?|kilos?)\\s*[,;/]?\\s*(\\d+)`, 'i')))) {
      weight = num(m[1]); reps = int(m[2]);
    } else if ((m = rest.match(/(?:^|\s)[x×]\s*(\d+)/i)) || (m = rest.match(/(\d+)\s*(?:reps?|repeticiones)/i))) {
      reps = int(m[1]);
    } else if ((m = rest.match(new RegExp(`${NUM}\\s*(?:kgs?|kilos?)`, 'i')))) {
      weight = num(m[1]); reps = 1;
    } else if ((m = rest.match(/(\d+)/))) {
      reps = int(m[1]);
    }
    if (weight <= 0 && reps <= 0) continue;
    out.push({ type: 'exercise', group, name, weight, reps });
  }
  return out;
}

api.post('/import', (req, res) => {
  const uid = req.user.id;
  const items = parseNotepad(String(req.body.text || '').slice(0, 100_000));
  const preview = !!req.body.preview;
  if (preview) return res.json({ items });
  const date = isDate(req.body.date) ? req.body.date : localToday();
  const stats = { groups: 0, exercises: 0, records: 0, skipped: 0 };
  db.transaction(() => {
    const groups = db.prepare('SELECT * FROM groups WHERE user_id = ?').all(uid);
    const findGroup = (n) => groups.find((g) => normName(g.name) === normName(n));
    const exs = db.prepare('SELECT * FROM exercises WHERE user_id = ?').all(uid);
    let currentGroup = null;
    for (const it of items) {
      if (it.type === 'group') {
        let g = findGroup(it.name);
        if (!g) {
          const pretty = it.name.charAt(0).toUpperCase() + it.name.slice(1).toLowerCase();
          const sort = groups.length;
          const info = db.prepare('INSERT INTO groups (user_id, name, color_idx, sort) VALUES (?, ?, ?, ?)').run(uid, pretty, groups.length % 8, sort);
          g = db.prepare('SELECT * FROM groups WHERE id = ?').get(info.lastInsertRowid);
          groups.push(g);
          stats.groups++;
        }
        currentGroup = g;
        continue;
      }
      let ex = exs.find((e) => normName(e.name) === normName(it.name));
      if (!ex) {
        const info = db.prepare('INSERT INTO exercises (user_id, group_id, name) VALUES (?, ?, ?)').run(uid, currentGroup?.id ?? null, it.name);
        ex = db.prepare('SELECT * FROM exercises WHERE id = ?').get(info.lastInsertRowid);
        exs.push(ex);
        stats.exercises++;
      }
      const prev = bestRecord(db.prepare('SELECT * FROM records WHERE exercise_id = ?').all(ex.id));
      if (compareMarks(it, prev) > 0) {
        insertRecord(uid, ex.id, { date, weight: it.weight, reps: it.reps, note: reqLang(req) === 'en' ? 'Imported from notes' : 'Importado del bloc' });
        stats.records++;
      } else stats.skipped++;
    }
  })();
  res.json({ ok: true, stats });
});

// ---------- exportar ----------
api.get('/export', (req, res) => {
  const uid = req.user.id;
  const data = {
    app: 'Pondus', version: 1, exported_at: new Date().toISOString(),
    user: publicUser(req.user),
    groups: db.prepare('SELECT * FROM groups WHERE user_id = ?').all(uid),
    exercises: db.prepare('SELECT * FROM exercises WHERE user_id = ?').all(uid),
    records: db.prepare('SELECT * FROM records WHERE user_id = ?').all(uid),
    workouts: db.prepare('SELECT * FROM workouts WHERE user_id = ?').all(uid),
    workout_groups: db.prepare('SELECT wg.* FROM workout_groups wg JOIN workouts w ON w.id = wg.workout_id WHERE w.user_id = ?').all(uid),
    workout_sets: db.prepare('SELECT s.* FROM workout_sets s JOIN workouts w ON w.id = s.workout_id WHERE w.user_id = ?').all(uid),
  };
  res.setHeader('Content-Disposition', `attachment; filename="pondus-${req.user.username}-${localToday()}.json"`);
  res.json(data);
});

api.use((_req, _res, next) => next(notFound('Ruta no encontrada')));

app.use('/api', api);

// ---------- frontend ----------
if (fs.existsSync(WEB_DIR)) {
  app.use(express.static(WEB_DIR, {
    index: false,
    setHeaders(res, file) {
      if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      else res.setHeader('Cache-Control', 'no-cache');
    },
  }));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(WEB_DIR, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  let status = err.status || err.statusCode || 500;
  if (err.type === 'entity.parse.failed') status = 400;
  if (err.type === 'entity.too.large') status = 413;
  if (status >= 500) console.error(err);
  const msg = err instanceof HttpError ? err.message : status === 413 ? 'Petición demasiado grande' : status >= 500 ? 'Error interno del servidor' : 'Petición no válida';
  res.status(status).json({ error: msg });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => console.log(`Pondus escuchando en el puerto ${PORT}${PUBLIC_URL ? ` · público en ${PUBLIC_URL}` : ''}`));
}

export { app };
