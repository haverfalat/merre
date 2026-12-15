import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ArrowDownUp, Circle, History, MapPin, Search, SlidersHorizontal, Trash2 } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { Button } from '~/components/ui/Button';
import { ListRow } from '~/components/ui/ListRow';
import { Text } from '~/components/ui/Text';
import { DateTimeInput } from '~/components/ui/DateTimeInput';
import { useNow } from '~/hooks/useNow';
import { useTranslation } from '~/hooks/useTranslation';
import type { LocationState } from '~/hooks/useLocation';
import { serviceDate, serviceDayBounds } from '~/lib/transit/time/service-day';
import { controls, fonts, motion, radii, type, useTheme } from '~/lib/theme';
import { feedback } from '~/lib/feedback';
import { usePlannerStore } from '~/store/usePlannerStore';
import { journeyTime, sameEndpoint } from '../model/journey';
import { defaultJourneyPreferences, preferenceCount } from '../model/options';
import { EndpointPicker } from './EndpointPicker';
import { PlannerOptions } from './PlannerOptions';

const TIME_MODES = ['now', 'depart', 'arrive'] as const;

export function PlannerForm({
  loading,
  location,
  onSearch,
}: {
  loading: boolean;
  location: LocationState;
  onSearch?: () => void;
}) {
  const from = usePlannerStore((state) => state.from);
  const to = usePlannerStore((state) => state.to);
  const request = usePlannerStore((state) => state.request);
  const history = usePlannerStore((state) => state.history);
  const loadHistory = usePlannerStore((state) => state.loadHistory);
  const clearHistory = usePlannerStore((state) => state.clearHistory);
  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);
  const [picker, setPicker] = useState<'from' | 'to' | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [preferences, setPreferences] = useState(
    () => request?.preferences ?? defaultJourneyPreferences(),
  );
  const when = usePlannerStore((state) => state.timeMode);
  const setWhen = usePlannerStore((state) => state.setTimeMode);
  const [date, setDate] = useState(() => request?.date ?? serviceDate(Date.now()));
  const [time, setTime] = useState(() => request?.time ?? journeyTime(Date.now()));
  const [segmentWidth, setSegmentWidth] = useState(0);
  const reduced = useReducedMotion();
  const thumbX = useSharedValue(0);

  const activeIdx = TIME_MODES.indexOf(when);
  const itemWidth = segmentWidth > 6 ? (segmentWidth - 6) / TIME_MODES.length : 0;

  useEffect(() => {
    if (itemWidth <= 0) return;
    const target = activeIdx * itemWidth;
    thumbX.set(reduced ? target : withSpring(target, motion.springSnappy));
  }, [activeIdx, itemWidth, reduced, thumbX]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.get() }],
  }));

  const { t, language } = useTranslation();
  const c = useTheme();
  const now = useNow();
  const identical = sameEndpoint(from, to);
  const count = preferenceCount(preferences);

  return (
    <View style={{ gap: 10 }}>
      {/* Origin -> Destination architectural box */}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View
          style={{
            flex: 1,
            borderRadius: radii.card,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.card,
            overflow: 'hidden',
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 21,
              top: 32,
              bottom: 32,
              width: 2,
              backgroundColor: c.border,
            }}
          />
          {(['from', 'to'] as const).map((field) => {
            const point = field === 'from' ? from : to;
            const Icon = field === 'from' ? Circle : MapPin;
            return (
              <ListRow
                key={field}
                onPress={() => setPicker(field)}
                accessibilityLabel={`${t(field === 'from' ? 'planner_from' : 'planner_to')}: ${point?.name || t('planner_choose_place')}`}
                style={{
                  minHeight: 50,
                  paddingHorizontal: 10,
                  borderTopWidth: field === 'to' ? 1 : 0,
                  borderColor: c.border,
                }}
              >
                <View style={{ width: 20, alignItems: 'center', backgroundColor: c.card, paddingVertical: 4 }}>
                  <Icon
                    size={field === 'from' ? 13 : 16}
                    strokeWidth={2.2}
                    color={field === 'from' ? c.brand : c.text}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ ...type.micro, fontSize: 10, color: c.muted }}>
                    {t(field === 'from' ? 'planner_from' : 'planner_to')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 14.5,
                      lineHeight: 20,
                      fontFamily: point ? fonts.semibold : fonts.regular,
                      color: point ? c.text : c.muted,
                    }}
                  >
                    {point?.name || t('planner_choose_place')}
                  </Text>
                </View>
              </ListRow>
            );
          })}
        </View>
        <Button
          icon={ArrowDownUp}
          label={t('planner_swap')}
          size="icon"
          variant="surface"
          onPress={usePlannerStore.getState().swap}
        />
      </View>

      {/* Animated Sliding Segmented Control */}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t('planner_depart_at')}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && w !== segmentWidth) setSegmentWidth(w);
        }}
        style={{
          flexDirection: 'row',
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          padding: 3,
          borderRadius: radii.control,
          position: 'relative',
        }}
      >
        {itemWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 3,
                bottom: 3,
                left: 3,
                width: itemWidth,
                backgroundColor: c.card,
                borderRadius: radii.control - 1,
                borderWidth: 1,
                borderColor: c.border,
              },
              thumbStyle,
            ]}
          />
        )}
        {TIME_MODES.map((option) => {
          const active = when === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              onPress={() => {
                feedback();
                setWhen(option);
              }}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: controls.compact,
                paddingHorizontal: 4,
                paddingVertical: 6,
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 13,
                  lineHeight: 18,
                  textAlign: 'center',
                  fontFamily: active ? fonts.semibold : fonts.medium,
                  color: active ? c.text : c.muted,
                }}
              >
                {t(
                  option === 'now'
                    ? 'planner_now'
                    : option === 'depart'
                      ? 'planner_depart_at'
                      : 'planner_arrive_by',
                )}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {when !== 'now' && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 4,
            borderRadius: radii.control,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
          }}
        >
          <DateTimeInput
            date={date}
            time={time}
            dateLabel={new Intl.DateTimeFormat(language === 'hu' ? 'hu-HU' : 'en-GB', {
              month: 'short',
              day: 'numeric',
              weekday: 'short',
              timeZone: 'UTC',
            }).format(new Date(`${date}T12:00:00Z`))}
            minimum={serviceDayBounds(now, -7).date}
            maximum={serviceDayBounds(now, 365).date}
            onDate={setDate}
            onTime={setTime}
          />
        </View>
      )}

      {identical && (
        <Text accessibilityRole="alert" style={{ color: c.warning, fontSize: 13 }}>
          {t('planner_same_place')}
        </Text>
      )}

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Button
          variant="surface"
          icon={SlidersHorizontal}
          label={`${t('planner_options')}${count ? ` (${count})` : ''}`}
          selected={!!count}
          onPress={() => setOptionsOpen(true)}
          style={{ minHeight: 42 }}
        />
        <Button
          icon={Search}
          label={t(loading ? 'planner_searching' : 'planner_search')}
          variant="primary"
          loading={loading}
          disabled={!from || !to || identical}
          style={{ flex: 1, minHeight: 42 }}
          onPress={() => {
            if (!from || !to || identical) return;
            onSearch?.();
            const nowMs = Date.now();
            usePlannerStore.getState().search({
              from,
              to,
              date: when === 'now' ? serviceDate(nowMs) : date,
              time: when === 'now' ? journeyTime(nowMs) : time,
              arriveBy: when === 'arrive',
              preferences,
            });
          }}
        />
      </View>

      {history.length > 0 && (
        <View style={{ gap: 6, marginTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
            <Text style={{ ...type.micro, color: c.muted }}>{t('planner_recent')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                feedback();
                void clearHistory();
              }}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingVertical: 2,
                paddingHorizontal: 6,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Trash2 size={12} color={c.muted} />
              <Text style={{ fontSize: 12, fontFamily: fonts.medium, color: c.muted }}>
                {t('planner_clear_history')}
              </Text>
            </Pressable>
          </View>
          <View
            style={{
              borderRadius: radii.card,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.card,
              overflow: 'hidden',
            }}
          >
            {history.map((entry, idx) => (
              <ListRow
                key={entry.id}
                onPress={() => {
                  feedback();
                  onSearch?.();
                  const nowMs = Date.now();
                  usePlannerStore.getState().search({
                    from: entry.from,
                    to: entry.to,
                    date: when === 'now' ? serviceDate(nowMs) : date,
                    time: when === 'now' ? journeyTime(nowMs) : time,
                    arriveBy: when === 'arrive',
                    preferences,
                  });
                }}
                style={{
                  minHeight: 46,
                  paddingHorizontal: 10,
                  borderTopWidth: idx > 0 ? 1 : 0,
                  borderColor: c.border,
                }}
              >
                <History size={14} color={c.muted} />
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18, fontFamily: fonts.semibold, color: c.text }}>
                    {entry.from.name} → {entry.to.name}
                  </Text>
                </View>
              </ListRow>
            ))}
          </View>
        </View>
      )}

      {picker && (
        <EndpointPicker field={picker} onClose={() => setPicker(null)} location={location} />
      )}
      {optionsOpen && (
        <PlannerOptions
          value={preferences}
          onApply={setPreferences}
          onClose={() => setOptionsOpen(false)}
        />
      )}
    </View>
  );
}
