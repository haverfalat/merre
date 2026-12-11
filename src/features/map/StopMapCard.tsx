import { StopChoiceRow } from './StopChoiceRow';
import { useNow } from '~/hooks/useNow';
import { useStopDetail } from '@/hooks/useStopDetail';
import { useStopRoutes } from '@/hooks/useStopRoutes';
import { useTranslation } from '@/hooks/useTranslation';
import { DEFAULT_SHEET_FRACTION } from '@/lib/mobile-sheet';
import { useMapStore } from '@/store/useMapStore';
import { useUIStore } from '@/store/useUIStore';
import { Calendar, ChevronRight, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTransitPrefetch } from '~/hooks/useTransitPrefetch';
import { Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Easing, FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import { Presence } from '~/components/ui/Presence';
import { Button } from '~/components/ui/Button';
import { Card } from '~/components/ui/Card';
import { ListRow } from '~/components/ui/ListRow';
import { SmoothContent } from '~/components/ui/Motion';
import { SkeletonRows } from '~/components/ui/Skeleton';
import { Text } from '~/components/ui/Text';
import { RouteDestination } from '~/components/ui/transit/RouteDestination';
import { TransitLabel } from '~/components/ui/transit/TransitLabel';
import { feedback } from '~/lib/feedback';
import { controls, elevation, fonts, radii, useTheme } from '~/lib/theme';
import { dismissStopPreview, useStopPreview, type StopBoardTab } from '~/store/useStopPreview';
import { stopPreviewContent, type PreviewTime } from './model/stop-preview';

const enterPopup = FadeInDown.duration(190)
  .easing(Easing.bezier(0.16, 1, 0.3, 1))
  .withInitialValues({ translateY: 8 })
  .reduceMotion(ReduceMotion.System);
const exitPopup = FadeOutDown.duration(130)
  .withTargetValues({ translateY: 6 })
  .reduceMotion(ReduceMotion.System);

interface StopMapCardProps {
  width: number;
  height: number;
  topInset: number;
  bottomInset: number;
  leftInset?: number;
}

export function StopMapCard(props: StopMapCardProps) {
  const stop = useStopPreview((s) => s.stop);
  const point = useStopPreview((s) => s.point);
  return (
    <Presence
      visible={!!stop && !!point}
      preset="popup"
      entering={enterPopup}
      exiting={exitPopup}
      pointerEvents="box-none"
      style={{ position: 'absolute', inset: 0 }}
    >
      {stop && point ? <StopPopup key={stop.id} {...props} stop={stop} point={point} /> : null}
    </Presence>
  );
}

function StopPopup({
  width,
  height,
  topInset,
  bottomInset,
  leftInset = 0,
  stop,
  point,
}: StopMapCardProps & {
  stop: NonNullable<ReturnType<typeof useStopPreview.getState>['stop']>;
  point: { x: number; y: number };
}) {
  const query = useStopDetail(stop?.id ?? null);
  const alternatives = useStopPreview((s) => s.alternatives);
  const prefetch = useTransitPrefetch();
  useEffect(() => {
    for (const candidate of alternatives.slice(0, 6)) prefetch({ kind: 'stop', id: candidate.id });
  }, [alternatives, prefetch]);
  const routeQuery = useStopRoutes(stop?.id ?? null);
  const [choosing, setChoosing] = useState(false);
  const [cardHeight, setCardHeight] = useState(200);
  const c = useTheme();
  const { t } = useTranslation();
  const now = useNow();
  const { routes, rail } = stopPreviewContent(
    query.data,
    routeQuery.data,
    t('unknown_origin'),
    now,
  );
  const { fontScale } = useWindowDimensions();
  const cardWidth = Math.min(420, Math.max(0, width - leftInset - 24));
  const stacked = cardWidth / fontScale < 380;
  const timeWidth =
    (routes.some((route) => route.times.some((time) => (time.minutes ?? 0) > 60)) ? 46 : 38) *
    fontScale;
  const left = Math.max(leftInset + 12, Math.min(width - cardWidth - 12, point.x - cardWidth / 2));
  const top = Math.max(
    topInset + 70,
    Math.min(height - bottomInset - cardHeight - 12, point.y - cardHeight - 14),
  );
  const open = (tab: StopBoardTab) => {
    useStopPreview.setState({ board: { id: stop.id, tab } });
    useMapStore.getState().setSelectedStopId(stop.id);
    useMapStore.getState().setStopRouteFilter(tab === 'timetable' ? [] : null);
    useUIStore.getState().setMobileSheetFraction(DEFAULT_SHEET_FRACTION);
    dismissStopPreview();
  };
  const openTrip = (time: PreviewTime) => {
    if (!time.tripId) {
      open('departures');
      return;
    }
    feedback();
    useMapStore.getState().setSelectedVehicle({
      tripId: time.tripId,
      vehicleId: time.vehicleId,
      serviceDay: time.serviceDay,
      frontDoor: time.frontDoor,
    });
    useMapStore.setState({ previousStopId: stop.id });
    useUIStore.getState().setMobileSheetFraction(DEFAULT_SHEET_FRACTION);
    dismissStopPreview();
  };

  return (
    <View
      {...(Platform.OS === 'web' ? ({ className: 'merre-hud-glide' } as object) : {})}
      style={{ position: 'absolute', left, top, width: cardWidth }}
    >
      <Card
        testID="stop-map-card"
        onLayout={(event) => setCardHeight(event.nativeEvent.layout.height)}
        style={{
          borderRadius: radii.card,
          boxShadow: elevation.panel,
          overflow: 'visible',
        }}
      >
        <ScrollView
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: Math.max(controls.target, height - bottomInset - topInset - 82) }}
          contentContainerStyle={{ padding: 10, gap: 6 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <ListRow
              layout="content"
              accessibilityRole="button"
              accessibilityLabel={stop.name || t('details')}
              onPress={() => open('departures')}
              style={{
                flex: 1,
                paddingVertical: 2,
                minHeight: 30,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <TransitLabel
                html={query.data?.name || stop.name}
                placeName
                numberOfLines={2}
                style={{
                  flex: 1,
                  fontFamily: fonts.semibold,
                  fontSize: 15.5,
                  lineHeight: 20,
                  letterSpacing: -0.2,
                }}
              />
              <ChevronRight size={14} color={c.muted} />
            </ListRow>
            <Button
              size="icon"
              iconSize={16}
              variant="ghost"
              icon={X}
              label={t('close')}
              onPress={dismissStopPreview}
              style={{ width: 30, height: 30, minWidth: 30, minHeight: 30 }}
            />
          </View>
          {alternatives.length > 1 && (
            <Button
              variant="surface"
              size="small"
              label={t('choose_nearby_stop', { count: alternatives.length })}
              accessibilityState={{ expanded: choosing }}
              onPress={() => setChoosing((value) => !value)}
            />
          )}
              {choosing ? (
            <SmoothContent key="stop-choices">
              {alternatives.map((candidate) => (
                <StopChoiceRow
                  key={candidate.id}
                  stop={candidate}
                  selected={candidate.id === stop.id}
                  onSelect={() => {
                    setChoosing(false);
                    useStopPreview.setState({ stop: candidate });
                  }}
                />
              ))}
            </SmoothContent>
          ) : (
            <>
              <View
                style={{
                  borderTopWidth: 1,
                  borderBottomWidth: 1,
                  borderColor: c.border,
                  paddingVertical: 4,
                }}
              >
                <SmoothContent
                  key={query.isLoading && !routes.length ? 'stop-popup-skeleton' : 'stop-popup-routes'}
                  subtle={query.isLoading && !routes.length}
                >
                {query.isLoading && !routes.length ? (
                  <SkeletonRows variant="stop-card" count={3} />
                ) : routes.length ? (
                  <ScrollView
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                    style={{
                      maxHeight: Math.max(84, Math.min(240, (height - topInset - bottomInset) * 0.4)),
                    }}
                    contentContainerStyle={{ gap: 0 }}
                  >
                    {routes.map((route, rowIndex) => (
                      <View
                        key={route.id}
                        style={{
                          flexDirection: stacked ? 'column' : 'row',
                          alignItems: stacked ? 'stretch' : 'center',
                          gap: stacked ? 3 : 8,
                          paddingVertical: 5,
                          borderTopWidth: rowIndex ? 1 : 0,
                          borderColor: c.border,
                        }}
                      >
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${route.label}, ${route.headsign}, ${t('stop_board')}`}
                          onPress={() => open('departures')}
                          style={({ pressed }) => ({
                            flex: stacked ? undefined : 1,
                            minWidth: 0,
                            paddingVertical: 2,
                            borderRadius: radii.control,
                            opacity: pressed ? 0.72 : 1,
                          })}
                        >
                          <RouteDestination
                            leading="mode"
                            size="compact"
                            label={route.label}
                            mode={route.mode}
                            color={route.color}
                            destination={route.headsign}
                            direction={route.direction}
                            lines={2}
                            boarding={route.frontDoor ? 'front-door' : 'none'}
                          />
                        </Pressable>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            paddingLeft: stacked ? 28 : 0,
                            flexShrink: 0,
                          }}
                        >
                          {route.times.length ? (
                            route.times.map((time, index) => {
                              const warm = () => {
                                if (time.tripId) {
                                  prefetch({ kind: 'trip', id: time.tripId, day: time.serviceDay });
                                }
                              };
                              return (
                                <Pressable
                                  key={`${time.tripId ?? index}-${time.epoch ?? index}`}
                                  accessibilityRole="button"
                                  accessibilityLabel={`${route.label}, ${route.headsign}, ${t(time.live ? 'estimated' : 'scheduled')}, ${time.minutes === 0 ? t('now') : time.minutes != null && time.minutes <= 60 ? t(route.direction === 'incoming' ? 'arrival_in' : 'departure_in', { min: time.minutes }) : time.time}`}
                                  onHoverIn={warm}
                                  onPressIn={warm}
                                  onPress={() => openTrip(time)}
                                  hitSlop={4}
                                  style={({ pressed }) => ({
                                    minWidth: timeWidth,
                                    paddingHorizontal: 5,
                                    paddingVertical: 4,
                                    borderRadius: radii.control,
                                    alignItems: stacked ? 'flex-start' : 'flex-end',
                                    justifyContent: 'center',
                                    backgroundColor: pressed ? c.raised : 'transparent',
                                  })}
                                >
                                  <Text
                                    numberOfLines={1}
                                    style={{
                                      textAlign: stacked ? 'left' : 'right',
                                      fontFamily: index === 0 ? fonts.semibold : fonts.medium,
                                      fontSize: index === 0 ? 13.5 : 12.5,
                                      lineHeight: 18,
                                      fontVariant: ['tabular-nums'],
                                      color: index === 0 ? c[time.tone] : c.muted,
                                    }}
                                  >
                                    {time.minutes === 0
                                      ? t('now')
                                      : time.minutes != null && time.minutes <= 60
                                        ? `${time.minutes}′`
                                        : time.time}
                                  </Text>
                                </Pressable>
                              );
                            })
                          ) : (
                            <Text
                              style={{
                                color: c.muted,
                                width: timeWidth,
                                fontFamily: fonts.medium,
                                textAlign: stacked ? 'left' : 'right',
                              }}
                            >
                              —
                            </Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                ) : (
                  <Pressable onPress={() => open('departures')}>
                    <Text style={{ fontSize: 13.5, lineHeight: 20, color: c.secondary, paddingVertical: 8 }}>
                      {t(
                        query.isError || query.isPaused
                          ? 'no_stop_detail'
                          : rail
                            ? 'no_departures_range'
                            : 'no_stop_events_range',
                      )}
                    </Text>
                  </Pressable>
                )}
                </SmoothContent>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Button
                  variant="primary"
                  size="small"
                  label={t(rail ? 'departures' : 'stop_events')}
                  onPress={() => open('departures')}
                  style={{ flex: 1 }}
                />
                {rail && (
                  <Button
                    size="small"
                    label={t('arrivals')}
                    onPress={() => open('arrivals')}
                    style={{ flex: 1 }}
                  />
                )}
                <Button
                  variant="surface"
                  size="small"
                  icon={Calendar}
                  label={t('timetable')}
                  onPress={() => open('timetable')}
                />
              </View>
            </>
          )}
        </ScrollView>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: -6,
            left: Math.max(14, Math.min(cardWidth - 22, point.x - left - 6)),
            width: 12,
            height: 12,
            transform: [{ rotate: '45deg' }],
            backgroundColor: c.card,
          }}
        />
      </Card>
    </View>
  );
}
