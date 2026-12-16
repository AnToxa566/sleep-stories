import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text } from '../typography/typography';
import { colors, radii, typeSizes } from '../../theme/tokens';
import { Icon, type IconName } from '../icons/icons';
import { TOAST_DURATION_MS, useToastStore, type Toast, type ToastKind } from './toast-store';
import { isSwipeDismiss } from './toast-swipe';

type Props = {
  // Distance from the bottom edge of the host (the screen, which ends at the bottom bar) to the toast.
  bottomOffset: number;
};

const ICONS: Record<Exclude<ToastKind, 'plain'>, { icon: IconName; color: string; fill: string }> =
  {
    create: { icon: 'circleDashed', color: colors.muted, fill: colors.toastIconMuted },
    replace: { icon: 'refresh', color: colors.textSoft, fill: colors.toastIconSoft },
    remove: { icon: 'close', color: colors.accent, fill: colors.toastIconAccent },
    suggestStarted: { icon: 'circleDashed', color: colors.accent, fill: colors.toastIconAccent },
    suggestDone: { icon: 'check', color: colors.accent, fill: colors.toastIconAccent },
    suggestFailed: { icon: 'alert', color: colors.accent, fill: colors.toastIconAccent },
    success: { icon: 'check', color: colors.accent, fill: colors.toastIconAccent },
    alert: { icon: 'alert', color: colors.accent, fill: colors.toastIconAccent },
  };

// The fade-out of a hidden toast; a swiped card leaves the screen in the same time.
const FADE_OUT_MS = 250;
// The swipe starts after this many px sideways.
const SWIPE_ACTIVATION = 10;

// Mount once, as the last child of a full-screen container (the screen root). Shows the
// current toast above the bottom bar and hides it after TOAST_DURATION_MS or on a sideways
// swipe. It takes touches only while a toast is visible and only on the toast's own
// rectangle: the swipe needs them, and a faded toast stays mounted, so it must not block what
// is under it. The timer is a JS timer: fine here, a toast that outlives a backgrounded app is
// harmless. It does not run while a finger is on the toast and starts over after the release.
export function ToastHost({ bottomOffset }: Props) {
  const current = useToastStore((state) => state.current);
  const hide = useToastStore((state) => state.hide);
  const progress = useRef(new Animated.Value(0)).current;
  // The last toast stays rendered while it fades out.
  const shown = useRef<Toast | null>(null);
  if (current) shown.current = current;
  // The id of the toast under a finger. An id, not a flag: a toast replaced in mid-drag must
  // not leave the new one paused.
  const [heldId, setHeldId] = useState<number | null>(null);
  const release = useCallback((releasedId: number) => {
    setHeldId((held) => (held === releasedId ? null : held));
  }, []);

  const id = current?.id;
  // Apart from the timer, so that a release does not replay the entrance.
  useEffect(() => {
    if (id === undefined) {
      Animated.timing(progress, {
        toValue: 0,
        duration: FADE_OUT_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [id, progress]);

  useEffect(() => {
    if (id === undefined || heldId === id) return;
    const timer = setTimeout(() => hide(id), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [id, heldId, hide]);

  const toast = shown.current;
  if (!toast) return null;

  return (
    <Animated.View
      pointerEvents={current ? 'box-none' : 'none'}
      accessibilityLiveRegion="polite"
      style={[
        styles.place,
        {
          bottom: bottomOffset,
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
          ],
        },
      ]}
    >
      {/* Keyed by id: a new toast starts in its place with a fresh gesture. */}
      <ToastCard
        key={toast.id}
        toast={toast}
        onHold={setHeldId}
        onRelease={release}
        onDismiss={hide}
      />
    </Animated.View>
  );
}

type CardProps = {
  toast: Toast;
  onHold: (id: number) => void;
  onRelease: (id: number) => void;
  onDismiss: (id: number) => void;
};

// The card that follows the finger. The host above owns its place, fade and timer.
function ToastCard({ toast, onHold, onRelease, onDismiss }: CardProps) {
  const { width } = useWindowDimensions();
  const translateX = useSharedValue(0);
  const { id } = toast;
  const style = toast.kind === 'plain' ? null : ICONS[toast.kind];

  const swipe = useMemo(
    () =>
      Gesture.Pan()
        // Sideways only.
        .activeOffsetX([-SWIPE_ACTIVATION, SWIPE_ACTIVATION])
        // Runs on touch down, before the drag is recognised: a resting finger pauses the timer.
        .onBegin(() => {
          'worklet';
          scheduleOnRN(onHold, id);
        })
        .onUpdate((event) => {
          'worklet';
          translateX.value = event.translationX;
        })
        .onEnd((event, success) => {
          'worklet';
          if (success && isSwipeDismiss(event.translationX, event.velocityX, width)) {
            translateX.value = withTiming(Math.sign(event.translationX) * width, {
              duration: FADE_OUT_MS,
              easing: ReanimatedEasing.out(ReanimatedEasing.quad),
            });
            // At once, not after the slide: the fade runs alongside it.
            scheduleOnRN(onDismiss, id);
          } else {
            translateX.value = withSpring(0, { damping: 24, stiffness: 280 });
          }
        })
        // Every end of a touch, a tap and a cancel included.
        .onFinalize(() => {
          'worklet';
          scheduleOnRN(onRelease, id);
        }),
    [id, width, translateX, onHold, onRelease, onDismiss],
  );

  const swipeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.value }] }));

  return (
    <GestureDetector gesture={swipe}>
      <Reanimated.View style={[styles.card, swipeStyle]}>
        {style ? (
          <View style={[styles.iconCircle, { backgroundColor: style.fill }]}>
            <Icon name={style.icon} size={20} color={style.color} />
          </View>
        ) : null}
        <View style={styles.texts}>
          {toast.label !== '' ? <Text style={styles.label}>{toast.label}</Text> : null}
          {toast.title ? <Text style={styles.title}>{toast.title}</Text> : null}
        </View>
      </Reanimated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    left: 24,
    right: 24,
    // Keeps the toast above its siblings: the elevation is on the card inside.
    zIndex: 1,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: colors.toast,
    borderWidth: 1,
    borderColor: colors.hairline,
    // Android draws the shadow with elevation; iOS uses the shadow props.
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 12 },
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radii.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, minWidth: 0, gap: 3, paddingRight: 8 },
  label: { color: colors.muted, fontSize: typeSizes.caption },
  title: { color: colors.textSoft, fontSize: typeSizes.body },
});
