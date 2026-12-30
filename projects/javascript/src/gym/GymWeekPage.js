import React, { useCallback, useMemo, useState } from 'react';
import GymExerciseRow from './GymExerciseRow';
import GymValueModal from './GymValueModal';
import { groupExercisesByCategory } from './gymExercises';
import { formatWeekLabel, parseIsoDate } from './gymDates';
import { countSectionsComplete, sectionProgress } from './gymStats';
import { useCurrentWeekStart } from './useCurrentWeekStart';
import { useGymExercises } from './useGymExercises';
import { useGymPlan } from './useGymPlan';
import { useGymWeek } from './useGymWeek';

const EMPTY = [];

/**
 * /gym — this week's checklist. Plain exercises tick on tap; weight/time
 * exercises open the value sheet first. Tapping a filled box undoes a plain
 * tick or reopens the sheet to edit/remove a value. Tapping a name highlights
 * it for this session until it gets done.
 *
 * @param {{ onError: (err: Error) => void }} props
 */
function GymWeekPage({ onError }) {
  const weekStart = useCurrentWeekStart();
  const { logsBySlug, lastValues, loading, addLog, updateLog, removeLog } = useGymWeek(
    weekStart,
    onError,
  );
  const { exercises, exercisesLoading } = useGymExercises(onError);
  const { planned, setPlanned } = useGymPlan(weekStart);
  // { exercise, log? } while the value sheet is open.
  const [sheet, setSheet] = useState(null);
  const busy = loading || exercisesLoading;

  const groups = useMemo(() => groupExercisesByCategory(exercises), [exercises]);
  const sections = countSectionsComplete(groups, logsBySlug);
  const allSectionsDone = sections.total > 0 && sections.complete === sections.total;
  const closeSheet = useCallback(() => setSheet(null), []);

  const handleTogglePlan = (exercise) => setPlanned(exercise.slug, !planned.has(exercise.slug));

  /** Log it and drop its highlight; the highlight comes back if the save fails. */
  const completeExercise = async (exercise, value, unit) => {
    const wasPlanned = planned.has(exercise.slug);
    setPlanned(exercise.slug, false);
    const saved = await addLog(exercise.slug, value, unit);
    if (!saved && wasPlanned) setPlanned(exercise.slug, true);
  };

  const handleAdd = (exercise) => {
    if (exercise.track) setSheet({ exercise });
    else completeExercise(exercise);
  };

  const handleOpenLog = (exercise, log) => {
    // Still saving; it has no server id to edit or delete yet.
    if (log.pending) return;
    if (exercise.track) setSheet({ exercise, log });
    else removeLog(log.id);
  };

  const handleSave = (value) => {
    const { exercise, log } = sheet;
    if (log) updateLog(log.id, value, exercise.track.unit);
    else completeExercise(exercise, value, exercise.track.unit);
    setSheet(null);
  };

  const handleRemove = () => {
    removeLog(sheet.log.id);
    setSheet(null);
  };

  return (
    <>
      <header className="gym-header">
        <div>
          <h1 className="gym-title">This week</h1>
          <p className="gym-sub">
            {formatWeekLabel(parseIsoDate(weekStart))} · resets Sunday night
          </p>
        </div>
        <div
          className={`gym-goal-pill${allSectionsDone ? ' gym-goal-pill--all' : ''}`}
          aria-label={`${sections.complete} of ${sections.total} sections done`}
        >
          {sections.complete}/{sections.total}
          <span className="gym-goal-pill-label">sections</span>
        </div>
      </header>

      <div className={`gym-sections${busy ? ' gym-sections--loading' : ''}`} aria-busy={busy}>
        {groups.map((group) => {
          const progress = sectionProgress(group, logsBySlug);
          return (
            <section key={group.id} className="gym-section" aria-labelledby={`gym-cat-${group.id}`}>
              <div className="gym-section-head">
                <h2 id={`gym-cat-${group.id}`} className="gym-section-title">
                  {group.label}
                </h2>
                {progress.hasGoal && (
                  <span
                    className={`gym-section-check${progress.complete ? ' gym-section-check--done' : ''}`}
                    aria-label={
                      progress.complete
                        ? `${group.label} goal reached, ${progress.done} of ${progress.goal}`
                        : `${progress.done} of ${progress.goal} this week`
                    }
                  >
                    {progress.complete
                      ? `✓ ${progress.done}/${progress.goal}`
                      : `${progress.done}/${progress.goal}`}
                  </span>
                )}
              </div>
              <ul className="gym-rows">
                {group.exercises.map((exercise) => (
                  <GymExerciseRow
                    key={exercise.slug}
                    exercise={exercise}
                    logs={logsBySlug[exercise.slug] || EMPTY}
                    planned={planned.has(exercise.slug)}
                    onAdd={handleAdd}
                    onOpenLog={handleOpenLog}
                    onTogglePlan={handleTogglePlan}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {sheet && (
        <GymValueModal
          exercise={sheet.exercise}
          initialValue={
            sheet.log ? sheet.log.value : (lastValues[sheet.exercise.slug]?.value ?? null)
          }
          isEdit={Boolean(sheet.log)}
          onSave={handleSave}
          onRemove={handleRemove}
          onClose={closeSheet}
        />
      )}
    </>
  );
}

export default GymWeekPage;
