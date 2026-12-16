import { isSwipeDismiss } from './toast-swipe';

const WIDTH = 400;
// 1 is a swipe to the right, -1 to the left.
const DIRECTIONS = [1, -1];

describe.each(DIRECTIONS)('isSwipeDismiss, direction %i', (direction) => {
  const released = (distance: number, velocity: number) =>
    isSwipeDismiss(direction * distance, direction * velocity, WIDTH);

  it('dismisses a toast dragged past the threshold', () => {
    expect(released(130, 0)).toBe(true);
  });

  it('keeps a short slow drag', () => {
    expect(released(100, 200)).toBe(false);
  });

  it('dismisses a short quick fling', () => {
    expect(released(30, 1200)).toBe(true);
  });

  it('keeps a toast flung back to its place', () => {
    expect(released(200, -1200)).toBe(false);
  });
});
