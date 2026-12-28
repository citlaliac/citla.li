import { useCallback, useEffect, useRef, useState } from 'react';
import { gymStore } from './gymApi';
import { mergeExercises } from './gymExercises';

/**
 * Built-in exercises plus any added from the stats page.
 * Both the week list and stats read this so a new exercise shows up in both.
 *
 * @param {(err: Error) => void} onError
 */
export function useGymExercises(onError) {
  const [custom, setCustom] = useState([]);
  const [loading, setLoading] = useState(true);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    gymStore
      .fetchExercises()
      .then((exercises) => !cancelled && setCustom(exercises))
      .catch((err) => !cancelled && onErrorRef.current?.(err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const addExercise = useCallback(async (payload) => {
    const saved = await gymStore.addExercise(payload);
    setCustom((prev) => [...prev, saved]);
    return saved;
  }, []);

  return {
    exercises: mergeExercises(custom),
    exercisesLoading: loading,
    addExercise,
  };
}
