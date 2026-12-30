import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gymStore } from './gymApi';
import { addDays, parseIsoDate, toIsoDate } from './gymDates';
import { groupLogsBySlug } from './gymStats';

/**
 * This week's logs plus actions to add, edit, and remove them.
 * Changes apply to the screen immediately and roll back if the save fails.
 *
 * @param {string} weekStart Monday as YYYY-MM-DD.
 * @param {(err: Error) => void} onError Called with any load/save failure.
 */
export function useGymWeek(weekStart, onError) {
  const [logs, setLogs] = useState([]);
  const [lastValues, setLastValues] = useState({});
  const [loading, setLoading] = useState(true);
  const tempIdRef = useRef(-1);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    let cancelled = false;
    const weekEnd = toIsoDate(addDays(parseIsoDate(weekStart), 6));
    setLoading(true);
    Promise.all([gymStore.fetchLogs(weekStart, weekEnd), gymStore.fetchLastValues()])
      .then(([weekLogs, values]) => {
        if (cancelled) return;
        setLogs(weekLogs);
        setLastValues(values);
      })
      .catch((err) => !cancelled && onErrorRef.current?.(err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [weekStart]);

  const logsBySlug = useMemo(() => groupLogsBySlug(logs), [logs]);

  /**
   * Record one completion today. `value`/`unit` only for weight/time exercises.
   * Resolves to true once saved, or false if it failed and was rolled back.
   */
  const addLog = useCallback(async (exerciseSlug, value = null, unit = null) => {
    const optimistic = {
      id: tempIdRef.current--,
      exerciseSlug,
      performedOn: toIsoDate(new Date()),
      value,
      unit,
      pending: true,
    };
    setLogs((prev) => [...prev, optimistic]);
    if (value != null) setLastValues((prev) => ({ ...prev, [exerciseSlug]: { value, unit } }));
    try {
      const saved = await gymStore.addLog({
        exerciseSlug,
        performedOn: optimistic.performedOn,
        value,
        unit,
      });
      setLogs((prev) => prev.map((l) => (l.id === optimistic.id ? saved : l)));
      return true;
    } catch (err) {
      setLogs((prev) => prev.filter((l) => l.id !== optimistic.id));
      onErrorRef.current?.(err);
      return false;
    }
  }, []);

  const updateLog = useCallback(
    async (id, value, unit) => {
      const before = logs.find((l) => l.id === id);
      if (!before) return;
      setLogs((prev) => prev.map((l) => (l.id === id ? { ...l, value, unit } : l)));
      setLastValues((prev) => ({ ...prev, [before.exerciseSlug]: { value, unit } }));
      try {
        const saved = await gymStore.updateLog(id, { value, unit });
        setLogs((prev) => prev.map((l) => (l.id === id ? saved : l)));
      } catch (err) {
        setLogs((prev) => prev.map((l) => (l.id === id ? before : l)));
        onErrorRef.current?.(err);
      }
    },
    [logs]
  );

  const removeLog = useCallback(
    async (id) => {
      const before = logs.find((l) => l.id === id);
      if (!before || before.pending) return;
      setLogs((prev) => prev.filter((l) => l.id !== id));
      try {
        await gymStore.deleteLog(id);
      } catch (err) {
        // Put it back where it was so box order stays stable.
        setLogs((prev) => [...prev, before].sort((a, b) => a.id - b.id));
        onErrorRef.current?.(err);
      }
    },
    [logs]
  );

  return { logsBySlug, lastValues, loading, addLog, updateLog, removeLog };
}
