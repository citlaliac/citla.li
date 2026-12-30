import React from 'react';
import { MAX_BOXES_PER_WEEK } from './gymExercises';
import { formatBoxValue } from './gymStats';

/**
 * One exercise with its week of checkboxes. Boxes fill left to right in the
 * order things were done. Goals live on the section, not the exercise.
 * Tapping the name highlights the row as planned for this session.
 *
 * @param {{
 *   exercise: object,
 *   logs: object[],
 *   planned: boolean,
 *   onAdd: (exercise: object) => void,
 *   onOpenLog: (exercise: object, log: object) => void,
 *   onTogglePlan: (exercise: object) => void,
 * }} props
 */
function GymExerciseRow({ exercise, logs, planned, onAdd, onOpenLog, onTogglePlan }) {
  const done = logs.length;
  const boxCount = Math.max(MAX_BOXES_PER_WEEK, done);
  const unit = exercise.track?.unit;
  const rowClass = ['gym-row', done > 0 && 'gym-row--active', planned && 'gym-row--planned']
    .filter(Boolean)
    .join(' ');

  return (
    <li className={rowClass}>
      <div className="gym-row-head">
        <button
          type="button"
          className="gym-row-name gym-row-plan"
          aria-pressed={planned}
          aria-label={`Plan ${exercise.name} for this session`}
          onClick={() => onTogglePlan(exercise)}
        >
          {exercise.name}
        </button>
        <span className="gym-row-count" aria-label={`${done} this week`}>
          {done > 0 ? `${done}×` : ''}
          {unit && <span className="gym-row-unit">{done > 0 ? ` · ${unit}` : unit}</span>}
        </span>
      </div>
      <div className="gym-boxes" role="group" aria-label={`${exercise.name} checkboxes`}>
        {Array.from({ length: boxCount }, (_, i) => {
          const log = logs[i];
          const className = ['gym-box', log && 'gym-box--done', log?.pending && 'gym-box--pending']
            .filter(Boolean)
            .join(' ');
          // Old stretch logs may still have minutes saved. Plain exercises show a check only.
          const valueLabel = exercise.track && log?.value != null ? formatBoxValue(log.value) : '';

          return (
            <button
              key={log ? `log-${log.id}` : `empty-${i}`}
              type="button"
              className={className}
              aria-pressed={Boolean(log)}
              aria-label={
                log
                  ? `${exercise.name} #${i + 1} done${valueLabel ? `, ${valueLabel} ${unit || ''}` : ''}`
                  : `Mark ${exercise.name} done`
              }
              onClick={() => (log ? onOpenLog(exercise, log) : onAdd(exercise))}
            >
              {log && (valueLabel ? <span className="gym-box-value">{valueLabel}</span> : '✓')}
            </button>
          );
        })}
      </div>
    </li>
  );
}

export default GymExerciseRow;
