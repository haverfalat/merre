import { View, useWindowDimensions } from 'react-native';
import { useTranslation } from '~/hooks/useTranslation';
import { fonts, radii, useTheme } from '~/lib/theme';
import { platformColumnWidth } from '~/lib/transit-table';
import { Text } from '../Text';

export function PlatformCell({ value, color }: { value?: string | null; color?: string }) {
  const { fontScale } = useWindowDimensions();
  const { t } = useTranslation();
  const c = useTheme();
  const platform = value?.trim();
  return (
    <View
      testID="platform-cell"
      style={{
        width: platformColumnWidth(fontScale),
        flexShrink: 0,
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 2,
      }}
    >
      {platform ? (
        <View
          style={{
            minWidth: 26,
            paddingHorizontal: 5,
            paddingVertical: 2,
            borderRadius: radii.badge,
            borderWidth: 1,
            borderColor: color ? `${color}55` : c.border,
            backgroundColor: c.surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            accessibilityLabel={`${t('platform')} ${platform}`}
            style={{
              fontFamily: fonts.semibold,
              fontSize: 12.5,
              lineHeight: 17,
              fontVariant: ['tabular-nums'],
              textAlign: 'center',
              color: color ?? c.text,
            }}
          >
            {platform}
          </Text>
        </View>
      ) : (
        <Text
          accessibilityLabel={`${t('platform')} —`}
          style={{
            fontFamily: fonts.medium,
            fontSize: 13,
            lineHeight: 18,
            textAlign: 'center',
            color: c.muted,
          }}
        >
          —
        </Text>
      )}
    </View>
  );
}
