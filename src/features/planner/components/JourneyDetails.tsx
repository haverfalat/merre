import { View } from 'react-native';
import { ArrowLeft, Footprints, Navigation, AlertTriangle } from 'lucide-react-native';
import { Button } from '~/components/ui/Button';
import { Text } from '~/components/ui/Text';
import { useTranslation } from '~/hooks/useTranslation';
import { fonts, radii, type, useTheme } from '~/lib/theme';
import type { Journey } from '~/lib/transit/types/plan';
import { usePlannerStore } from '~/store/usePlannerStore';
import { dayOffset, journeyDuration, journeyTime, journeyTransferLabel } from '../model/journey';
import { JourneyLegTimeline } from './JourneyLegTimeline';
import { JourneyTimelineStop } from './JourneyTimelineStop';

export function JourneyDetails({ journey }: { journey: Journey }) {
  const { t } = useTranslation();
  const c = useTheme();
  const last = journey.legs[journey.legs.length - 1];
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Button
          icon={ArrowLeft}
          label={t('planner_all_journeys')}
          variant="surface"
          size="small"
          onPress={usePlannerStore.getState().showResults}
        />
        <Button
          icon={Navigation}
          variant="surface"
          size="small"
          label={t('planner_show_journey')}
          onPress={usePlannerStore.getState().fitJourney}
        />
      </View>

      {/* Split Swiss Timetable Departure / Arrival Readout */}
      <View
        style={{
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: radii.card,
          overflow: 'hidden',
        }}
      >
        <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: c.border }}>
          <View style={{ flex: 1, padding: 12, gap: 4, borderRightWidth: 1, borderColor: c.border }}>
            <Text style={{ ...type.micro, fontSize: 10, color: c.muted }}>{t('departure')}</Text>
            <Text style={{ ...type.time, fontSize: 24, lineHeight: 30 }}>
              {journeyTime(journey.startTime)}
            </Text>
          </View>
          <View style={{ flex: 1, padding: 12, gap: 4 }}>
            <Text style={{ ...type.micro, fontSize: 10, color: c.muted }}>{t('planner_arrival')}</Text>
            <Text style={{ ...type.time, fontSize: 24, lineHeight: 30 }}>
              {journeyTime(journey.endTime)}
              {dayOffset(journey.startTime, journey.endTime) > 0
                ? ` +${dayOffset(journey.startTime, journey.endTime)}`
                : ''}
            </Text>
          </View>
        </View>
        <View style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 4, backgroundColor: c.card }}>
          <Text style={{ fontSize: 13.5, fontFamily: fonts.semibold, color: c.text }}>
            {journeyDuration(journey.duration, t)} · {journeyTransferLabel(journey, t)}
          </Text>
          <Text style={{ fontSize: 13, lineHeight: 19, color: c.secondary }}>
            {journey.legs[0].from.name} → {last.to.name}
          </Text>
        </View>
      </View>

      {journey.trackClosure && (
        <View
          style={{
            padding: 10,
            borderRadius: radii.control,
            backgroundColor: c.warningMuted,
            borderLeftWidth: 3,
            borderLeftColor: c.warning,
            flexDirection: 'row',
            gap: 8,
            alignItems: 'flex-start',
          }}
        >
          <AlertTriangle size={15} color={c.warning} />
          <Text style={{ flex: 1, color: c.warning, fontSize: 13, lineHeight: 18 }}>
            {t('planner_track_works')}
          </Text>
        </View>
      )}

      <View style={{ marginHorizontal: -10 }}>
        {journey.legs.map((leg, index) => (
          <JourneyLegTimeline
            key={leg.id}
            leg={leg}
            index={index}
            previous={journey.legs[index - 1]}
            next={journey.legs[index + 1]}
            startTime={journey.startTime}
          />
        ))}
        <JourneyTimelineStop
          leg={last}
          index={journey.legs.length - 1}
          startTime={journey.startTime}
          last
        />
      </View>

      {journey.walkTime > 0 && (
        <View
          style={{
            flexDirection: 'row',
            gap: 8,
            alignItems: 'center',
            padding: 10,
            backgroundColor: c.surface,
            borderRadius: radii.control,
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <Footprints size={15} color={c.muted} />
          <Text style={{ fontSize: 13.5, lineHeight: 19, color: c.secondary }}>
            {t('planner_walk_total', { duration: journeyDuration(journey.walkTime, t) })}
          </Text>
        </View>
      )}
      {journey.legs.some((leg) => leg.from.platform || leg.to.platform) && (
        <Text style={{ color: c.muted, fontSize: 12.5, lineHeight: 18 }}>
          {t('planner_platform_note')}
        </Text>
      )}
    </View>
  );
}
