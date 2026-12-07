import {
  MIN_SHEET_HEIGHT,
  mobileSheetFraction,
  mobileSheetHeight,
  mobileSheetSnaps,
} from '@/lib/mobile-sheet';
import { useUIStore } from '@/store/useUIStore';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Keyboard, PanResponder } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export function useSheetGesture(height: number, visible = true) {
  const fraction = useUIStore((s) => s.mobileSheetFraction);
  const reduced = useReducedMotion();
  const short = height < 500;
  const snaps = mobileSheetSnaps(short);
  const currentHeight = mobileSheetHeight(height, fraction, short);
  const [animatedHeight] = useState(() => new Animated.Value(currentHeight));
  const [dragStart] = useState(() => ({ height: currentHeight }));

  useEffect(() => {
    // Keep the outgoing drawer at its current height while its exit runs.
    if (!visible) {
      animatedHeight.stopAnimation();
      return;
    }
    if (reduced) {
      animatedHeight.setValue(currentHeight);
      return;
    }
    const animation = Animated.spring(animatedHeight, {
      toValue: currentHeight,
      useNativeDriver: false,
      tension: 120,
      friction: 17,
      overshootClamping: false,
    });
    animation.start();
    return () => animation.stop();
  }, [animatedHeight, currentHeight, reduced, visible]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          Keyboard.dismiss();
          useUIStore.getState().setSearchFocused(false);
          animatedHeight.stopAnimation((value) => {
            dragStart.height = value;
          });
        },
        onPanResponderMove: (_, gesture) =>
          animatedHeight.setValue(
            Math.min(
              height,
              Math.max(
                Math.min(MIN_SHEET_HEIGHT, height),
                Math.min(height * mobileSheetSnaps(short)[2], dragStart.height - gesture.dy),
              ),
            ),
          ),
        onPanResponderRelease: (_, gesture) => {
          const projected = (dragStart.height - gesture.dy - gesture.vy * 110) / height;
          const next = mobileSheetFraction(projected, short);
          useUIStore.getState().setMobileSheetFraction(next);
          const target = mobileSheetHeight(height, next, short);
          if (reduced) {
            animatedHeight.setValue(target);
            return;
          }
          Animated.spring(animatedHeight, {
            toValue: target,
            velocity: Math.max(-8, Math.min(8, -gesture.vy * 2)),
            tension: 125,
            friction: 17,
            useNativeDriver: false,
          }).start();
        },
        onPanResponderTerminate: () =>
          Animated.spring(animatedHeight, {
            toValue: mobileSheetHeight(height, useUIStore.getState().mobileSheetFraction, short),
            tension: 125,
            friction: 17,
            useNativeDriver: false,
          }).start(),
      }),
    [animatedHeight, dragStart, height, short, reduced],
  );

  const toggle = () =>
    useUIStore
      .getState()
      .setMobileSheetFraction(
        fraction >= snaps[2] ? snaps[1] : fraction <= snaps[0] ? snaps[1] : snaps[2],
      );

  return {
    fraction,
    snaps,
    animatedHeight,
    pan,
    toggle,
    adjust: (action: string) =>
      useUIStore.getState().setMobileSheetFraction(action === 'increment' ? snaps[2] : snaps[0]),
  };
}
