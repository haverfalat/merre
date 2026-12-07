import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { feedback } from '~/lib/feedback';
import { fonts, motion, stroke, useTheme } from '~/lib/theme';
import { Text } from './Text';

export function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
  edgeToEdge = false,
}: {
  edgeToEdge?: boolean;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const [containerWidth, setContainerWidth] = useState(0);
  const pad = edgeToEdge ? 0 : 12;
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const segmentWidth =
    containerWidth > 0 && options.length > 0 ? (containerWidth - pad * 2) / options.length : 0;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    const targetX = pad + activeIndex * segmentWidth;
    if (segmentWidth <= 0) return;
    if (reduced) {
      indicatorX.set(targetX);
    } else {
      indicatorX.set(withSpring(targetX, motion.springSnappy));
    }
  }, [activeIndex, indicatorX, pad, reduced, segmentWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
  }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && w !== containerWidth) setContainerWidth(w);
      }}
      style={{
        flexDirection: 'row',
        paddingHorizontal: pad,
        backgroundColor: c.card,
        borderBottomWidth: stroke.separator,
        borderColor: c.border,
        position: 'relative',
      }}
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: active }}
            aria-selected={active}
            onPress={() => {
              feedback();
              onChange(option.value);
            }}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 36,
              borderRadius: 0,
              paddingHorizontal: 6,
              paddingVertical: 5,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? c.surface : 'transparent',
            })}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 13,
                lineHeight: 18,
                textAlign: 'center',
                letterSpacing: 0.1,
                fontFamily: active ? fonts.semibold : fonts.medium,
                color: active ? c.text : c.muted,
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
      {segmentWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              bottom: 0,
              left: 0,
              width: segmentWidth,
              height: 2,
              backgroundColor: c.brand,
            },
            indicatorStyle,
          ]}
        />
      )}
    </View>
  );
}
