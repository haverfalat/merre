import { View } from 'react-native';
import { ArrowRight, ChevronRight, Footprints } from 'lucide-react-native';
import { ListRow } from '~/components/ui/ListRow';
import { Text } from '~/components/ui/Text';
import { RouteBadge } from '~/components/ui/transit/RouteBadge';
import { ModeIcon } from '~/components/ui/transit/ModeIcon';
import { useTranslation } from '~/hooks/useTranslation';
import type { Journey } from '~/lib/transit/types/plan';
import { fonts, radii, type, useTheme } from '~/lib/theme';
import { dayOffset, journeyDuration, journeyTime, journeyTransferLabel } from '../model/journey';

export function JourneyCard({
  journey,
  selected,
  fastest,
  onPress,
}: {
  journey: Journey;
  selected: boolean;
  fastest: boolean;
  onPress(): void;
}) {
  const { t } = useTranslation();
  const c = useTheme();
  const nextDay = dayOffset(journey.startTime, journey.endTime);
  const canceled = journey.legs.some((leg) => leg.canceled);
  return (
    <ListRow
      layout="content"
      onPress={onPress}
      accessibilityState={{ selected }}
      accessibilityLabel={`${journeyTime(journey.startTime)} - ${journeyTime(journey.endTime)}, ${journeyDuration(journey.duration, t)}, ${journeyTransferLabel(journey, t)}`}
      style={({ pressed }) => ({
        paddingVertical: 10,
        paddingHorizontal: 12,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: selected ? c.brand : c.border,
        borderRadius: radii.card,
        backgroundColor: pressed ? c.raised : selected ? c.surface : c.card,
        gap: 8,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Text style={type.time}>{journeyTime(journey.startTime)}</Text>
          <ArrowRight size={14} color={c.muted} />
          <Text style={type.time}>{journeyTime(journey.endTime)}</Text>
          {!!nextDay && (
            <Text style={{ fontSize: 12, fontFamily: fonts.medium, color: c.muted }}>+{nextDay}</Text>
          )}
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: radii.badge,
              backgroundColor: fastest ? c.brandMuted : c.surface,
              borderWidth: 1,
              borderColor: fastest ? `${c.brand}45` : c.border,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.semibold,
                fontSize: 13,
                lineHeight: 17,
                fontVariant: ['tabular-nums'],
                color: fastest ? c.brand : c.text,
              }}
            >
              {journeyDuration(journey.duration, t)}
            </Text>
          </View>
          {fastest && (
            <Text style={{ ...type.micro, fontSize: 9.5, color: c.brand }}>
              {t('planner_fastest')}
            </Text>
          )}
        </View>
      </View>

      {/* Leg badges chain */}
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        {journey.legs.map((leg, index) => (
          <View key={leg.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {index > 0 && <ChevronRight size={11} color={c.muted} />}
            {leg.transit ? (
              <>
                <ModeIcon mode={leg.mode} size={13} color={c.secondary} />
                <RouteBadge
                  label={leg.routeName || leg.tripName}
                  mode={leg.mode}
                  color={leg.routeColor}
                  size="compact"
                />
              </>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Footprints size={13} color={c.muted} />
                <Text style={{ fontSize: 12.5, lineHeight: 18, fontFamily: fonts.medium, color: c.muted }}>
                  {journeyDuration(leg.duration, t)}
                </Text>
              </View>
            )}
          </View>
        ))}
      </View>

      {/* Proportional multi-color timeline bar */}
      <View style={{ flexDirection: 'row', height: 5, gap: 3, alignItems: 'center' }}>
        {journey.legs.map((leg) => (
          <View
            key={leg.id}
            style={{
              flex: Math.max(leg.duration, 60),
              minWidth: 6,
              height: leg.transit ? 5 : 2,
              borderRadius: 1,
              backgroundColor: leg.transit ? leg.routeColor : c.border,
            }}
          />
        ))}
      </View>

      {/* Metadata footer */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          paddingTop: 2,
          borderTopWidth: 1,
          borderColor: c.border,
        }}
      >
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: c.secondary }}>
          {journeyTransferLabel(journey, t)}
        </Text>
        {journey.walkTime > 0 && (
          <Text style={{ fontSize: 12.5, lineHeight: 18, color: c.muted }}>
            · {t('planner_walk_total', { duration: journeyDuration(journey.walkTime, t) })}
          </Text>
        )}
        <View style={{ flex: 1 }} />
        <ChevronRight size={15} color={selected ? c.brand : c.muted} />
      </View>

      {canceled && (
        <Text style={{ color: c.danger, fontSize: 12.5, fontFamily: fonts.medium }}>
          {t('planner_canceled')}
        </Text>
      )}
      {journey.legs.some((leg) => leg.departureDelay >= 60) && (
        <Text style={{ color: c.warning, fontSize: 12.5, fontFamily: fonts.medium }}>
          {t('planner_delays')}
        </Text>
      )}
    </ListRow>
  );
}
