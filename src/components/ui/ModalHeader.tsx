import { useTranslation } from '@/hooks/useTranslation';
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { type, useTheme } from '~/lib/theme';
import { Button } from './Button';
import { Text } from './Text';

export function ModalHeader({
  title,
  onClose,
  actions,
}: {
  title: string;
  onClose: () => void;
  actions?: ReactNode;
}) {
  const c = useTheme();
  const { t } = useTranslation();
  return (
    <View
      style={{
        flexDirection: 'row',
        paddingHorizontal: 14,
        paddingVertical: 7,
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        backgroundColor: c.card,
      }}
    >
      <Text accessibilityRole="header" style={{ ...type.heading, fontSize: 18, lineHeight: 23, flex: 1 }}>
        {title}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {actions}
        <Button
          icon={X}
          iconSize={17}
          label={t('close')}
          size="icon"
          variant="ghost"
          onPress={onClose}
          style={{ width: 34, height: 34, minWidth: 34, minHeight: 34 }}
        />
      </View>
    </View>
  );
}
