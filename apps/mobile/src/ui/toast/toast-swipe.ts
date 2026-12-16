// A drag past this share of the screen width dismisses the toast.
const DISMISS_FRACTION = 0.3;
// A fling faster than this (px/s) decides whatever the distance (the number BottomSheet uses).
const FLING_VELOCITY = 800;

// Whether a released sideways drag throws the toast away. Pure (no React Native) so that it is
// unit-tested; a worklet because the gesture calls it on the UI thread.
export function isSwipeDismiss(translationX: number, velocityX: number, width: number): boolean {
  'worklet';
  // Positive: the finger was moving away from the toast's place; negative: back to it.
  const outwardVelocity = velocityX * Math.sign(translationX);
  // Checked first: a fling back means the person changed their mind, however far they dragged.
  if (outwardVelocity < -FLING_VELOCITY) return false;
  if (Math.abs(translationX) > width * DISMISS_FRACTION) return true;
  return outwardVelocity > FLING_VELOCITY;
}
