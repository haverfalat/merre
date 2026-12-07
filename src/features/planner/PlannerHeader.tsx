import { Route, X } from 'lucide-react-native';
import { View } from 'react-native';
import { Button } from '~/components/ui/Button';
import { Text } from '~/components/ui/Text';
import { useTranslation } from '~/hooks/useTranslation';
import { elevation, fonts, radii, useTheme } from '~/lib/theme';
import { usePlannerStore } from '~/store/usePlannerStore';

export function PlannerHeader({ docked }: { docked: boolean }) {
  const { t } = useTranslation();
  const c = useTheme();
  return (
    <View
      style={{
        minHeight: 42,
        paddingHorizontal: 12,
        paddingVertical: 5,
        gap: 8,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: docked ? 0 : radii.card,
        backgroundColor: c.card,
        borderBottomWidth: 1,
        borderColor: c.border,
        boxShadow: docked ? 'none' : elevation.map,
      }}
    >
      <Route size={17} color={c.brand} />
      <Text
        accessibilityRole="header"
        style={{
          flex: 1,
          fontFamily: fonts.semibold,
          fontSize: 16,
          lineHeight: 21,
          letterSpacing: -0.2,
        }}
      >
        {t('planner_title')}
      </Text>
      <Button
        icon={X}
        iconSize={17}
        size="icon"
        variant="ghost"
        label={t('close')}
        onPress={usePlannerStore.getState().close}
        style={{ width: 34, height: 34, minWidth: 34, minHeight: 34 }}
      />
    </View>
  );
}
