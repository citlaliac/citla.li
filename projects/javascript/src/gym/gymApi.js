/**
 * Gym data access. Pages import `gymStore` and never care whether it talks to
 * the server or to localStorage (demo mode).
 */

import { gymApiUrl, isGymDemo } from './gymConfig';
import { gymLocalStore } from './gymLocalStore';

const TOKEN_KEY = 'gym_auth_token';

/** Thrown on 401 so the layout can drop the stale token and show the login screen. */
export class GymAuthError extends Error {
  constructor(message = 'Please sign in again') {
    super(message);
    this.name = 'GymAuthError';
  }
}

export function getGymToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setGymToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode / quota: the session just won't persist */
  }
}

async function request(url, options = {}) {
  const token = getGymToken();
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.includes('auth')) throw new GymAuthError();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

const gymRemoteStore = {
  login(password, rememberDays) {
    return request(gymApiUrl('auth', { action: 'login' }), {
      method: 'POST',
      body: JSON.stringify({ password, rememberDays }),
    });
  },

  fetchLogs(start, end) {
    return request(gymApiUrl('logs', { query: { start, end } })).then((d) => d.logs);
  },

  fetchLastValues() {
    return request(gymApiUrl('last-values')).then((d) => d.lastValues || {});
  },

  addLog(payload) {
    return request(gymApiUrl('logs'), { method: 'POST', body: JSON.stringify(payload) }).then(
      (d) => d.log
    );
  },

  updateLog(id, payload) {
    return request(gymApiUrl('logs', { id }), {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }).then((d) => d.log);
  },

  deleteLog(id) {
    return request(gymApiUrl('logs', { id }), { method: 'DELETE' }).then(() => null);
  },

  fetchExercises() {
    return request(gymApiUrl('exercises')).then((d) => d.exercises || []);
  },

  addExercise(payload) {
    return request(gymApiUrl('exercises'), {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((d) => d.exercise);
  },
};

export const gymStore = isGymDemo ? gymLocalStore : gymRemoteStore;
