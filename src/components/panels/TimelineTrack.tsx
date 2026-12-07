import { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { ModeCircle } from '~/components/ui/transit/ModeCircle';
import { useTheme } from '~/lib/theme';
import type { TimelinePosition, TimelineVehicle } from './timeline-types';

export function VehicleTimelineMarker({ mode, color }: { mode?: string | null; color: string }) {
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      cancelAnimation(pulse);
      pulse.set(0);
      return;
    }
    pulse.set(0);
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) }),
          withTiming(0, { duration: 0 }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(pulse);
  }, [pulse, reduced]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 0 : (1 - pulse.get()) * 0.45,
    transform: [{ scale: 1 + pulse.get() * 0.7 }],
  }));

  return (
    <View style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: color,
          },
          haloStyle,
        ]}
      />
      <ModeCircle mode={mode} color={color} size={22} iconSize={13} outline="#ffffff" />
    </View>
  );
}

function TrackLine({
  color,
  dashed,
  style,
}: {
  color: string;
  dashed?: boolean;
  style: StyleProp<ViewStyle>;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: 2.5,
          left: 10.75,
          zIndex: 0,
          backgroundColor: dashed ? 'transparent' : color,
        },
        style,
      ]}
    >
      {dashed && (
        <Svg width={2.5} height="100%">
          <Line
            x1={1.25}
            y1={0}
            x2={1.25}
            y2="100%"
            stroke={color}
            strokeWidth={2.5}
            strokeDasharray="3 4"
          />
        </Svg>
      )}
    </View>
  );
}

export function TimelineTrack({
  position,
  color,
  tone,
  vehicle,
  mode,
  dashed = false,
  marker = true,
  previousColor,
  previousDashed,
  markerOffset = 22,
}: {
  position: TimelinePosition;
  color: string;
  tone: 'default' | 'passed' | 'canceled';
  vehicle?: TimelineVehicle;
  mode?: string | null;
  dashed?: boolean;
  marker?: boolean;
  previousColor?: string;
  previousDashed?: boolean;
  markerOffset?: number;
}) {
  const c = useTheme();
  const active = vehicle?.kind === 'at-stop';
  const first = position === 'first' || position === 'only';
  const last = position === 'last' || position === 'only';
  const canceled = tone === 'canceled';
  return (
    <View style={{ width: 24, alignItems: 'center' }}>
      {!marker ? (
        <TrackLine color={color} dashed={dashed} style={{ top: 0, bottom: 0 }} />
      ) : (
        <>
          {!first && (
            <TrackLine
              color={previousColor || color}
              dashed={previousDashed ?? dashed}
              style={{ top: -1, height: markerOffset - (active ? 11 : 6) + 2 }}
            />
          )}
          {!last && (
            <TrackLine
              color={color}
              dashed={dashed}
              style={{ top: markerOffset + (active ? 11 : 6) - 1, bottom: -1 }}
            />
          )}
          <View style={{ position: 'absolute', top: markerOffset - (active ? 11 : 6), zIndex: 1 }}>
            {active ? (
              <VehicleTimelineMarker mode={mode} color={color} />
            ) : (
              <View
                style={{
                  width: first || last ? 12 : 10,
                  height: first || last ? 12 : 10,
                  marginTop: first || last ? 0 : 1,
                  borderRadius: first || last ? 2 : 5,
                  borderWidth: 2,
                  borderColor: canceled ? c.danger : color,
                  backgroundColor: canceled ? c.danger : first || last ? color : c.card,
                }}
              />
            )}
          </View>
        </>
      )}
    </View>
  );
}
