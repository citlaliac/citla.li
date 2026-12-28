/**
 * Browser-only gym store used when REACT_APP_GYM_DEMO=true.
 * Same method shape as the remote store in gymApi.js, backed by localStorage.
 */

import {
  GYM_EXERCISES,
  mergeExercises,
  slugFromName,
  trackForKind,
  uniqueExerciseSlug,
  validateNewExercise,
} from './gymExercises';

const STORAGE_KEY = 'gym_demo_logs_v1';
const EXERCISES_KEY = 'gym_demo_exercises_v1';

function readLogs() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLogs(logs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
}

function readExercises() {
  try {
    const parsed = JSON.parse(localStorage.getItem(EXERCISES_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeExercises(exercises) {
  localStorage.setItem(EXERCISES_KEY, JSON.stringify(exercises));
}

/** Small delay so loading states are visible like they would be against the real API. */
function later(data) {
  return new Promise((resolve) => setTimeout(() => resolve(data), 120));
}

export const gymLocalStore = {
  login(password) {
    // Demo mirrors the live default passcode so the pad can be tried offline.
    if (password !== '8873') return Promise.reject(new Error('Wrong passcode'));
    return later({ token: 'gym-demo-token' });
  },

  fetchLogs(start, end) {
    const logs = readLogs()
      .filter((l) => l.performedOn >= start && l.performedOn <= end)
      .sort((a, b) => (a.performedOn === b.performedOn ? a.id - b.id : a.performedOn < b.performedOn ? -1 : 1));
    return later(logs);
  },

  fetchLastValues() {
    const lastValues = {};
    for (const log of readLogs().sort((a, b) => a.id - b.id)) {
      if (log.value != null) lastValues[log.exerciseSlug] = { value: log.value, unit: log.unit };
    }
    return later(lastValues);
  },

  addLog({ exerciseSlug, performedOn, value = null, unit = null }) {
    const logs = readLogs();
    const id = logs.reduce((max, l) => Math.max(max, l.id), 0) + 1;
    const log = {
      id,
      exerciseSlug,
      performedOn,
      value,
      unit: value == null ? null : unit,
      createdAt: new Date().toISOString(),
    };
    writeLogs([...logs, log]);
    return later(log);
  },

  updateLog(id, { value, unit }) {
    const logs = readLogs();
    const index = logs.findIndex((l) => l.id === id);
    if (index === -1) return Promise.reject(new Error('Log not found'));
    logs[index] = { ...logs[index], value, unit: unit ?? logs[index].unit };
    writeLogs(logs);
    return later(logs[index]);
  },

  deleteLog(id) {
    writeLogs(readLogs().filter((l) => l.id !== id));
    return later(null);
  },

  fetchExercises() {
    return later(readExercises());
  },

  addExercise(payload) {
    const custom = readExercises();
    const checked = validateNewExercise(payload, mergeExercises(custom));
    if (checked.error) return Promise.reject(new Error(checked.error));
    const taken = new Set([
      ...GYM_EXERCISES.map((exercise) => exercise.slug),
      ...custom.map((exercise) => exercise.slug),
    ]);
    const exercise = {
      slug: uniqueExerciseSlug(slugFromName(checked.name), taken),
      name: checked.name,
      category: checked.category,
    };
    const track = trackForKind(checked.track, checked.unit);
    if (track) exercise.track = track;
    writeExercises([...custom, exercise]);
    return later(exercise);
  },
};
