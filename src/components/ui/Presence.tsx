import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInUp,
  FadeOut,
  FadeOutDown,
  FadeOutLeft,
  FadeOutUp,
  ReduceMotion,
} from 'react-native-reanimated';
import type { PresenceProps } from './Presence.types';

type PresencePreset = NonNullable<PresenceProps['preset']>;

const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
const easeIn = Easing.bezier(0.4, 0, 1, 1);

const PRESET_ENTER: Record<PresencePreset, ReturnType<typeof FadeIn.reduceMotion>> = {
  fade: FadeIn.duration(200).easing(easeOut).reduceMotion(ReduceMotion.System),
  content: FadeInDown.duration(220)
    .easing(easeOut)
    .withInitialValues({ opacity: 0, translateY: 6 })
    .reduceMotion(ReduceMotion.System),
  sidebar: FadeInLeft.duration(250)
    .easing(easeOut)
    .withInitialValues({ opacity: 0, translateX: -20 })
    .reduceMotion(ReduceMotion.System),
  dropdown: FadeInUp.duration(200)
    .easing(easeOut)
    .withInitialValues({ opacity: 0, translateY: -8 })
    .reduceMotion(ReduceMotion.System),
  popup: FadeInDown.duration(200)
    .easing(easeOut)
    .withInitialValues({ opacity: 0, translateY: 8 })
    .reduceMotion(ReduceMotion.System),
  sheet: FadeInDown.duration(260)
    .easing(easeOut)
    .withInitialValues({ opacity: 1, translateY: 280 })
    .reduceMotion(ReduceMotion.System),
};

const PRESET_EXIT: Record<PresencePreset, ReturnType<typeof FadeOut.reduceMotion>> = {
  fade: FadeOut.duration(140).easing(easeIn).reduceMotion(ReduceMotion.System),
  content: FadeOut.duration(120).easing(easeIn).reduceMotion(ReduceMotion.System),
  sidebar: FadeOutLeft.duration(160)
    .easing(easeIn)
    .withTargetValues({ opacity: 0, translateX: -18 })
    .reduceMotion(ReduceMotion.System),
  dropdown: FadeOutUp.duration(140)
    .easing(easeIn)
    .withTargetValues({ opacity: 0, translateY: -6 })
    .reduceMotion(ReduceMotion.System),
  popup: FadeOutDown.duration(140)
    .easing(easeIn)
    .withTargetValues({ opacity: 0, translateY: 6 })
    .reduceMotion(ReduceMotion.System),
  sheet: FadeOutDown.duration(180)
    .easing(easeIn)
    .withTargetValues({ opacity: 1, translateY: 280 })
    .reduceMotion(ReduceMotion.System),
};

export function Presence({
  visible,
  preset = 'fade',
  entering,
  exiting,
  ...props
}: PresenceProps) {
  if (!visible) return null;
  return (
    <Animated.View
      entering={entering ?? PRESET_ENTER[preset]}
      exiting={exiting ?? PRESET_EXIT[preset]}
      {...props}
    />
  );
}
