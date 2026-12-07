import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { controls, motion, type, useTheme } from '~/lib/theme';
import { Presence } from './Presence';
import { ListRow } from './ListRow';
import { Text } from './Text';
import { useDensity } from './Density';

/** A labeled optional section with smoothly rotating chevron and animated reveal. */
export function Disclosure({
  title,
  children,
  initialOpen = false,
  variant = 'default',
}: {
  title: string;
  children: ReactNode;
  initialOpen?: boolean;
  variant?: 'default' | 'section';
}) {
  const [expanded, setExpanded] = useState(initialOpen);
  const c = useTheme();
  const compact = useDensity() === 'compact';
  const reduced = useReducedMotion();
  const rotation = useSharedValue(initialOpen ? 90 : 0);

  useEffect(() => {
    rotation.set(
      reduced ? (expanded ? 90 : 0) : withTiming(expanded ? 90 : 0, { duration: motion.quick }),
    );
  }, [expanded, reduced, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.get()}deg` }],
  }));

  return (
    <View>
      <ListRow
        style={({ pressed }) => [
          variant === 'section'
            ? {
                minHeight: controls.compact + 4,
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderColor: c.border,
                backgroundColor: pressed ? c.raised : expanded ? c.surface : 'transparent',
              }
            : compact
              ? { minHeight: controls.compact, paddingVertical: 8 }
              : undefined,
        ]}
        accessibilityLabel={title}
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        onPress={() => setExpanded(!expanded)}
      >
        <Text
          style={{
            flex: 1,
            ...(variant === 'section' ? type.micro : type.section),
            color: expanded ? c.text : c.secondary,
            ...(variant === 'section' ? { includeFontPadding: false } : {}),
          }}
        >
          {title}
        </Text>
        <Animated.View style={chevronStyle}>
          <ChevronRight size={16} color={expanded ? c.brand : c.muted} />
        </Animated.View>
      </ListRow>
      <Presence visible={expanded} preset="content">
        {children}
      </Presence>
    </View>
  );
}
