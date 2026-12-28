import React, { useCallback, useRef, useState } from 'react';
import { GYM_CATEGORIES, validateNewExercise } from './gymExercises';
import GymTimeUnitModal from './GymTimeUnitModal';

const TRACK_OPTIONS = [
  { id: 'none', label: 'None' },
  { id: 'weight', label: 'Weight' },
  { id: 'time', label: 'Time' },
];

/**
 * Add a custom exercise from the bottom of stats.
 * Name, tracking, and category are required. Choosing Time opens a sheet
 * to pick minutes or seconds. The new row appears on This week too.
 *
 * @param {{
 *   exercises: object[],
 *   onAdd: (payload: { name: string, category: string, track: string, unit?: string }) => Promise<object>,
 * }} props
 */
function GymAddExerciseForm({ exercises, onAdd }) {
  const [name, setName] = useState('');
  const [track, setTrack] = useState('none');
  const [timeUnit, setTimeUnit] = useState('');
  const [unitOpen, setUnitOpen] = useState(false);
  const [category, setCategory] = useState(GYM_CATEGORIES[0].id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedName, setSavedName] = useState('');
  // Track to restore if the time sheet is cancelled before a unit is chosen.
  const trackBeforeUnitRef = useRef('none');
  const timeUnitRef = useRef('');
  timeUnitRef.current = timeUnit;

  const clearFeedback = () => {
    setError('');
    setSavedName('');
  };

  const openTimeUnitSheet = () => {
    trackBeforeUnitRef.current = track === 'time' ? trackBeforeUnitRef.current : track;
    setTrack('time');
    setUnitOpen(true);
    clearFeedback();
  };

  const closeTimeUnitSheet = useCallback(() => {
    setUnitOpen(false);
    // Cancel with no unit yet means Time was not actually chosen.
    if (!timeUnitRef.current) setTrack(trackBeforeUnitRef.current);
  }, []);

  const pickTimeUnit = (unit) => {
    setTimeUnit(unit);
    setTrack('time');
    setUnitOpen(false);
    clearFeedback();
  };

  const submit = async (event) => {
    event.preventDefault();
    // Time still needs a unit; reopen the same sheet instead of leaving a dead end.
    if (track === 'time' && !timeUnit) {
      openTimeUnitSheet();
      return;
    }
    const checked = validateNewExercise({ name, category, track, unit: timeUnit }, exercises);
    if (checked.error) {
      setError(checked.error);
      setSavedName('');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const saved = await onAdd({
        name: checked.name,
        category: checked.category,
        track: checked.track,
        unit: checked.unit,
      });
      setName('');
      setTrack('none');
      setTimeUnit('');
      setUnitOpen(false);
      setSavedName(saved.name);
    } catch (err) {
      setError(err?.message || 'Could not add that exercise');
      setSavedName('');
    } finally {
      setSaving(false);
    }
  };

  const timeLabel =
    track === 'time' && timeUnit === 'min'
      ? 'Time · min'
      : track === 'time' && timeUnit === 'sec'
        ? 'Time · sec'
        : 'Time';

  return (
    <section className="gym-add" aria-labelledby="gym-add-title">
      <h2 id="gym-add-title" className="gym-section-title">
        Add exercise
      </h2>
      <p className="gym-add-copy">It shows up on This week in the category you pick.</p>

      <form className="gym-add-form" onSubmit={submit}>
        <label className="gym-add-field gym-add-field--wide">
          <span className="gym-label">Name</span>
          <input
            className="gym-input"
            type="text"
            name="exercise-name"
            value={name}
            maxLength={80}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(event) => {
              setName(event.target.value);
              clearFeedback();
            }}
          />
        </label>

        <fieldset className="gym-add-field">
          <legend className="gym-label">Track</legend>
          <div className="gym-add-track" role="radiogroup" aria-label="What to track">
            {TRACK_OPTIONS.map((option) => (
              <label
                key={option.id}
                className={`gym-add-choice${track === option.id ? ' gym-add-choice--on' : ''}`}
                onClick={() => {
                  // Hidden radios ignore taps; re-tapping Time still needs to reopen the sheet.
                  if (option.id === 'time' && track === 'time') openTimeUnitSheet();
                }}
              >
                <input
                  type="radio"
                  name="exercise-track"
                  value={option.id}
                  checked={track === option.id}
                  onChange={() => {
                    if (option.id === 'time') {
                      openTimeUnitSheet();
                      return;
                    }
                    setTrack(option.id);
                    setTimeUnit('');
                    setUnitOpen(false);
                    clearFeedback();
                  }}
                />
                {option.id === 'time' ? timeLabel : option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="gym-add-field">
          <span className="gym-label">Category</span>
          <select
            className="gym-input gym-add-select"
            name="exercise-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              clearFeedback();
            }}
          >
            {GYM_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        {error && (
          <p className="gym-error gym-add-field--wide" role="alert">
            {error}
          </p>
        )}
        {savedName && !error && (
          <p className="gym-add-saved gym-add-field--wide" role="status">
            Added {savedName}
          </p>
        )}

        <button
          type="submit"
          className="gym-btn gym-btn--primary gym-add-submit"
          disabled={saving}
        >
          {saving ? 'Adding…' : 'Add'}
        </button>
      </form>

      {unitOpen && (
        <GymTimeUnitModal
          selectedUnit={timeUnit}
          onPick={pickTimeUnit}
          onClose={closeTimeUnitSheet}
        />
      )}
    </section>
  );
}

export default GymAddExerciseForm;
