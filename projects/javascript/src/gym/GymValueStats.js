import React from 'react';
import GymSparkline from './GymSparkline';
import { formatChange, formatValue } from './gymStats';

/**
 * Weight/time numbers for one exercise over the selected range, plus a trend line.
 *   weight: Latest · Best · Change (first → latest in range)
 *   time:   Total · Average · Longest
 *
 * @param {{ summary: object }} props  Output of summarizeExercise for a tracked exercise.
 */
function GymValueStats({ summary }) {
  const { track, name } = summary.exercise;
  if (!track || summary.latest == null) return null;
  const { unit } = track;

  const metrics =
    track.kind === 'weight'
      ? [
          ['Latest', formatValue(summary.latest, unit)],
          ['Best', formatValue(summary.best, unit)],
          ['Change', summary.change == null ? '—' : formatChange(summary.change, unit)],
        ]
      : [
          ['Total', formatValue(summary.total, unit)],
          ['Average', formatValue(summary.average, unit)],
          ['Longest', formatValue(summary.best, unit)],
        ];

  return (
    <div className="gym-values">
      <dl className="gym-metrics">
        {metrics.map(([label, value]) => (
          <div key={label} className="gym-metric">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <GymSparkline values={summary.values} label={`${name} ${track.kind} trend`} />
    </div>
  );
}

export default GymValueStats;
