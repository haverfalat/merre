import { contrastTextColor, getRouteColor } from '@/lib/transit/colors';
import { metroLineNumber } from '~/lib/metro-label';
import { ModeIcon } from './ModeIcon';
import { View } from 'react-native';
import { TransitLabel } from '~/components/ui/transit/TransitLabel';
import { fonts, radii } from '~/lib/theme';

export function RouteBadge({
  label,
  mode,
  color,
  size,
  showMetroIcon = true,
}: {
  label?: string | null;
  mode?: string | null;
  color?: string | null;
  size?: 'compact' | 'regular' | 'tiny';
  showMetroIcon?: boolean;
}) {
  const metroNumber = metroLineNumber(label, mode);
  const backgroundColor = getRouteColor(mode, color).primary;
  const ink = contrastTextColor(backgroundColor);
  return (
    <View
      accessible={metroNumber != null}
      accessibilityLabel={metroNumber ? `M${metroNumber}` : undefined}
      style={[
        {
          flexDirection: 'row',
          gap: 3,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radii.badge,
          // A destination must never squeeze a short route identifier into an ellipsis.
          flexShrink: 0,
          maxWidth: 180,
          backgroundColor,
          paddingHorizontal: size === 'tiny' ? 5 : size === 'compact' ? 7 : 8,
          paddingVertical: size === 'tiny' ? 1.5 : size === 'compact' ? 2.5 : 3.5,
          minWidth: size === 'tiny' ? 24 : size === 'compact' ? 30 : 36,
        },
      ]}
    >
      {metroNumber && showMetroIcon && (
        <ModeIcon
          mode="SUBWAY"
          size={size === 'tiny' ? 12 : size === 'compact' ? 14 : 15}
          color={ink}
        />
      )}
      <TransitLabel
        html={metroNumber || label || '?'}
        numberOfLines={1}
        style={{
          fontFamily: fonts.semibold,
          fontVariant: ['tabular-nums'],
          fontSize: size === 'tiny' ? 11.5 : size === 'compact' ? 12.5 : 13.5,
          lineHeight: size === 'tiny' ? 15 : 17,
          letterSpacing: -0.1,
          includeFontPadding: false,
          textAlign: 'center',
          color: ink,
        }}
      />
    </View>
  );
}
