import type { StyleProp, TextStyle } from 'react-native';
import { type, useTheme } from '~/lib/theme';
import { Text } from './Text';
import { useDensity } from './Density';

export function Section({ title, style }: { title: string; style?: StyleProp<TextStyle> }) {
  const c = useTheme();
  const compact = useDensity() === 'compact';
  return (
    <Text
      accessibilityRole="header"
      style={[
        {
          paddingHorizontal: compact ? 12 : 14,
          paddingTop: compact ? 8 : 12,
          paddingBottom: compact ? 4 : 5,
          ...type.micro,
          color: c.muted,
        },
        style,
      ]}
    >
      {title}
    </Text>
  );
}
