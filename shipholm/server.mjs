// Supabase's API on SQLite – one file, no packages (Node 22.18 or later).
//
// A Lovable app talks to Supabase through supabase-js: /auth/v1 (sign-in), /rest/v1 (tables and
// RPCs behind row level security), /functions/v1 (edge functions). This server answers those
// addresses itself, from one SQLite file on the app's disk, and serves the built frontend
// (dist/) – so the frontend's code stays as Lovable wrote it and the app needs no Postgres:
// it sleeps as a whole when nobody visits.
//
// Shipholm's file: copy it as it is (skill shipholm-supabase-on-sqlite) and do not edit it.
// What is the app's own lives beside it:
//   schema.sql        the tables, in SQLite's SQL (run once, on an empty database)
//   migrations/*.sql  later changes, each run once, in name order
//   backend.mjs       export const policies = [...]   row level security, as in Postgres
//                     export const open = [...]       tables without row level security
//                     export const rpc = {...}        the SQL functions the frontend calls
//   ../supabase/functions/<name>/index.ts             edge functions, run as they are
//
// Settings (all optional): PORT (8080), DATA_DIR (/data on Shipholm with storage=true),
// SHIPHOLM_ADMIN_KEY (the data import), SUPABASE_JWT_SECRET (else made once and kept in the
// database), SIGNUP=off, OPENAI_BASE_URL / OPENAI_API_KEY / OPENAI_MODEL (enable_ai – calls to
// Lovable's AI gateway go there).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import * as nodeModule from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

{
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 18)) {
    console.error(`backend: needs Node 22.18 or later, this is ${process.version} – set "engines": {"node": ">=22.18"} in package.json`);
    process.exit(1);
  }
}
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.APP_ROOT || path.dirname(HERE);
const PORT = Number(process.env.PORT || 8080);
const DIST = path.join(ROOT, process.env.DIST_DIR || 'dist');
const FUNCTIONS = path.join(ROOT, 'supabase', 'functions');
const log = (...a) => console.log('backend:', ...a);

// ---------------------------------------------------------------- the database
function dataDir() {
  for (const d of [process.env.DATA_DIR, path.join(ROOT, '.data')].filter(Boolean)) {
    try { fs.mkdirSync(d, { recursive: true }); fs.accessSync(d, fs.constants.W_OK); return d; } catch { /* next */ }
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'backend-'));
  log(`WARNING: no writable DATA_DIR – the data is kept in ${tmp} and is LOST at the next restart (create the app with storage=true)`);
  return tmp;
}
const db = new DatabaseSync(path.join(dataDir(), 'app.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

// Who asks: set before every statement, read by auth_uid() and friends in policies and triggers.
let who = { uid: null, role: 'anon', claims: {} };
const now = () => new Date().toISOString();
db.function('gen_random_uuid', () => crypto.randomUUID());
db.function('uuid_generate_v4', () => crypto.randomUUID());
db.function('now', now);
db.function('auth_uid', () => who.uid);
db.function('auth_role', () => who.role);
db.function('auth_email', () => who.claims.email ?? null);
db.function('auth_jwt', () => JSON.stringify(who.claims));
// LIKE as Postgres has it: SQLite's own ignores case, and only for a–z. pg_like(value, pattern, ignore case)
const likes = new Map();
db.function('pg_like', (v, pattern, ci) => {
  if (v == null || pattern == null) return null;
  const key = (ci ? 'i' : 's') + pattern;
  if (!likes.has(key)) {
    if (likes.size > 500) likes.clear();
    const body = String(pattern).replace(/\\(.)|[%_]|[.*+?^${}()|[\]\\]/gs, (m, esc) => (esc ? esc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : m === '%' ? '.*' : m === '_' ? '.' : '\\' + m));
    likes.set(key, new RegExp('^' + body + '$', ci ? 'isu' : 'su'));
  }
  return likes.get(key).test(String(v)) ? 1 : 0;
});

const q = (id) => '"' + String(id).replace(/"/g, '""') + '"';
function all(auth, sql, params = []) { who = auth; return db.prepare(sql).all(...params); }
function run(auth, sql, params = []) { who = auth; return db.prepare(sql).run(...params); }
const SYSTEM = { uid: null, role: 'service_role', claims: { role: 'service_role' } };
function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const out = fn(); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

db.exec(`
CREATE TABLE IF NOT EXISTS _shipholm (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS auth_users (
  id UUID PRIMARY KEY, email TEXT UNIQUE, encrypted_password TEXT,
  email_confirmed_at TIMESTAMPTZ, last_sign_in_at TIMESTAMPTZ,
  raw_app_meta_data JSONB NOT NULL DEFAULT '{"provider":"email","providers":["email"]}',
  raw_user_meta_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT (now()), updated_at TIMESTAMPTZ NOT NULL DEFAULT (now()));
CREATE TABLE IF NOT EXISTS auth_refresh_tokens (
  token TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT (now()));
`);
const setting = (key, make) => {
  const row = all(SYSTEM, 'SELECT value FROM _shipholm WHERE key = ?', [key])[0];
  if (row) return row.value;
  const value = make();
  run(SYSTEM, 'INSERT INTO _shipholm (key, value) VALUES (?, ?)', [key, value]);
  return value;
};
run(SYSTEM, 'DELETE FROM auth_refresh_tokens WHERE created_at < ?', [new Date(Date.now() - 90 * 864e5).toISOString()]);
const hidden = (t) => t.startsWith('_') || t.startsWith('auth_') || t.startsWith('sqlite_');
const userTables = (types = "'table', 'view'") => all(SYSTEM, `SELECT name FROM sqlite_master WHERE type IN (${types})`).map((r) => r.name).filter((t) => !hidden(t));

function applySchema() {
  const file = path.join(HERE, 'schema.sql');
  if (!all(SYSTEM, "SELECT 1 FROM _shipholm WHERE key = 'schema'")[0] && fs.existsSync(file)) {
    if (userTables("'table'").length) log('schema.sql not run: the database already has tables');
    else { tx(() => { who = SYSTEM; db.exec(fs.readFileSync(file, 'utf8')); }); log('schema.sql applied'); }
    setting('schema', now);
  }
  const dir = path.join(HERE, 'migrations');
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort() : []) {
    if (all(SYSTEM, 'SELECT 1 FROM _shipholm WHERE key = ?', ['migration:' + f])[0]) continue;
    tx(() => { who = SYSTEM; db.exec(fs.readFileSync(path.join(dir, f), 'utf8')); setting('migration:' + f, now); });
    log(`migration ${f} applied`);
  }
}
applySchema();

// The tables as the API sees them: columns, their kinds (SQLite keeps no booleans or JSON, so the
// declared type says how a value is written and read) and the foreign keys embeds follow.
let metaCache = null;
function tables() {
  if (metaCache) return metaCache;
  metaCache = {};
  for (const t of userTables()) {
    const cols = {};
    for (const c of all(SYSTEM, `PRAGMA table_info(${q(t)})`)) {
      const type = String(c.type || '').toUpperCase();
      cols[c.name] = { kind: /BOOL/.test(type) ? 'bool' : /JSON|\[\]|ARRAY/.test(type) ? 'json' : 'plain', time: /TIMESTAMP|DATETIME/.test(type), pk: c.pk };
    }
    const fks = all(SYSTEM, `PRAGMA foreign_key_list(${q(t)})`).map((f) => ({ from: f.from, table: f.table, to: f.to || 'id' }));
    metaCache[t] = { cols, fks, pk: Object.keys(cols).filter((c) => cols[c].pk).sort((a, b) => cols[a].pk - cols[b].pk) };
  }
  return metaCache;
}

// ---------------------------------------------------------------- the app's own part
let backend = {};
try {
  if (fs.existsSync(path.join(HERE, 'backend.mjs'))) backend = await import(pathToFileURL(path.join(HERE, 'backend.mjs')).href);
} catch (e) { log('backend.mjs could not be loaded:', e.message); process.exit(1); }
const POLICIES = backend.policies || [];
const OPEN = new Set(backend.open || []);
const RPC = backend.rpc || {};

class ApiError extends Error {
  constructor(status, code, message, details = null, hint = null) { super(message); Object.assign(this, { status, code, details, hint }); }
  body() { return { code: this.code, details: this.details, hint: this.hint, message: this.message }; }
}
const denied = (table) => new ApiError(403, '42501', `new row violates row-level security policy for table "${table}"`);

// Row level security as Postgres has it: the policies of a command are OR'ed, no policy = no rows,
// service_role sees everything. `using` filters the rows a command touches, `check` the rows it leaves.
function policy(table, cmd, auth, kind = 'using') {
  if (auth.role === 'service_role' || OPEN.has(table)) return '1';
  const mine = POLICIES.filter((p) => p.table === table && (p.for === cmd || (p.for || 'all') === 'all')
    && (!p.to || [].concat(p.to).includes(auth.role) || [].concat(p.to).includes('public')));
  const parts = mine.map((p) => (kind === 'check' ? (p.check ?? p.using) : p.using)).filter((x) => x != null);
  return parts.length ? '(' + parts.map((x) => `COALESCE((${x}), 0)`).join(' OR ') + ')' : '0';
}

// ---------------------------------------------------------------- tokens and passwords
const b64u = (x) => Buffer.from(x).toString('base64url');
const SECRET = process.env.SUPABASE_JWT_SECRET || setting('jwt_secret', () => crypto.randomBytes(48).toString('base64url'));
function sign(claims) {
  const head = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify(claims));
  return head + '.' + crypto.createHmac('sha256', SECRET).update(head).digest('base64url');
}
function verify(token) {
  const p = String(token || '').split('.');
  if (p.length !== 3) return null;
  const want = crypto.createHmac('sha256', SECRET).update(p[0] + '.' + p[1]).digest();
  const got = Buffer.from(p[2], 'base64url');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
  try { return JSON.parse(Buffer.from(p[1], 'base64url').toString()); } catch { return null; }
}
const FOREVER = 4102444800;                    // 2100: the two keys below never run out
const ANON_KEY = sign({ role: 'anon', iss: 'shipholm', iat: 1764547200, exp: FOREVER });
const SERVICE_KEY = sign({ role: 'service_role', iss: 'shipholm', iat: 1764547200, exp: FOREVER });

function whoAsks(req) {
  const bearer = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')?.[1] || req.headers.apikey;
  const claims = verify(bearer);                 // a key of another issuer (Lovable's public key in the build) is nobody
  if (!claims) return { uid: null, role: 'anon', claims: { role: 'anon' } };
  if (claims.exp && claims.exp < Date.now() / 1000) throw new ApiError(401, 'PGRST303', 'JWT expired');
  return { uid: claims.sub || null, role: claims.role || 'anon', claims };
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  return `$scrypt$${salt.toString('base64url')}$${crypto.scryptSync(pw, salt, 32).toString('base64url')}`;
}
function passwordOk(pw, hash) {
  if (!hash || typeof pw !== 'string') return false;
  if (hash.startsWith('$scrypt$')) {
    const [, , salt, want] = hash.split('$');
    const got = crypto.scryptSync(pw, Buffer.from(salt, 'base64url'), 32);
    return crypto.timingSafeEqual(got, Buffer.from(want, 'base64url'));
  }
  return bcryptOk(pw, hash);                     // an account that came from Supabase
}

// bcrypt, to check passwords of accounts that came from Supabase – no package. Blowfish's
// starting tables are the first 33,344 bits of pi's fraction, worked out once when first needed.
let PI;
function piWords() {
  if (PI) return PI;
  const bits = 1042n * 32n, one = 1n << (bits + 64n);
  const atan = (x) => { let sum = 0n, term = one / x, k = 1n, plus = true; const x2 = x * x;
    while (term) { sum += plus ? term / k : -(term / k); term /= x2; k += 2n; plus = !plus; } return sum; };
  const hex = ((16n * atan(5n) - 4n * atan(239n) - 3n * one) >> 64n).toString(16).padStart(1042 * 8, '0');
  return (PI = Uint32Array.from({ length: 1042 }, (_, i) => parseInt(hex.slice(i * 8, i * 8 + 8), 16)));
}
const B64 = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function unb64(s, len) {
  const out = []; let acc = 0, n = 0;
  for (const ch of s) { const v = B64.indexOf(ch); if (v < 0) return null; acc = (acc << 6) | v; n += 6; if (n >= 8) { n -= 8; out.push((acc >> n) & 255); } }
  return out.length >= len ? Uint8Array.from(out.slice(0, len)) : null;
}
function bcryptOk(password, hash) {
  const m = /^\$2[abxy]\$(\d\d)\$([./A-Za-z0-9]{22})([./A-Za-z0-9]{31})$/.exec(hash || '');
  if (!m || +m[1] < 4 || +m[1] > 16) return false;
  const salt = unb64(m[2], 16), want = unb64(m[3], 23);
  const key = Buffer.concat([Buffer.from(String(password), 'utf8'), Buffer.from([0])]).subarray(0, 72);
  const s = piWords().slice();                   // s[0..17] is P, the four S-boxes follow
  const F = (x) => (((s[18 + (x >>> 24)] + s[274 + ((x >>> 16) & 255)]) ^ s[530 + ((x >>> 8) & 255)]) + s[786 + (x & 255)]) | 0;
  let l = 0, r = 0;
  const enc = () => { l ^= s[0]; for (let i = 1; i <= 16; i += 2) { r ^= F(l) ^ s[i]; l ^= F(r) ^ s[i + 1]; } const t = l; l = r ^ s[17]; r = t; };
  const word = (bytes, at) => ((bytes[at % bytes.length] << 24) | (bytes[(at + 1) % bytes.length] << 16) | (bytes[(at + 2) % bytes.length] << 8) | bytes[(at + 3) % bytes.length]);
  const expand = (k, withSalt) => {
    for (let i = 0; i < 18; i++) s[i] ^= word(k, i * 4);
    l = 0; r = 0;
    for (let i = 0, at = 0; i < 1042; i += 2, at += 8) {
      if (withSalt) { l ^= word(withSalt, at); r ^= word(withSalt, at + 4); }
      enc(); s[i] = l; s[i + 1] = r;
    }
  };
  expand(key, salt);
  for (let n = 2 ** +m[1]; n > 0; n--) { expand(key); expand(salt); }
  const text = Buffer.from('OrpheanBeholderScryDoubt'), got = Buffer.alloc(24);
  for (let b = 0; b < 3; b++) {
    l = text.readInt32BE(b * 8); r = text.readInt32BE(b * 8 + 4);
    for (let i = 0; i < 64; i++) enc();
    got.writeInt32BE(l | 0, b * 8); got.writeInt32BE(r | 0, b * 8 + 4);
  }
  let diff = 0; for (let i = 0; i < 23; i++) diff |= got[i] ^ want[i];
  return diff === 0;
}

// ---------------------------------------------------------------- /auth/v1
const json = (v) => { try { return typeof v === 'string' ? JSON.parse(v) : v ?? {}; } catch { return {}; } };
function userView(u) {
  const app = json(u.raw_app_meta_data), meta = json(u.raw_user_meta_data);
  return { id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, phone: '',
    email_confirmed_at: u.email_confirmed_at, confirmed_at: u.email_confirmed_at, last_sign_in_at: u.last_sign_in_at,
    app_metadata: app, user_metadata: meta, identities: [], created_at: u.created_at, updated_at: u.updated_at, is_anonymous: false };
}
function session(u, sessionId = crypto.randomUUID()) {
  const iat = Math.floor(Date.now() / 1000), exp = iat + 3600;
  const refresh = crypto.randomBytes(24).toString('base64url');
  run(SYSTEM, 'INSERT INTO auth_refresh_tokens (token, user_id, session_id) VALUES (?, ?, ?)', [refresh, u.id, sessionId]);
  const access = sign({ iss: 'shipholm', sub: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, iat, exp,
    session_id: sessionId, app_metadata: json(u.raw_app_meta_data), user_metadata: json(u.raw_user_meta_data), is_anonymous: false });
  return { access_token: access, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: refresh, user: userView(u) };
}
const authError = (status, code, msg) => Object.assign(new Error(msg), { status, auth: { code: status, error_code: code, msg } });
const userById = (id) => all(SYSTEM, 'SELECT * FROM auth_users WHERE id = ?', [id])[0];
// Limits kept in memory: 20 new accounts an hour from one address (a script cannot fill the disk),
// 10 wrong passwords in 15 minutes for one account (nobody guesses their way in).
const counts = new Map();
function limit(key, most, ms, message, add = true) {
  const times = (counts.get(key) || []).filter((t) => t > Date.now() - ms);
  if (times.length >= most) throw authError(429, 'over_request_rate_limit', message);
  if (add) counts.set(key, [...times, Date.now()]);
  if (counts.size > 50000) counts.clear();
}
const mayJoin = (ip) => limit('join:' + ip, 20, 3600e3, 'Too many sign-ups from this address – try again later');

async function auth(req, res, url, body) {
  const route = url.pathname.slice('/auth/v1'.length) || '/';
  if (route === '/settings') return send(res, 200, { external: { email: true }, disable_signup: process.env.SIGNUP === 'off', mailer_autoconfirm: true });
  if (route === '/signup' && req.method === 'POST') {
    if (process.env.SIGNUP === 'off') throw authError(422, 'signup_disabled', 'Signups not allowed for this instance');
    const email = String(body.email || '').trim().toLowerCase(), pw = body.password;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw authError(400, 'validation_failed', 'Unable to validate email address: invalid format');
    if (typeof pw !== 'string' || pw.length < 6) throw authError(422, 'weak_password', 'Password should be at least 6 characters.');
    mayJoin(req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress);
    if (all(SYSTEM, 'SELECT 1 FROM auth_users WHERE email = ?', [email])[0]) throw authError(422, 'user_already_exists', 'User already registered');
    const id = crypto.randomUUID();
    tx(() => run({ uid: id, role: 'authenticated', claims: { email } },
      'INSERT INTO auth_users (id, email, encrypted_password, email_confirmed_at, last_sign_in_at, raw_user_meta_data) VALUES (?, ?, ?, ?, ?, ?)',
      [id, email, hashPassword(pw), now(), now(), JSON.stringify({ ...(body.data || {}), email, email_verified: true })]));
    return send(res, 200, session(userById(id)));
  }
  if (route === '/token' && req.method === 'POST') {
    const grant = url.searchParams.get('grant_type');
    if (grant === 'password') {
      const email = String(body.email || '').trim().toLowerCase(), wrong = ['wrong:' + email, 10, 900e3, 'Too many wrong passwords for this account – try again in a quarter of an hour'];
      limit(...wrong, false);
      const u = all(SYSTEM, 'SELECT * FROM auth_users WHERE email = ?', [email])[0];
      if (!u || !passwordOk(body.password, u.encrypted_password)) { limit(...wrong); throw authError(400, 'invalid_credentials', 'Invalid login credentials'); }
      run(SYSTEM, 'UPDATE auth_users SET last_sign_in_at = ? WHERE id = ?', [now(), u.id]);
      return send(res, 200, session(userById(u.id)));
    }
    if (grant === 'refresh_token') {
      const t = all(SYSTEM, 'SELECT * FROM auth_refresh_tokens WHERE token = ?', [String(body.refresh_token || '')])[0];
      const u = t && userById(t.user_id);
      if (!u) throw authError(400, 'refresh_token_not_found', 'Invalid Refresh Token: Refresh Token Not Found');
      run(SYSTEM, 'DELETE FROM auth_refresh_tokens WHERE token = ?', [t.token]);
      return send(res, 200, session(u, t.session_id));
    }
    throw authError(400, 'invalid_request', 'unsupported_grant_type');
  }
  const me = whoAsks(req);
  if (route === '/logout' && req.method === 'POST') {
    if (me.claims.session_id) run(SYSTEM, 'DELETE FROM auth_refresh_tokens WHERE session_id = ?', [me.claims.session_id]);
    return send(res, 204);
  }
  if (route === '/user') {
    const u = me.uid && userById(me.uid);
    if (!u) throw authError(401, 'no_authorization', 'This endpoint requires a valid Bearer token');
    if (req.method === 'GET') return send(res, 200, userView(u));
    if (req.method === 'PUT') {
      if (body.password != null) {
        if (typeof body.password !== 'string' || body.password.length < 6) throw authError(422, 'weak_password', 'Password should be at least 6 characters.');
        run(SYSTEM, 'UPDATE auth_users SET encrypted_password = ? WHERE id = ?', [hashPassword(body.password), u.id]);
      }
      if (body.data) run(SYSTEM, 'UPDATE auth_users SET raw_user_meta_data = ? WHERE id = ?', [JSON.stringify({ ...json(u.raw_user_meta_data), ...body.data }), u.id]);
      run(SYSTEM, 'UPDATE auth_users SET updated_at = ? WHERE id = ?', [now(), u.id]);
      return send(res, 200, userView(userById(u.id)));
    }
  }
  if (['/recover', '/otp', '/magiclink', '/resend', '/verify', '/authorize'].includes(route)) {
    throw authError(501, 'not_supported', `This backend has no ${route.slice(1)}: e-mail links and other sign-in providers are not set up – sign in with e-mail and password`);
  }
  throw authError(404, 'not_found', `no ${route} here`);
}

// ---------------------------------------------------------------- /rest/v1: PostgREST's dialect
function splitTop(s, sep = ',') {                // split at `sep` outside brackets and quotes
  const out = []; let depth = 0, quote = false, cur = '';
  for (const ch of s) {
    if (ch === '"') quote = !quote;
    if (!quote && ch === '(') depth++;
    if (!quote && ch === ')') depth--;
    if (!quote && depth === 0 && ch === sep) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur !== '' || out.length) out.push(cur);
  return out;
}
const unquote = (v) => (/^".*"$/.test(v) ? v.slice(1, -1).replace(/\\"/g, '"') : v);
function colExpr(table, raw) {                   // a column, or a path into a JSON column (content->a->>b)
  const m = /^([A-Za-z_][\w]*)((?:->>?[\w-]+)*)$/.exec(raw.trim());
  const meta = tables()[table];
  if (!m || !meta.cols[m[1]]) throw new ApiError(400, '42703', `column ${table}.${raw} does not exist`);
  if (!m[2]) return { sql: q(m[1]), kind: meta.cols[m[1]].kind, name: m[1] };
  const parts = m[2].split(/->>?/).slice(1), text = /->>[\w-]+$/.test(m[2]);   // ->> is text, as in Postgres; -> is JSON
  const got = `json_extract(${q(m[1])}, '$${parts.map((p) => (/^\d+$/.test(p) ? `[${p}]` : '."' + p + '"')).join('')}')`;
  return { sql: text ? `CAST(${got} AS TEXT)` : got, kind: text ? 'plain' : 'path', name: parts.at(-1) };
}
function value(kind, v) {
  if (kind === 'bool') return v === 'true' || v === true ? 1 : v === 'false' || v === false ? 0 : v;
  return v;
}
const OPS = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' };
function condition(table, col, expr, params) {  // students?name=eq.Ada -> "name" = ?
  let not = false, m;
  while ((m = /^not\.(.*)$/s.exec(expr))) { not = !not; expr = m[1]; }
  const dot = expr.indexOf('.');
  const op = dot < 0 ? expr : expr.slice(0, dot), raw = dot < 0 ? '' : expr.slice(dot + 1);
  const c = colExpr(table, col);
  let sql;
  if (OPS[op]) { sql = `${c.sql} ${OPS[op]} ?`; params.push(value(c.kind, unquote(raw))); }
  else if (op === 'like' || op === 'ilike') { sql = `pg_like(${c.sql}, ?, ${op === 'ilike' ? 1 : 0})`; params.push(unquote(raw).replace(/\*/g, '%')); }
  else if (op === 'is') {
    const v = raw.toLowerCase();
    sql = v === 'null' ? `${c.sql} IS NULL` : v === 'not_null' ? `${c.sql} IS NOT NULL` : `${c.sql} IS ${v === 'true' ? 1 : 0}`;
  } else if (op === 'in') {
    const items = splitTop(raw.replace(/^\(|\)$/g, '')).map((x) => value(c.kind, unquote(x)));
    sql = items.length ? `${c.sql} IN (${items.map(() => '?').join(', ')})` : '0'; params.push(...items);
  } else if (op === 'cs' && c.kind === 'json') {   // a JSON array holds every one of these values
    const items = /^\{.*\}$/.test(raw) ? splitTop(raw.slice(1, -1)).map(unquote) : JSON.parse(raw);
    sql = '(' + (items.map(() => `EXISTS (SELECT 1 FROM json_each(${c.sql}) WHERE value = ?)`).join(' AND ') || '1') + ')'; params.push(...items);
  } else throw new ApiError(400, 'PGRST100', `the filter "${op}" is not supported by this backend`);
  return not ? `NOT (${sql})` : sql;
}
function logic(table, kind, expr, params) {     // or=(a.eq.1,and(b.gt.2,c.is.null))
  const parts = splitTop(expr.replace(/^\(|\)$/g, '')).map((item) => {
    const m = /^(not\.)?(and|or)(\(.*\))$/s.exec(item);
    if (m) return (m[1] ? 'NOT ' : '') + logic(table, m[2], m[3], params);
    const dot = item.search(/\.(not\.)?(eq|neq|gt|gte|lt|lte|like|ilike|is|in|cs)[.(]/);
    if (dot < 0) throw new ApiError(400, 'PGRST100', `cannot read the filter "${item}"`);
    return condition(table, item.slice(0, dot), item.slice(dot + 1), params);
  });
  return '(' + parts.join(kind === 'or' ? ' OR ' : ' AND ') + ')';
}
const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);
function where(table, search, params) {
  const out = [];
  for (const [key, val] of search) {
    if (RESERVED.has(key)) continue;
    if (key === 'or' || key === 'and') out.push(logic(table, key, val, params));
    else if (key === 'not.or' || key === 'not.and') out.push('NOT ' + logic(table, key.slice(4), val, params));
    else if (key.includes('.')) throw new ApiError(400, 'PGRST100', `filters on an embedded table (${key}) are not supported by this backend`);
    else out.push(condition(table, key, val, params));
  }
  return out;
}
function parseSelect(table, text) {             // "id,name,students(name),kind:type" -> columns and embeds
  const tree = { cols: [], embeds: [] };
  for (const item of splitTop(text || '*').map((x) => x.trim()).filter(Boolean)) {
    const emb = /^(?:([\w]+):)?([\w]+)((?:![\w]+)*)\((.*)\)$/s.exec(item);
    if (emb) { tree.embeds.push({ alias: emb[1] || emb[2], name: emb[2], hints: emb[3].split('!').filter(Boolean), select: emb[4] }); continue; }
    if (item === '*') { for (const c of Object.keys(tables()[table].cols)) tree.cols.push({ alias: c, ...colExpr(table, c) }); continue; }
    const m = /^(?:([\w]+):)?([^:]+?)(?:::[\w]+)?$/.exec(item);
    if (!m) throw new ApiError(400, 'PGRST100', `cannot read "${item}" in select`);
    const c = colExpr(table, m[2]);
    tree.cols.push({ alias: m[1] || c.name, ...c });
  }
  return tree;
}
function decode(kind, v) {
  if (v == null) return null;
  if (kind === 'bool') return Boolean(v);
  if (kind === 'json' || (kind === 'path' && typeof v === 'string' && /^[[{]/.test(v))) { try { return JSON.parse(v); } catch { return v; } }
  return typeof v === 'bigint' ? Number(v) : v;
}
// The rows of `table` that `extra` picks (plus what the caller may see), shaped as `select` asks.
function fetchRows(auth, table, select, extra = [], params = [], tail = '') {
  const meta = tables()[table];
  if (!meta) throw new ApiError(404, 'PGRST205', `Could not find the table 'public.${table}' in the schema cache`);
  const tree = typeof select === 'string' ? parseSelect(table, select) : select;
  const embeds = tree.embeds.map((e) => {
    const other = tables()[e.name];
    if (!other) throw new ApiError(400, 'PGRST200', `Could not find a relationship between '${table}' and '${e.name}' in the schema cache`);
    const hint = e.hints.find((h) => h !== 'inner' && h !== 'left');
    const toOne = meta.fks.find((f) => f.table === e.name && (!hint || f.from === hint));
    const toMany = other.fks.find((f) => f.table === table && (!hint || f.from === hint));
    if (!toOne && !toMany) throw new ApiError(400, 'PGRST200', `Could not find a relationship between '${table}' and '${e.name}' in the schema cache`);
    return { ...e, inner: e.hints.includes('inner'), one: Boolean(toOne), mine: toOne ? toOne.from : toMany.to, theirs: toOne ? toOne.to : toMany.from };
  });
  const list = [...tree.cols.map((c, i) => `${c.sql} AS c${i}`), ...embeds.map((e, i) => `${q(e.mine)} AS k${i}`)];
  const sql = `SELECT ${list.join(', ') || '1'} FROM ${q(table)} WHERE ${[...extra, policy(table, 'select', auth)].join(' AND ')} ${tail}`;
  const raw = all(auth, sql, params);
  let rows = raw.map((r) => Object.fromEntries(tree.cols.map((c, i) => [c.alias, decode(c.kind, r['c' + i])])));
  embeds.forEach((e, i) => {
    const keys = [...new Set(raw.map((r) => r['k' + i]).filter((k) => k != null))];
    const sub = parseSelect(e.name, e.select);
    sub.cols.push({ alias: '\u0000key', ...colExpr(e.name, e.theirs) });
    const found = keys.length ? fetchRows(auth, e.name, sub, [`${q(e.theirs)} IN (${keys.map(() => '?').join(', ')})`], keys) : [];
    const by = new Map();
    for (const f of found) { const k = f['\u0000key']; delete f['\u0000key']; by.set(k, [...(by.get(k) || []), f]); }
    rows.forEach((row, n) => { const hit = by.get(raw[n]['k' + i]) || []; row[e.alias] = e.one ? hit[0] ?? null : hit; });
    if (e.inner) rows = rows.filter((row) => (e.one ? row[e.alias] != null : row[e.alias].length));
  });
  return rows;
}
function encodeRow(table, row) {
  const meta = tables()[table], out = {};
  for (const [k, v] of Object.entries(row)) {
    const c = meta.cols[k];
    if (!c) throw new ApiError(400, 'PGRST204', `Could not find the '${k}' column of '${table}' in the schema cache`);
    out[k] = v == null ? null : c.kind === 'bool' ? (v === true || v === 'true' || v === 1 ? 1 : 0)
      : c.kind === 'json' || typeof v === 'object' ? JSON.stringify(v) : typeof v === 'boolean' ? Number(v) : v;
  }
  return out;
}
function sqliteError(e, table) {
  const m = String(e.message || e);
  if (/UNIQUE constraint failed/.test(m)) return new ApiError(409, '23505', 'duplicate key value violates unique constraint', m);
  if (/FOREIGN KEY constraint failed/.test(m)) return new ApiError(409, '23503', `insert or update on table "${table}" violates foreign key constraint`, m);
  if (/NOT NULL constraint failed: (\S+)/.test(m)) return new ApiError(400, '23502', `null value in column "${RegExp.$1.split('.').pop()}" of relation "${table}" violates not-null constraint`, m);
  if (/CHECK constraint failed/.test(m)) return new ApiError(400, '23514', `new row for relation "${table}" violates check constraint`, m);
  return e;
}
const rowidIn = (ids) => `rowid IN (${ids.map(() => '?').join(', ') || 'NULL'})`;

function rest(req, res, url, body) {
  const auth = whoAsks(req);
  const name = decodeURIComponent(url.pathname.slice('/rest/v1/'.length));
  const prefer = Object.fromEntries(String(req.headers.prefer || '').split(',').map((p) => p.trim().split('=')).filter((p) => p[0]));
  const single = String(req.headers.accept || '').includes('vnd.pgrst.object');
  const reply = (status, rows, range) => {
    if (single && rows) {
      if (rows.length !== 1) throw new ApiError(406, 'PGRST116', 'Cannot coerce the result to a single JSON object', `The result contains ${rows.length} rows`);
      rows = rows[0];
    }
    send(res, status, rows, range ? { 'Content-Range': range } : {});
  };
  if (name.startsWith('rpc/')) {
    const fn = RPC[name.slice(4)];
    if (!fn) throw new ApiError(404, 'PGRST202', `Could not find the function public.${name.slice(4)} in the schema cache`);
    const args = req.method === 'GET' ? Object.fromEntries(url.searchParams) : body || {};
    // sql() is not filtered by the policies (a function is the app's own code, as SECURITY DEFINER
    // is in Postgres): a function that must only touch the caller's rows says so in its WHERE, with uid.
    const api = { uid: auth.uid, role: auth.role, claims: auth.claims,
      sql: (sql, ...p) => (/^\s*(select|with|pragma)\b/i.test(sql) || /\breturning\b/i.test(sql) ? all(auth, sql, p) : run(auth, sql, p)) };
    const out = tx(() => { const r = fn(args, api); if (r instanceof Promise) throw new ApiError(500, 'XX000', `rpc.${name.slice(4)} must not be async: its statements have to run inside one transaction`); return r; });
    return out === undefined ? send(res, 204) : reply(200, single && !Array.isArray(out) ? [out] : out);
  }
  const table = name;
  if (!tables()[table]) throw new ApiError(404, 'PGRST205', `Could not find the table 'public.${table}' in the schema cache`);
  const sp = url.searchParams, select = sp.get('select');
  const meta = tables()[table];
  try {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const params = [], conds = where(table, sp, params);
      const order = (sp.get('order') || '').split(',').filter(Boolean).map((o) => {
        const [col, ...mods] = o.split('.');
        const desc = mods.includes('desc');
        const nulls = mods.includes('nullsfirst') ? 'FIRST' : mods.includes('nullslast') ? 'LAST' : desc ? 'FIRST' : 'LAST';
        return `${colExpr(table, col).sql} ${desc ? 'DESC' : 'ASC'} NULLS ${nulls}`;
      });
      const range = /^(\d+)-(\d*)$/.exec(req.headers.range || '');
      const whole = (v, what) => { if (!/^\d+$/.test(String(v))) throw new ApiError(400, 'PGRST100', `${what} must be a whole number`); return Number(v); };
      const offset = whole(sp.get('offset') ?? (range ? range[1] : 0), 'offset');
      const max = sp.get('limit') ?? (range && range[2] !== '' ? Number(range[2]) - Number(range[1]) + 1 : null);
      const tail = `${order.length ? 'ORDER BY ' + order.join(', ') : ''} LIMIT ${max == null ? -1 : whole(max, 'limit')} OFFSET ${offset}`;
      const rows = req.method === 'HEAD' && !select?.includes('!inner') ? [] : fetchRows(auth, table, select || '*', conds, params, tail);
      let total = '*';
      if (prefer.count) total = all(auth, `SELECT count(*) AS n FROM ${q(table)} WHERE ${[...conds, policy(table, 'select', auth)].join(' AND ')}`, params)[0].n;
      const span = rows.length ? `${offset}-${offset + rows.length - 1}` : '*';
      return reply(200, req.method === 'HEAD' ? null : rows, `${span}/${total}`);
    }
    if (req.method === 'POST') {
      const items = (Array.isArray(body) ? body : [body || {}]).map((r) => encodeRow(table, r));
      const upsert = prefer.resolution, keys = (sp.get('on_conflict') || meta.pk.join(',')).split(',').map((c) => colExpr(table, c.trim()).name);
      if (policy(table, 'insert', auth, 'check') === '0') throw denied(table);   // no policy lets this caller insert: say so before any constraint does
      const ids = tx(() => {
        const out = [];
        for (const row of items) {
          const cols = Object.keys(row);
          let sql = cols.length ? `INSERT INTO ${q(table)} (${cols.map(q).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})` : `INSERT INTO ${q(table)} DEFAULT VALUES`;
          if (upsert === 'ignore-duplicates') sql += ' ON CONFLICT DO NOTHING';
          if (upsert === 'merge-duplicates') {   // overwriting a row is an update of it: the caller must be allowed that
            if (keys.every((k) => row[k] != null) && all(auth, `SELECT 1 FROM ${q(table)} WHERE ${keys.map((k) => `${q(k)} = ?`).join(' AND ')} AND NOT ${policy(table, 'update', auth)}`, keys.map((k) => row[k]))[0]) throw denied(table);
            sql += ` ON CONFLICT (${keys.map(q).join(', ')}) DO UPDATE SET ${cols.map((c) => `${q(c)} = excluded.${q(c)}`).join(', ') || 'rowid = rowid'}`;
          }
          const got = all(auth, sql + ' RETURNING rowid AS id', Object.values(row));
          out.push(...got.map((g) => g.id));
        }
        const bad = all(auth, `SELECT count(*) AS n FROM ${q(table)} WHERE ${rowidIn(out)} AND NOT ${policy(table, 'insert', auth, 'check')}`, out)[0].n;
        if (bad) throw denied(table);
        return out;
      });
      if (prefer.return !== 'representation') return send(res, 201);
      const rows = fetchRows(auth, table, select || '*', [rowidIn(ids)], ids);
      if (rows.length < ids.length) throw denied(table);
      return reply(201, rows);
    }
    if (req.method === 'PATCH' || req.method === 'DELETE') {
      const params = [], conds = where(table, sp, params);
      const cmd = req.method === 'PATCH' ? 'update' : 'delete';
      const out = tx(() => {
        const ids = all(auth, `SELECT rowid AS id FROM ${q(table)} WHERE ${[...conds, policy(table, cmd, auth)].join(' AND ')}`, params).map((r) => r.id);
        if (cmd === 'delete') {
          const rows = prefer.return === 'representation' ? fetchRows(auth, table, select || '*', [rowidIn(ids)], ids) : [];
          run(auth, `DELETE FROM ${q(table)} WHERE ${rowidIn(ids)}`, ids);
          return rows;
        }
        const row = encodeRow(table, body || {}), cols = Object.keys(row);
        if (cols.length && ids.length) run(auth, `UPDATE ${q(table)} SET ${cols.map((c) => `${q(c)} = ?`).join(', ')} WHERE ${rowidIn(ids)}`, [...Object.values(row), ...ids]);
        const bad = all(auth, `SELECT count(*) AS n FROM ${q(table)} WHERE ${rowidIn(ids)} AND NOT ${policy(table, 'update', auth, 'check')}`, ids)[0].n;
        if (bad) throw denied(table);
        return prefer.return === 'representation' ? fetchRows(auth, table, select || '*', [rowidIn(ids)], ids) : [];
      });
      return prefer.return === 'representation' ? reply(200, out) : send(res, 204);
    }
  } catch (e) { throw sqliteError(e, table); }
  throw new ApiError(405, 'PGRST117', `Unsupported HTTP method: ${req.method}`);
}

// ---------------------------------------------------------------- /functions/v1: edge functions, as they are
// Lovable's functions are written for Deno. Most need only three things of it: serve(), Deno.env
// and imports by address. Those are given here; the file itself runs unchanged (Node strips the types).
const handlers = new Map();
let loading = null, queue = Promise.resolve();
const serveShim = (a, b) => { const h = typeof a === 'function' ? a : typeof b === 'function' ? b : a?.fetch || a?.handler; if (loading) handlers.set(loading, h); return { finished: new Promise(() => {}), shutdown() {} }; };
const realFetch = globalThis.fetch;
const AI = process.env.OPENAI_BASE_URL && process.env.OPENAI_API_KEY;
globalThis.fetch = (input, init = {}) => {      // Lovable's AI gateway -> the app's own AI on Shipholm
  const href = typeof input === 'string' ? input : input?.url || String(input);
  if (!AI || !/^https:\/\/ai\.gateway\.lovable\.dev\/v1\//.test(href)) return realFetch(input, init);
  const headers = new Headers(init.headers || (typeof input === 'object' ? input.headers : undefined));
  headers.set('authorization', `Bearer ${process.env.OPENAI_API_KEY}`);
  let payload = init.body;
  if (process.env.OPENAI_MODEL && typeof payload === 'string') { try { payload = JSON.stringify({ ...JSON.parse(payload), model: process.env.OPENAI_MODEL }); } catch { /* as it is */ } }
  return realFetch(process.env.OPENAI_BASE_URL.replace(/\/$/, '') + href.slice('https://ai.gateway.lovable.dev/v1'.length), { ...init, headers, body: payload });
};
const fnEnv = () => ({ ...process.env, SUPABASE_URL: `http://127.0.0.1:${PORT}`, SUPABASE_ANON_KEY: ANON_KEY, SUPABASE_PUBLISHABLE_KEY: ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, ...(AI && !process.env.LOVABLE_API_KEY ? { LOVABLE_API_KEY: 'shipholm' } : {}) });
globalThis.Deno ??= { env: { get: (k) => fnEnv()[k], toObject: fnEnv, has: (k) => k in fnEnv() }, serve: serveShim, version: { deno: 'shim' } };
globalThis.__shipholmServe = serveShim;
const SHIM = 'data:text/javascript,' + encodeURIComponent('export const serve = (...a) => globalThis.__shipholmServe(...a); export default serve;');
const bare = (spec) => {                         // https://esm.sh/@supabase/supabase-js@2.45.0 -> @supabase/supabase-js
  const m = /^(?:https:\/\/esm\.sh\/(?:v\d+\/)?|npm:|jsr:)((?:@[^/@?]+\/)?[^/@?]+)(?:@[^/?]+)?(\/[^?]*)?/.exec(spec);
  return m ? m[1] + (m[2] && m[2] !== '/' ? m[2] : '') : null;
};
nodeModule.registerHooks?.({
  resolve(spec, context, next) {
    if (/^https:\/\/deno\.land\/std@[^/]+\/http\/server\.ts$/.test(spec) || spec === 'jsr:@std/http/server') return { url: SHIM, shortCircuit: true };
    const pkg = bare(spec);
    if (pkg) {
      try { return next(pkg, context); } catch { throw new Error(`the edge function imports "${spec}": add the package to package.json (npm install ${pkg.split('/').slice(0, pkg.startsWith('@') ? 2 : 1).join('/')})`); }
    }
    if (/^https?:\/\//.test(spec)) throw new Error(`the edge function imports "${spec}", which this backend cannot fetch: use a package from npm instead`);
    return next(spec, context);
  },
});
async function fn(req, res, url, rawBody) {
  const name = url.pathname.split('/')[3] || '';
  const file = ['index.ts', 'index.js', 'index.mjs'].map((f) => path.join(FUNCTIONS, name, f)).find((f) => /^[\w-]+$/.test(name) && fs.existsSync(f));
  if (!file) return send(res, 404, { code: 'NOT_FOUND', message: `Requested function was not found: ${name}` });
  if (!handlers.has(name)) {
    queue = queue.then(async () => { loading = name; try { await import(pathToFileURL(file).href); } finally { loading = null; } }).catch((e) => { log(`function ${name} could not be loaded:`, e.message); });
    await queue;
  }
  const handler = handlers.get(name);
  if (!handler) return send(res, 500, { code: 'BOOT_ERROR', message: `the function ${name} did not start – see the app's log` });
  const origin = `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`;
  const request = new Request(origin + url.pathname.replace('/functions/v1', '') + url.search, { method: req.method, headers: req.headers,
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : rawBody, duplex: 'half' });
  const out = await handler(request, { remoteAddr: { hostname: req.socket.remoteAddress } });
  const headers = Object.fromEntries(out.headers);
  res.writeHead(out.status, headers);
  if (out.body) for await (const chunk of out.body) res.write(chunk);   // streamed answers (AI) go out as they come
  res.end();
}

// ---------------------------------------------------------------- the data import
// POST /_shipholm/import {"tables": {"auth.users": [...], "students": [...]}} with the admin key:
// rows as Supabase gives them (row_to_json). Safe to run twice; nothing is kept on a failure.
// Times are written the way now() writes them, so old and new rows sort together.
const asTime = (v) => { const d = typeof v === 'string' ? new Date(v) : null; return d && !Number.isNaN(d.getTime()) ? d.toISOString() : v; };
function importData(body) {
  const counts = {}, left = {};
  db.exec('PRAGMA foreign_keys = OFF');
  try {
    tx(() => {
      const triggers = all(SYSTEM, "SELECT name, sql FROM sqlite_master WHERE type = 'trigger'");
      for (const t of triggers) db.exec(`DROP TRIGGER ${q(t.name)}`);
      for (const [name, rows] of Object.entries(body.tables || {})) {
        const users = name === 'auth.users', table = users ? 'auth_users' : name.replace(/^public\./, '');
        const meta = tables()[table]?.cols || {};
        const cols = users ? all(SYSTEM, 'PRAGMA table_info(auth_users)').map((c) => c.name) : Object.keys(meta);
        if (!cols.length) throw new ApiError(400, 'PGRST205', `no table "${table}" here – add it to schema.sql or leave it out of the import`);
        if (!Array.isArray(rows)) throw new ApiError(400, 'PGRST102', `"${name}" must be a list of rows`);
        for (const row of rows) {
          const keep = Object.keys(row).filter((c) => cols.includes(c));
          if (!users) for (const c of Object.keys(row)) if (!cols.includes(c)) (left[name] ||= new Set()).add(c);
          const vals = keep.map((c) => {
            const v = row[c];
            if (v != null && typeof v === 'object') return JSON.stringify(v);
            if (typeof v === 'boolean') return Number(v);
            return (users ? c.endsWith('_at') : meta[c].time) ? asTime(v) : v;
          });
          if (users && keep.includes('email')) vals[keep.indexOf('email')] = String(row.email || '').trim().toLowerCase();
          run(SYSTEM, `INSERT OR REPLACE INTO ${q(table)} (${keep.map(q).join(', ')}) VALUES (${keep.map(() => '?').join(', ')})`, vals);
        }
        counts[name] = rows.length;
      }
      for (const t of triggers) db.exec(t.sql);
      const broken = all(SYSTEM, 'PRAGMA foreign_key_check');
      if (broken.length) throw new ApiError(409, '23503', `the import leaves ${broken.length} rows pointing at rows that are not there (first: ${broken[0].table} -> ${broken[0].parent}) – import the table they point at too`);
    });
  } finally { db.exec('PRAGMA foreign_keys = ON'); }
  const columns_left_out = Object.fromEntries(Object.entries(left).map(([t, c]) => [t, [...c]]));
  return { imported: counts, ...(Object.keys(columns_left_out).length ? { columns_left_out } : {}) };
}
function admin(req, res, url, body) {
  const key = process.env.SHIPHOLM_ADMIN_KEY, got = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')?.[1] || '';
  if (!key || got.length !== key.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(key))) return send(res, 401, { message: 'set SHIPHOLM_ADMIN_KEY on the app and send it as a Bearer token' });
  const count = () => Object.fromEntries(['auth_users', ...userTables()].map((t) => [t === 'auth_users' ? 'auth.users' : t, all(SYSTEM, `SELECT count(*) AS n FROM ${q(t)}`)[0].n]));
  if (url.pathname === '/_shipholm/import' && req.method === 'POST') return send(res, 200, { ...importData(body || {}), rows: count() });
  if (url.pathname === '/_shipholm/status') return send(res, 200, { rows: count(), policies: POLICIES.length, rpc: Object.keys(RPC) });
  return send(res, 404, { message: 'not found' });
}

// ---------------------------------------------------------------- the frontend
// The build holds the address of the Supabase project it was written against. Every such
// address in what is served becomes "this site", so the pages call the backend above – on
// any domain the app has, and with the build exactly as Lovable makes it.
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif',
  ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', txt: 'text/plain; charset=utf-8', xml: 'application/xml', map: 'application/json',
  webmanifest: 'application/manifest+json', mp3: 'audio/mpeg', mp4: 'video/mp4', wasm: 'application/wasm', pdf: 'application/pdf' };
const envFile = (() => { try { return fs.readFileSync(path.join(ROOT, '.env'), 'utf8'); } catch { return ''; } })();
const OLD = [process.env.VITE_SUPABASE_URL, /^VITE_SUPABASE_URL\s*=\s*["']?([^"'\s]+)/m.exec(envFile)?.[1]].filter(Boolean).map((u) => u.replace(/\/$/, ''));
function here(text, ext) {
  for (const old of OLD) {
    if (!text.includes(old)) continue;
    const esc = old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (ext === 'js' || ext === 'mjs') {
      text = text.replace(new RegExp(`(["'])${esc}((?:(?!\\1)[^\\\\\\n])*)\\1`, 'g'), (_, quote, rest) => (rest ? `(location.origin+${quote}${rest}${quote})` : 'location.origin'));
      text = text.replaceAll(old, '${location.origin}');   // what is left is inside a template string
    } else text = text.replaceAll(old, '');
  }
  return text;
}
const files = new Map();
function file(rel) {
  if (files.has(rel)) return files.get(rel);
  const full = path.join(DIST, rel);
  if (!full.startsWith(DIST + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) return null;
  const ext = path.extname(rel).slice(1).toLowerCase();
  let data = fs.readFileSync(full);
  const text = ['html', 'js', 'mjs', 'css', 'json', 'svg', 'txt', 'xml', 'webmanifest'].includes(ext);
  if (['html', 'js', 'mjs'].includes(ext)) data = Buffer.from(here(data.toString('utf8'), ext));
  const entry = { data, gzip: text && data.length > 600 ? zlib.gzipSync(data, { level: 9 }) : null, type: TYPES[ext] || 'application/octet-stream',
    cache: /^assets\//.test(rel) ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (data.length < 4e6) files.set(rel, entry);
  return entry;
}
function page(req, res, url) {
  let rel;
  try { rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html'; } catch { return send(res, 400, 'Bad request', { 'Content-Type': 'text/plain' }); }
  let f = file(rel);
  if (!f && path.extname(rel)) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain' });   // a missing file is not the app
  if (!f) f = file('index.html');
  if (!f) return send(res, 503, 'The frontend is not built: run the build (dist/ is missing).', { 'Content-Type': 'text/plain' });
  const gz = f.gzip && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(200, { 'Content-Type': f.type, 'Cache-Control': f.cache, Vary: 'Accept-Encoding', ...(gz ? { 'Content-Encoding': 'gzip' } : {}) });
  res.end(req.method === 'HEAD' ? undefined : gz ? f.gzip : f.data);
}

// ---------------------------------------------------------------- the server
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS',
  'Access-Control-Expose-Headers': 'Content-Range, X-Total-Count', 'Access-Control-Max-Age': '86400' };
function send(res, status, body, headers = {}) {
  if (res.headersSent) return;
  const text = body == null ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, { ...(body == null ? {} : { 'Content-Type': 'application/json; charset=utf-8' }), ...CORS, ...headers });
  res.end(text);
}
const readBody = (req) => new Promise((resolve, reject) => {
  const chunks = []; let size = 0;
  req.on('data', (c) => { size += c.length; if (size > 20e6) { reject(new ApiError(413, 'PGRST000', 'the request is larger than 20 MB')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => resolve(Buffer.concat(chunks))); req.on('error', reject);
});
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const api = /^\/(auth|rest|functions|storage|realtime)\/v1(\/|$)/.test(p) || p.startsWith('/_shipholm/');
  try {
    if (p === '/healthz') return send(res, 200, { ok: true, tables: userTables().length });
    if (!api) return page(req, res, url);
    if (req.method === 'OPTIONS' && !p.startsWith('/functions/')) return send(res, 204);
    const raw = ['GET', 'HEAD'].includes(req.method) ? Buffer.alloc(0) : await readBody(req);
    if (p.startsWith('/functions/v1/')) return await fn(req, res, url, raw);
    let body = null;
    if (raw.length) { try { body = JSON.parse(raw.toString('utf8')); } catch { throw new ApiError(400, 'PGRST102', 'the body is not JSON'); } }
    if (p.startsWith('/auth/v1')) return await auth(req, res, url, body || {});
    if (p.startsWith('/rest/v1/')) return await rest(req, res, url, body);
    if (p.startsWith('/_shipholm/')) return admin(req, res, url, body);
    return send(res, 404, { code: 'not_supported', message: `${p.split('/')[1]} is not part of this backend (files and live updates did not come along from Supabase)` });
  } catch (e) {
    if (e.auth) return send(res, e.status, e.auth);
    if (e instanceof ApiError) return send(res, e.status, e.body());
    log(`${req.method} ${p}:`, e.stack || e);
    send(res, 500, { code: 'XX000', details: null, hint: null, message: String(e.message || e) });
  }
});
server.listen(PORT, '0.0.0.0', () => log(`listening on ${PORT} – ${userTables().length} tables, ${POLICIES.length} policies, ${Object.keys(RPC).length} functions to call; `
  + `the build's Supabase address ${OLD[0] ? 'is swapped for this site' : 'was not found (.env has no VITE_SUPABASE_URL)'}`));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 8000).unref(); });
