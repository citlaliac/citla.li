import { act, renderHook } from '@testing-library/react';
import { useGymPlan } from '../useGymPlan';

const WEEK = '2026-12-28';
const NEXT_WEEK = '2027-01-04';

beforeEach(() => localStorage.clear());

test('planning an exercise survives a reload and can be cleared', () => {
  const first = renderHook(() => useGymPlan(WEEK));
  act(() => first.result.current.setPlanned('leg-press', true));
  expect(first.result.current.planned.has('leg-press')).toBe(true);
  first.unmount();

  const second = renderHook(() => useGymPlan(WEEK));
  expect(second.result.current.planned.has('leg-press')).toBe(true);
  act(() => second.result.current.setPlanned('leg-press', false));
  expect(second.result.current.planned.size).toBe(0);
});

test('the plan clears when the week resets', () => {
  const { result, rerender } = renderHook(({ week }) => useGymPlan(week), {
    initialProps: { week: WEEK },
  });
  act(() => result.current.setPlanned('leg-press', true));
  rerender({ week: NEXT_WEEK });
  expect(result.current.planned.size).toBe(0);
});

test('unreadable saved data falls back to an empty plan', () => {
  localStorage.setItem('gym_plan_v1', '{nope');
  const { result } = renderHook(() => useGymPlan(WEEK));
  expect(result.current.planned.size).toBe(0);
});
