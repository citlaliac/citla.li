import React, { useEffect, useRef, useState } from 'react';

/**
 * Big, thumb-friendly sheet for entering a weight or time.
 * Slides up from the bottom on phones and centers on desktop.
 *
 * @param {{
 *   exercise: object,              must have `track`
 *   initialValue: number|null,     prefilled number (last time's value or the log being edited)
 *   isEdit: boolean,               editing an existing tick shows "Remove"
 *   onSave: (value: number) => void,
 *   onRemove?: () => void,
 *   onClose: () => void,
 * }} props
 */
function GymValueModal({ exercise, initialValue, isEdit, onSave, onRemove, onClose }) {
  const { kind, unit, step = 1 } = exercise.track;
  const [text, setText] = useState(initialValue != null ? String(initialValue) : '');
  const dialogRef = useRef(null);

  const numeric = Number(text);
  const isValid = text.trim() !== '' && Number.isFinite(numeric) && numeric >= 0;

  // Lock page scroll behind the sheet and close on Escape.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    // Focus the sheet, not the number. Focusing the input pops the phone keypad
    // before the person has chosen to type; tapping the number still opens it.
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const nudge = (direction) => {
    setText((prev) => {
      const base = Number(prev);
      const start = prev.trim() !== '' && Number.isFinite(base) ? base : 0;
      return String(Math.max(0, Math.round((start + direction * step) * 100) / 100));
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isValid) onSave(numeric);
  };

  const titleId = `gym-modal-title-${exercise.slug}`;

  return (
    <div className="gym-modal-backdrop" onClick={onClose}>
      <form
        ref={dialogRef}
        className="gym-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2 id={titleId} className="gym-modal-title">
          {exercise.name}
        </h2>
        <p className="gym-modal-sub">{kind === 'time' ? 'How long?' : 'How much weight?'}</p>

        <div className="gym-modal-input-row">
          <button
            type="button"
            className="gym-modal-step"
            onClick={() => nudge(-1)}
            aria-label={`Minus ${step} ${unit}`}
          >
            −
          </button>
          <label className="gym-modal-field">
            <input
              className="gym-modal-input"
              type="text"
              inputMode="decimal"
              pattern="[0-9]*[.,]?[0-9]*"
              autoComplete="off"
              enterKeyHint="done"
              placeholder="0"
              value={text}
              onChange={(e) => setText(e.target.value.replace(',', '.'))}
              aria-label={`${exercise.name} in ${unit}`}
            />
            <span className="gym-modal-unit">{unit}</span>
          </label>
          <button
            type="button"
            className="gym-modal-step"
            onClick={() => nudge(1)}
            aria-label={`Plus ${step} ${unit}`}
          >
            +
          </button>
        </div>

        <button type="submit" className="gym-btn gym-btn--primary gym-modal-save" disabled={!isValid}>
          {isEdit ? 'Save' : 'Done ✓'}
        </button>
        <div className="gym-modal-secondary">
          {isEdit && onRemove && (
            <button type="button" className="gym-btn gym-btn--danger" onClick={onRemove}>
              Remove
            </button>
          )}
          <button type="button" className="gym-btn gym-btn--ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default GymValueModal;
