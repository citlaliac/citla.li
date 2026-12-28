import React, { useEffect, useMemo, useState } from 'react';
import GymAddExerciseForm from './GymAddExerciseForm';
import { gymStore } from './gymApi';
import { groupExercisesByCategory } from './gymExercises';
import { RANGE_KINDS, getRange, parseIsoDate, shiftAnchor } from './gymDates';
import GymValueStats from './GymValueStats';
import { summarizeLogs, summarizeSection } from './gymStats';
import { useGymExercises } from './useGymExercises';

const KIND_LABELS = { week: 'Week', month: 'Month', year: 'Year' };

/** Week: "4 / 6 ✓"; month/year: "4.2 a week · goal 6"; no goal: just the count. */
function sectionSummaryLine(section, kind) {
  if (kind === 'week') {
    if (!section.goal) return `${section.count}`;
    return `${section.count} / ${section.goal}${section.count >= section.goal ? ' ✓' : ''}`;
  }
  const perWeek = `${section.perWeek.toFixed(1)} a week`;
  return section.goal ? `${perWeek} · goal ${section.goal}` : `${section.count} total`;
}

/**
 * /gym/stats — how much of each exercise across a week, month, or year.
 * Charts can slot in later; this keeps to plain numbers and goal bars.
 *
 * @param {{ onError: (err: Error) => void, onSignOut: () => void }} props
 */
function GymStatsPage({ onError, onSignOut }) {
  const [kind, setKind] = useState('week');
  const [anchor, setAnchor] = useState(() => new Date());
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const { exercises, exercisesLoading, addExercise } = useGymExercises(onError);

  const range = useMemo(() => getRange(kind, anchor), [kind, anchor]);
  const isCurrentOrFuture = parseIsoDate(range.end) >= new Date(new Date().toDateString());
  const busy = loading || exercisesLoading;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    gymStore
      .fetchLogs(range.start, range.end)
      .then((data) => !cancelled && setLogs(data))
      .catch((err) => !cancelled && onError(err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [range.start, range.end, onError]);

  const summaries = useMemo(() => summarizeLogs(exercises, logs, range), [exercises, logs, range]);
  const groups = useMemo(() => groupExercisesByCategory(exercises), [exercises]);

  const changeKind = (nextKind) => {
    setKind(nextKind);
    setAnchor(new Date());
  };

  return (
    <>
      <header className="gym-header">
        <div>
          <h1 className="gym-title">Stats</h1>
          <p className="gym-sub">
            {logs.length} {logs.length === 1 ? 'session' : 'sessions'} logged
          </p>
        </div>
      </header>

      <div className="gym-segment" role="tablist" aria-label="Time range">
        {RANGE_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={kind === k}
            className={`gym-segment-btn${kind === k ? ' gym-segment-btn--active' : ''}`}
            onClick={() => changeKind(k)}
          >
            {KIND_LABELS[k]}
          </button>
        ))}
      </div>

      <div className="gym-range-nav">
        <button
          type="button"
          className="gym-range-arrow"
          onClick={() => setAnchor((a) => shiftAnchor(kind, a, -1))}
          aria-label={`Previous ${kind}`}
        >
          ‹
        </button>
        <span className="gym-range-label">{range.label}</span>
        <button
          type="button"
          className="gym-range-arrow"
          onClick={() => setAnchor((a) => shiftAnchor(kind, a, 1))}
          disabled={isCurrentOrFuture}
          aria-label={`Next ${kind}`}
        >
          ›
        </button>
      </div>

      <div className={`gym-sections${busy ? ' gym-sections--loading' : ''}`} aria-busy={busy}>
        {groups.map((group) => {
          const section = summarizeSection(group, summaries, range);
          // Exercise bars are relative to the most-done exercise in the section.
          const maxCount = Math.max(1, ...group.exercises.map((e) => summaries[e.slug].count));
          return (
            <section
              key={group.id}
              className="gym-section"
              aria-labelledby={`gym-stat-${group.id}`}
            >
              <div className="gym-section-head">
                <h2 id={`gym-stat-${group.id}`} className="gym-section-title">
                  {group.label}
                </h2>
                <span className="gym-section-summary">{sectionSummaryLine(section, kind)}</span>
              </div>
              {section.goal > 0 && (
                <div className="gym-bar gym-bar--section" aria-hidden="true">
                  <div
                    className="gym-bar-fill"
                    style={{ width: `${Math.round(section.goalPct * 100)}%` }}
                  />
                </div>
              )}
              <ul className="gym-rows">
                {group.exercises.map((exercise) => {
                  const s = summaries[exercise.slug];
                  return (
                    <li key={exercise.slug} className="gym-stat">
                      <div className="gym-row-head">
                        <span className="gym-row-name">{exercise.name}</span>
                        <span className="gym-stat-count">
                          {s.count}×
                          {kind !== 'week' && s.count > 0 && (
                            <span className="gym-stat-rate"> · {s.perWeek.toFixed(1)}/wk</span>
                          )}
                        </span>
                      </div>
                      {s.count > 0 && (
                        <div className="gym-bar" aria-hidden="true">
                          <div
                            className="gym-bar-fill gym-bar-fill--soft"
                            style={{ width: `${Math.round((s.count / maxCount) * 100)}%` }}
                          />
                        </div>
                      )}
                      <GymValueStats summary={s} />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <GymAddExerciseForm exercises={exercises} onAdd={addExercise} />

      <button type="button" className="gym-btn gym-btn--ghost gym-signout" onClick={onSignOut}>
        Sign out
      </button>
    </>
  );
}

export default GymStatsPage;
