import { View, type ViewProps } from 'react-native';
import { radii, useTheme } from '~/lib/theme';

export function Card({
  surface = 'card',
  tone = 'default',
  style,
  ...props
}: ViewProps & {
  surface?: 'card' | 'surface';
  tone?: 'default' | 'warning';
}) {
  const c = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: tone === 'warning' ? c.warningMuted : c[surface],
          borderRadius: radii.card,
        },
        style,
      ]}
    />
  );
}
