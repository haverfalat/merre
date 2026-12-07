import { useTranslation } from '@/hooks/useTranslation';
import type { Departure } from '@/lib/stop-departures';
import { formatServiceTime } from '@/lib/transit/time/format';
import { stopTimeKey } from '@/lib/transit/stop-times';
import { contrastTextColor } from '@/lib/transit/colors';
import { cleanTransitLabel, cleanTransitPlaceName } from '@/lib/transit/labels';
import { View, useWindowDimensions } from 'react-native';
import { ListRow } from '~/components/ui/ListRow';
import { Text } from '~/components/ui/Text';
import { metroLineNumber } from '~/lib/metro-label';
import { ModeIcon } from '~/components/ui/transit/ModeIcon';
import { FrontDoorBadge } from '~/components/ui/transit/FrontDoorBadge';
import { FrontDoorNotice } from '~/components/ui/transit/FrontDoorNotice';
import { TransitLabel } from '~/components/ui/transit/TransitLabel';
import { departurePresentation } from '~/features/stops/model/departure-presentation';
import type { timetableHours } from '~/features/stops/model/timetable';
import { controls, fonts, useTheme } from '~/lib/theme';

export function TimetableLegend({ departures }: { departures: Departure[] }) {
  return departures.some((departure) => departure.frontDoor) ? (
    <FrontDoorNotice size="compact" />
  ) : null;
}

export function TimetableHour({
  row,
  now,
  onSelect,
}: {
  row: ReturnType<typeof timetableHours>[number];
  now: number;
  onSelect: (departure: Departure) => void;
}) {
  const c = useTheme();
  const { fontScale } = useWindowDimensions();
  const { t } = useTranslation();
  const isCurrentHour = row.hour === Math.floor(now / 3_600_000);
  return (
    <View
      testID="timetable-hour"
      style={{
        flexDirection: 'row',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderBottomWidth: 1,
        borderColor: c.border,
        backgroundColor: isCurrentHour ? c.brandMuted : 'transparent',
        gap: 6,
      }}
    >
      <Text
        numberOfLines={1}
        style={{
          width: 38 * fontScale,
          flexShrink: 0,
          paddingTop: 6,
          paddingRight: 8,
          borderRightWidth: 1,
          borderColor: c.border,
          textAlign: 'right',
          color: isCurrentHour ? c.brand : c.text,
          fontFamily: fonts.semibold,
          fontSize: 16,
          lineHeight: 20,
          includeFontPadding: false,
          fontVariant: ['tabular-nums'],
        }}
      >
        {formatServiceTime(row.hour * 3600000).split(':')[0]}
      </Text>
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: 4, rowGap: 4 }}>
        {row.departures.map((departure) => {
          const { canceled, epoch, tone } = departurePresentation(departure, now);
          const time = formatServiceTime(epoch! * 1000);
          const label = `${time}, ${cleanTransitLabel(departure.routeLabel)}, ${cleanTransitPlaceName(departure.headsign)}${departure.frontDoor ? `, ${t('front_door_boarding')}` : ''}${canceled ? `, ${t('canceled')}` : ''}`;
          const metroNumber = metroLineNumber(departure.routeLabel, departure.mode);
          const cleanLabel = metroNumber || cleanTransitLabel(departure.routeLabel);
          const cellWidth =
            Math.max(
              48,
              Math.min(116, Math.ceil(cleanLabel.length * 8.5) + (metroNumber ? 26 : 16)),
            ) * fontScale;
          return (
            <ListRow
              layout="content"
              key={`${departure.routeId}|${stopTimeKey(departure)}`}
              testID="timetable-departure"
              accessibilityRole="button"
              accessibilityLabel={label}
              disabled={!departure.trip?.id && !departure.trip?.gtfsId}
              onPress={() => onSelect(departure)}
              style={({ pressed }) => ({
                minWidth: cellWidth,
                maxWidth: '100%',
                minHeight: controls.target,
                paddingHorizontal: 5,
                paddingTop: 6,
                paddingBottom: 6,
                gap: 4,
                borderRadius: 4,
                backgroundColor: pressed ? c.raised : 'transparent',
                alignItems: 'center',
                opacity: canceled ? 0.55 : 1,
                position: 'relative',
              })}
            >
              {departure.frontDoor && (
                <View
                  pointerEvents="none"
                  style={{ position: 'absolute', top: 3, right: 3 }}
                >
                  <FrontDoorBadge size={11} />
                </View>
              )}
              <Text
                testID="timetable-minute"
                style={{
                  fontFamily: fonts.semibold,
                  fontVariant: ['tabular-nums'],
                  fontSize: 16,
                  lineHeight: 20,
                  includeFontPadding: false,
                  color: c[tone],
                  textDecorationLine: canceled ? 'line-through' : 'none',
                }}
              >
                {time.split(':')[1]}
              </Text>
              <View
                testID="timetable-route"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  paddingHorizontal: 5,
                  paddingVertical: 1,
                  borderRadius: 2,
                  backgroundColor: departure.color,
                }}
              >
                {metroNumber && (
                  <ModeIcon
                    mode="SUBWAY"
                    size={12 * fontScale}
                    color={contrastTextColor(departure.color)}
                  />
                )}
                <TransitLabel
                  html={metroNumber || departure.routeLabel}
                  numberOfLines={1}
                  style={{
                    fontFamily: fonts.semibold,
                    fontSize: 12,
                    lineHeight: 16,
                    includeFontPadding: false,
                    color: contrastTextColor(departure.color),
                  }}
                />
              </View>
            </ListRow>
          );
        })}
      </View>
    </View>
  );
}
