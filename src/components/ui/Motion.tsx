import { useEffect, type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** Silky continuous 360° rotation for active refresh icons. */
export function SpinView({
  spinning,
  children,
  style,
}: {
  spinning: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const angle = useSharedValue(0);

  useEffect(() => {
    if (!spinning || reduced) {
      cancelAnimation(angle);
      angle.set(withTiming(0, { duration: 160 }));
      return;
    }
    angle.set(0);
    angle.set(
      withRepeat(
        withTiming(360, { duration: 820, easing: Easing.linear }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(angle);
  }, [spinning, reduced, angle]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle.get()}deg` }],
  }));

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/**
 * Fluid reveal for content replacing skeletons, switching tabs, or navigating between views.
 * Uses GPU-accelerated CSS animation on Web and Reanimated entering transition on Native.
 */
export function SmoothContent({
  children,
  style,
  subtle = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  subtle?: boolean;
}) {
  const reduced = useReducedMotion();

  if (Platform.OS === 'web') {
    return (
      <View
        {...({ className: reduced ? undefined : 'merre-content-enter' } as object)}
        style={style}
      >
        {children}
      </View>
    );
  }

  return (
    <Animated.View
      entering={
        subtle
          ? FadeIn.duration(200)
              .easing(Easing.bezier(0.16, 1, 0.3, 1))
              .reduceMotion(ReduceMotion.System)
          : FadeInDown.duration(230)
              .easing(Easing.bezier(0.16, 1, 0.3, 1))
              .withInitialValues({ opacity: 0, translateY: 5 })
              .reduceMotion(ReduceMotion.System)
      }
      style={style}
    >
      {children}
    </Animated.View>
  );
}

/** Crisp staggered entrance for list rows and cards (capped stagger so long lists stay instant). */
export function StaggerReveal({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const delay = Math.min(index, 7) * 26;
  return (
    <Animated.View
      entering={FadeInDown.delay(delay)
        .duration(210)
        .easing(Easing.bezier(0.16, 1, 0.3, 1))
        .withInitialValues({ opacity: 0, translateY: 5 })
        .reduceMotion(ReduceMotion.System)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
