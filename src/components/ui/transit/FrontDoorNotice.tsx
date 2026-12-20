import { useTranslation } from '@/hooks/useTranslation';
import { View } from 'react-native';
import { type, useTheme } from '~/lib/theme';
import { Text } from '../Text';
import { FrontDoorBadge } from './FrontDoorBadge';

export function FrontDoorNotice({ size = 'regular' }: { size?: 'regular' | 'compact' }) {
  const { t } = useTranslation();
  const c = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: size === 'compact' ? 6 : 8,
        backgroundColor: size === 'compact' ? 'transparent' : c.surface,
        borderBottomWidth: size === 'compact' ? 0 : 1,
        borderColor: c.border,
      }}
    >
      <FrontDoorBadge size={16} />
      <Text
        style={{
          ...type.meta,
          color: size === 'compact' ? c.secondary : c.success,
        }}
      >
        {t('front_door_boarding')}
      </Text>
    </View>
  );
}
