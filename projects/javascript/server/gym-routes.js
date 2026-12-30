/**
 * Gym tracker API for local dev. Mirrors production gym-api.php.
 *
 *   POST   /api/gym/auth/login        { password, rememberDays }
 *   GET    /api/gym/logs?start=&end=  logs with performed_on in [start, end]
 *   POST   /api/gym/logs              { exerciseSlug, performedOn, value?, unit? }
 *   PATCH  /api/gym/logs/:id          { value, unit? }
 *   DELETE /api/gym/logs/:id
 *   GET    /api/gym/last-values       most recent weight/time per exercise
 *   GET    /api/gym/exercises         exercises added from the stats page
 *   POST   /api/gym/exercises         { name, category, track: none|weight|time }
 */
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const MAX_RANGE_DAYS = 370;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

let tablesReady = false;

function jsonOk(res, data = {}) {
  res.json({ success: true, ...data });
}

function jsonError(res, message, status = 400) {
  res.status(status).json({ success: false, error: message });
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function ensureGymTables(connection) {
  if (tablesReady) return;
  const sql = fs.readFileSync(path.join(__dirname, 'schema-gym.sql'), 'utf8');
  const statements = sql
    .split(';')
    .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
    .filter(Boolean);
  for (const stmt of statements) {
    await connection.query(stmt);
  }
  tablesReady = true;
}

/** Keep in sync with GYM_DEFAULT_PASSCODE in gym-db.php. */
const GYM_DEFAULT_PASSCODE = '8873';

/** Gym passcode. GYM_* env wins; otherwise the default. Finance password is not accepted. */
async function verifyAdminPassword(password) {
  const hash = process.env.GYM_ADMIN_PASSWORD_HASH;
  if (hash) return bcrypt.compare(password, hash);
  const plain = process.env.GYM_ADMIN_PASSWORD || GYM_DEFAULT_PASSCODE;
  return password === plain;
}

async function authenticate(connection, req) {
  const match = (req.headers.authorization || '').match(/^Bearer\s+(\S+)$/i);
  if (!match) return false;
  const [rows] = await connection.execute(
    'SELECT id FROM gym_sessions WHERE token_hash = ? AND expires_at > NOW() LIMIT 1',
    [hashToken(match[1])]
  );
  return rows.length > 0;
}

function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

function isValidSlug(value) {
  return typeof value === 'string' && /^[a-z0-9-]{1,48}$/.test(value);
}

/** @returns {{ value: number|null, error?: string }} */
function parseValue(raw) {
  if (raw === null || raw === undefined || raw === '') return { value: null };
  const num = Number(raw);
  if (!Number.isFinite(num)) return { value: null, error: 'Value must be a number' };
  if (num < 0 || num > 99999) return { value: null, error: 'Value is out of range' };
  return { value: Math.round(num * 100) / 100 };
}

function parseUnit(raw) {
  const unit = String(raw ?? '').trim();
  return unit ? unit.slice(0, 8) : null;
}

/** mysql2 returns DATE as a local-midnight Date; format with local parts to avoid a UTC day shift. */
function toIsoDate(value) {
  if (!(value instanceof Date)) return String(value).slice(0, 10);
  const m = String(value.getMonth() + 1).padStart(2, '0');
  const d = String(value.getDate()).padStart(2, '0');
  return `${value.getFullYear()}-${m}-${d}`;
}

/** Keep in sync with GYM_CATEGORIES in gymExercises.js. */
const GYM_CATEGORY_IDS = ['warmup', 'cardio', 'lower', 'upper', 'core', 'classes', 'recovery'];

/** Keep in sync with GYM_EXERCISES so a new name or slug cannot collide with a built-in. */
const GYM_BUILTIN_EXERCISES = [
  { slug: 'walk-warm-up', name: 'Walk warm-up' },
  { slug: 'bike', name: 'Bike' },
  { slug: 'arm-bike', name: 'Arm bike' },
  { slug: 'stretch', name: 'Stretch' },
  { slug: 'long-walk', name: 'Long walk' },
  { slug: 'run', name: 'Run' },
  { slug: 'long-bike', name: 'Long bike' },
  { slug: 'leg-extension', name: 'Leg extension' },
  { slug: 'leg-press', name: 'Leg press' },
  { slug: 'hip-abduction', name: 'Hip abduction' },
  { slug: 'hip-adduction', name: 'Hip adduction' },
  { slug: 'hip-thrust', name: 'Hip thrusts' },
  { slug: 'heel-raise', name: 'Heel raises' },
  { slug: 'shoulder-press', name: 'Shoulder press' },
  { slug: 'row-pull', name: 'Row pulls' },
  { slug: 'ab-crunch-machine', name: 'Ab crunch machine' },
  { slug: 'plank', name: 'Plank' },
  { slug: 'hollow-hold', name: 'Hollow hold' },
  { slug: 'scapular-punch', name: 'Scapular punch stabilizers' },
  // Renamed; slugs keep their old wording so past logs still match.
  { slug: 'dead-hang', name: 'Full Hanging L-sit' },
  { slug: 'hanging-l-sit', name: 'Forearm Sits' },
  { slug: 'scapular-pull-up', name: 'Scapular pull-ups' },
  { slug: 'yoga', name: 'Yoga' },
  { slug: 'flying-trapeze', name: 'Flying trapeze' },
  { slug: 'theragun', name: 'Theragun' },
  { slug: 'boots', name: 'Boots' },
  { slug: 'shake-plate', name: 'Shake plate' },
  { slug: 'sauna-steam', name: 'Sauna / steam' },
];

function normalizeExerciseName(name) {
  return String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugFromName(name) {
  const slug = normalizeExerciseName(name)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'exercise';
}

function customExerciseFromRow(row) {
  const exercise = {
    slug: row.slug,
    name: row.name,
    category: row.category,
  };
  if (row.track_kind === 'weight' || row.track_kind === 'time') {
    exercise.track = {
      kind: row.track_kind,
      unit: row.unit,
      step: Number(row.step),
    };
  }
  return exercise;
}

async function listCustomExercises(connection) {
  const [rows] = await connection.execute(
    `SELECT slug, name, category, track_kind, unit, step
     FROM gym_custom_exercises ORDER BY id ASC`
  );
  return rows.map(customExerciseFromRow);
}

async function customSlugTaken(connection, slug) {
  const [rows] = await connection.execute(
    'SELECT id FROM gym_custom_exercises WHERE slug = ? LIMIT 1',
    [slug]
  );
  return rows.length > 0;
}

async function uniqueCustomSlug(connection, base) {
  const reserved = new Set(GYM_BUILTIN_EXERCISES.map((exercise) => exercise.slug));
  let candidate = base;
  let n = 2;
  while (reserved.has(candidate) || (await customSlugTaken(connection, candidate))) {
    const suffix = `-${n}`;
    candidate = `${base.slice(0, 48 - suffix.length)}${suffix}`;
    n += 1;
    if (n > 1000) return null;
  }
  return candidate;
}

async function exerciseNameTaken(connection, name) {
  const needle = name.toLowerCase();
  if (GYM_BUILTIN_EXERCISES.some((exercise) => exercise.name.toLowerCase() === needle)) return true;
  const [rows] = await connection.execute('SELECT name FROM gym_custom_exercises');
  return rows.some((row) => String(row.name).toLowerCase() === needle);
}

function logFromRow(row) {
  return {
    id: Number(row.id),
    exerciseSlug: row.exercise_slug,
    performedOn: toIsoDate(row.performed_on),
    value: row.value != null ? Number(row.value) : null,
    unit: row.unit,
    createdAt: row.created_at,
  };
}

async function fetchLog(connection, id) {
  const [rows] = await connection.execute(
    'SELECT id, exercise_slug, performed_on, value, unit, created_at FROM gym_logs WHERE id = ?',
    [id]
  );
  return rows.length ? logFromRow(rows[0]) : null;
}

function registerGymRoutes(app, getConnection) {
  const router = express.Router();

  // Open one connection per request and close it once the response is sent.
  router.use(async (req, res, next) => {
    let connection;
    try {
      connection = await getConnection();
      await ensureGymTables(connection);
      req.gymDb = connection;
      res.on('finish', () => connection.end().catch(() => {}));
      next();
    } catch (err) {
      if (connection) await connection.end().catch(() => {});
      jsonError(res, err.message || 'Gym DB error', 500);
    }
  });

  router.post('/auth/login', async (req, res) => {
    try {
      const password = String(req.body?.password || '');
      if (!password) return jsonError(res, 'Password is required');
      if (!(await verifyAdminPassword(password))) return jsonError(res, 'Invalid password', 401);
      const days = Math.max(1, Math.min(365, Number(req.body?.rememberDays) || 90));
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + days * MS_PER_DAY);
      await req.gymDb.execute('INSERT INTO gym_sessions (token_hash, expires_at) VALUES (?, ?)', [
        hashToken(token),
        expiresAt,
      ]);
      return jsonOk(res, { token, expiresAt, days });
    } catch (err) {
      return jsonError(res, err.message || 'Login failed', 500);
    }
  });

  // Everything below requires a valid session.
  router.use(async (req, res, next) => {
    try {
      if (!(await authenticate(req.gymDb, req))) return jsonError(res, 'Not authenticated', 401);
      return next();
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  router.get('/logs', async (req, res) => {
    try {
      const { start, end } = req.query;
      if (!isIsoDate(start) || !isIsoDate(end) || start > end) {
        return jsonError(res, 'start and end must be YYYY-MM-DD with start <= end');
      }
      const days = (new Date(end) - new Date(start)) / MS_PER_DAY;
      if (days > MAX_RANGE_DAYS) return jsonError(res, 'Range is too long');
      const [rows] = await req.gymDb.execute(
        `SELECT id, exercise_slug, performed_on, value, unit, created_at
         FROM gym_logs WHERE performed_on BETWEEN ? AND ?
         ORDER BY performed_on ASC, id ASC`,
        [start, end]
      );
      return jsonOk(res, { logs: rows.map(logFromRow) });
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  router.post('/logs', async (req, res) => {
    try {
      const { exerciseSlug, performedOn } = req.body || {};
      if (!isValidSlug(exerciseSlug)) return jsonError(res, 'exerciseSlug is invalid');
      if (!isIsoDate(performedOn)) return jsonError(res, 'performedOn must be YYYY-MM-DD');
      const { value, error } = parseValue(req.body?.value);
      if (error) return jsonError(res, error);
      const unit = value === null ? null : parseUnit(req.body?.unit);
      const [result] = await req.gymDb.execute(
        'INSERT INTO gym_logs (exercise_slug, performed_on, value, unit) VALUES (?, ?, ?, ?)',
        [exerciseSlug, performedOn, value, unit]
      );
      return jsonOk(res, { log: await fetchLog(req.gymDb, result.insertId) });
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  router.patch('/logs/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { value, error } = parseValue(req.body?.value);
      if (error) return jsonError(res, error);
      const unit = value === null ? null : parseUnit(req.body?.unit);
      await req.gymDb.execute('UPDATE gym_logs SET value = ?, unit = COALESCE(?, unit) WHERE id = ?', [
        value,
        unit,
        id,
      ]);
      const log = await fetchLog(req.gymDb, id);
      if (!log) return jsonError(res, 'Log not found', 404);
      return jsonOk(res, { log });
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  router.delete('/logs/:id', async (req, res) => {
    try {
      await req.gymDb.execute('DELETE FROM gym_logs WHERE id = ?', [Number(req.params.id)]);
      return jsonOk(res);
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  router.get('/exercises', async (req, res) => {
    try {
      return jsonOk(res, { exercises: await listCustomExercises(req.gymDb) });
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  // Weight is stored as pounds. Time is minutes or seconds. Both use a step of 5.
  router.post('/exercises', async (req, res) => {
    try {
      const name = normalizeExerciseName(req.body?.name);
      const category = String(req.body?.category || '');
      const track = String(req.body?.track || '');
      const timeUnit = String(req.body?.unit || '');
      if (!name) return jsonError(res, 'Enter a name');
      if (name.length > 80) return jsonError(res, 'Name is too long');
      if (!GYM_CATEGORY_IDS.includes(category)) return jsonError(res, 'Pick a category');
      if (!['none', 'weight', 'time'].includes(track)) {
        return jsonError(res, 'Pick weight, time, or none');
      }
      if (track === 'time' && !['min', 'sec'].includes(timeUnit)) {
        return jsonError(res, 'Pick minutes or seconds');
      }
      if (await exerciseNameTaken(req.gymDb, name)) {
        return jsonError(res, 'That exercise is already on the list');
      }
      const slug = await uniqueCustomSlug(req.gymDb, slugFromName(name));
      if (!slug) return jsonError(res, 'Could not make a unique id for that name');
      const trackKind = track === 'none' ? '' : track;
      const unit = track === 'weight' ? 'lb' : track === 'time' ? timeUnit : '';
      const step = track === 'none' ? 0 : 5;
      await req.gymDb.execute(
        `INSERT INTO gym_custom_exercises (slug, name, category, track_kind, unit, step)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [slug, name, category, trackKind, unit, step]
      );
      const exercise = { slug, name, category };
      if (trackKind) exercise.track = { kind: trackKind, unit, step };
      return jsonOk(res, { exercise });
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  router.get('/last-values', async (req, res) => {
    try {
      const [rows] = await req.gymDb.execute(
        `SELECT l.exercise_slug, l.value, l.unit
         FROM gym_logs l
         JOIN (
           SELECT exercise_slug, MAX(id) AS max_id
           FROM gym_logs WHERE value IS NOT NULL
           GROUP BY exercise_slug
         ) latest ON latest.max_id = l.id`
      );
      const lastValues = {};
      for (const row of rows) {
        lastValues[row.exercise_slug] = { value: Number(row.value), unit: row.unit };
      }
      return jsonOk(res, { lastValues });
    } catch (err) {
      return jsonError(res, err.message, 500);
    }
  });

  app.use('/api/gym', router);
}

module.exports = { registerGymRoutes };
