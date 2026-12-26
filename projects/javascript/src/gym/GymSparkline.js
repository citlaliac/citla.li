import React from 'react';

const WIDTH = 100;
const HEIGHT = 28;
const PAD = 2;

/**
 * Tiny trend line for a list of numbers (oldest to newest). Renders nothing
 * with fewer than two points. Stretches to its container's width.
 *
 * @param {{ values: number[], label: string }} props
 */
function GymSparkline({ values, label }) {
  if (!values || values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = (WIDTH - PAD * 2) / (values.length - 1);
  // Flat series sit in the middle instead of on the floor.
  const y = (v) =>
    max === min ? HEIGHT / 2 : HEIGHT - PAD - ((v - min) / span) * (HEIGHT - PAD * 2);
  const points = values.map((v, i) => `${(PAD + i * step).toFixed(2)},${y(v).toFixed(2)}`);

  return (
    <svg
      className="gym-spark"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <polyline points={points.join(' ')} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default GymSparkline;
