import { ScrollView, Pressable, View } from 'react-native';
import { Skeleton } from '~/components/ui/Skeleton';
import { Text } from '~/components/ui/Text';
import { ModeIcon } from '~/components/ui/transit/ModeIcon';
import { useTranslation } from '~/hooks/useTranslation';
import { feedback } from '~/lib/feedback';
import { elevation, fonts, radii, useTheme } from '~/lib/theme';
import { getMapRouteColor } from '~/lib/transit/colors';
import { TRANSIT_MODE_OPTIONS, TRANSIT_MODES } from '~/lib/transit/modes';
import type { Mode } from '~/lib/transit/types/common';
import { useMapStore } from '~/store/useMapStore';
import { useUIStore } from '~/store/useUIStore';

const PRIMARY_MODES: readonly (typeof TRANSIT_MODE_OPTIONS)[number][] = [
  ['SUBWAY', 'subway'],
  ['TRAM', 'tram'],
  ['BUS', 'bus'],
  ['TROLLEYBUS', 'trolleybus'],
  ['RAIL', 'rail'],
  ['SUBURBAN_RAILWAY', 'suburban_railway'],
  ['FERRY', 'ferry'],
];

export function ModeStrip({
  vehicleCount,
  loading,
  online = true,
  hasError = false,
  compact = false,
}: {
  vehicleCount: number;
  loading?: boolean;
  online?: boolean;
  hasError?: boolean;
  compact?: boolean;
}) {
  const c = useTheme();
  const theme = useUIStore((s) => s.theme);
  const selectedModes = useMapStore((s) => s.selectedModes);
  const { t } = useTranslation();

  const allActive = selectedModes.length === TRANSIT_MODES.length;
  const toggleMode = (mode: Mode) => {
    feedback();
    const exists = selectedModes.includes(mode);
    const next = exists
      ? selectedModes.filter((m) => m !== mode)
      : [...selectedModes, mode];
    useMapStore.getState().setSelectedModes(next);
  };

  const resetAll = () => {
    feedback();
    useMapStore.getState().setSelectedModes(allActive ? [] : [...TRANSIT_MODES]);
  };

  return (
    <View
      testID="mode-filter-strip"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.card,
        borderRadius: radii.card,
        boxShadow: elevation.map,
        overflow: 'hidden',
        maxWidth: '100%',
        padding: 3,
        gap: 2,
      }}
    >
      {!compact && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 9,
            height: 30,
            borderRadius: radii.control,
            backgroundColor: c.surface,
          }}
        >
          {loading && vehicleCount === 0 ? (
            <Skeleton width={32} height={11} />
          ) : (
            <Text
              numberOfLines={1}
              style={{
                fontFamily: fonts.semibold,
                fontSize: 12,
                lineHeight: 16,
                fontVariant: ['tabular-nums'],
                color: !online || hasError ? c.warning : c.secondary,
              }}
            >
              {vehicleCount}
            </Text>
          )}
        </View>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('all')}
          accessibilityState={{ selected: allActive }}
          onPress={resetAll}
          style={({ pressed }) => ({
            height: 30,
            paddingHorizontal: 9,
            borderRadius: radii.control,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? c.raised : allActive ? c.brandMuted : 'transparent',
          })}
        >
          <Text
            style={{
              fontFamily: fonts.semibold,
              fontSize: 11,
              letterSpacing: 0.4,
              textTransform: 'uppercase',
              color: allActive ? c.brand : c.muted,
            }}
          >
            {t('all')}
          </Text>
        </Pressable>
        {PRIMARY_MODES.map(([mode, labelKey]) => {
          const active = selectedModes.includes(mode);
          const accent = getMapRouteColor(mode, undefined, theme);
          return (
            <Pressable
              key={mode}
              accessibilityRole="checkbox"
              accessibilityLabel={t(labelKey)}
              accessibilityState={{ checked: active }}
              onPress={() => toggleMode(mode)}
              style={({ pressed }) => ({
                height: 30,
                paddingHorizontal: compact ? 8 : 9,
                borderRadius: radii.control,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: pressed ? c.raised : active ? c.surface : 'transparent',
                opacity: active ? 1 : 0.42,
              })}
            >
              <ModeIcon mode={mode} size={14} color={active ? accent : c.muted} />
              {!compact && (
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: active ? fonts.semibold : fonts.regular,
                    fontSize: 12,
                    lineHeight: 16,
                    color: active ? c.text : c.muted,
                  }}
                >
                  {t(labelKey)}
                </Text>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
