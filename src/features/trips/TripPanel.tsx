import { TripContinuation, useTripContinuation } from './components/TripContinuation';
import { AlertCard } from '~/components/ui/transit/AlertCard';
import { parseTransitHeadsign } from '@/lib/transit/headsign';
import { stopTiming } from '@/lib/transit/stop-times';
import { useStopPreview } from '~/store/useStopPreview';
import { useTranslation } from '@/hooks/useTranslation';
import { serviceDate, validCoordinates } from '@/lib/transit';
import { isBkkRoute } from '@/lib/transit/agency';
import { cleanTransitLabel } from '@/lib/transit/labels';
import { formatDuration, formatServiceTime } from '@/lib/transit/time/format';
import { useMapStore } from '@/store/useMapStore';
import { ArrowLeft, Clock, Crosshair, Navigation, Route } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { PanelHeader } from '~/components/panels/PanelHeader';
import { Disclosure } from '~/components/ui/Disclosure';
import { Button } from '~/components/ui/Button';
import { QueryList } from '~/components/ui/QueryList';
import { Section } from '~/components/ui/Section';
import { Skeleton, SkeletonActionStrip } from '~/components/ui/Skeleton';
import { Text } from '~/components/ui/Text';
import { DelayBadge } from '~/components/ui/transit/DelayBadge';
import { FrontDoorNotice } from '~/components/ui/transit/FrontDoorNotice';
import { TripAmenities } from '~/features/trips/components/TripAmenities';
import { TimelineLayers, TripTimelineCell } from '~/features/trips/components/TripTimelineCell';
import { TripTimelineHeader } from '~/features/trips/components/TripTimelineHeader';
import { TripTimelineRow } from '~/features/trips/components/TripTimelineRow';
import { VehicleDetails } from '~/features/trips/components/VehicleDetails';
import { useTripPanel } from '~/features/trips/hooks/useTripPanel';
import { BoardingAction } from '~/features/tickets/components/BoardingAction';
import { fonts, useTheme } from '~/lib/theme';

function StartsInBanner({ departureEpoch }: { departureEpoch: number }) {
  const { t, language } = useTranslation();
  const c = useTheme();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);
  const remaining = Math.ceil(departureEpoch - now / 1000);
  if (remaining <= 0) return null;
  const countdown =
    remaining < 60
      ? `${remaining} ${language === 'hu' ? 'mp' : 's'}`
      : remaining < 3600
        ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
        : formatDuration(Math.ceil(remaining / 60), t);
  const label = t('trip_starts_in', { duration: countdown });
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 7,
        backgroundColor: c.surface,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1, minWidth: 0 }}>
        <Clock size={15} color={c.brand} />
        <Text
          style={{
            color: c.brand,
            fontSize: 14,
            lineHeight: 19,
            fontFamily: fonts.semibold,
            fontVariant: ['tabular-nums'],
          }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          color: c.secondary,
          fontSize: 13.5,
          lineHeight: 18,
          fontFamily: fonts.medium,
          fontVariant: ['tabular-nums'],
        }}
      >
        {formatServiceTime(departureEpoch * 1000)}
      </Text>
    </View>
  );
}

export function TripPanel() {
  const {
    previous,
    camera,
    query,
    trip,
    position,
    delaySeconds,
    departureEpoch,
    route,
    routeId,
    color,
    progress,
    items,
    frontDoor,
    selection,
  } = useTripPanel();
  const continuation = useTripContinuation({
    id: selection?.tripId ?? '',
    day: selection?.serviceDay,
    vehicleId: selection?.vehicleId || position?.vehicleId,
  });
  const previousTrips = useMapStore((state) => state.previousTrips);
  const { t } = useTranslation();
  const c = useTheme();
  const showPlatforms = items.some(({ stop }) => 'platformCode' in stop && !!stop.platformCode?.trim());
  const headsign = parseTransitHeadsign(trip?.tripHeadsign || route?.longName);
  const alerts = [
    ...new Map(
      (trip?.alerts ?? []).map((alert) => [alert.id || alert.alertHash || JSON.stringify(alert), alert]),
    ).values(),
  ];
  const serviceActions = (
    <>
      {trip && <DelayBadge seconds={delaySeconds} />}
      <BoardingAction
        route={route}
        licensePlate={position?.licensePlate}
        tripId={selection?.tripId}
        vehicleId={selection?.vehicleId ?? position?.vehicleId}
        tripName={trip?.tripShortName}
        serviceDay={
          selection?.serviceDay ??
          (trip?.stoptimes?.[0]?.serviceDay != null
            ? serviceDate(trip.stoptimes[0].serviceDay * 1000)
            : undefined)
        }
      />
      {routeId && (
        <Button
          icon={Route}
          variant="surface"
          size="small"
          label={t('view_route')}
          onPress={() => {
            useMapStore.getState().setSelectedRouteId(routeId);
            if (trip?.pattern?.id) useMapStore.getState().setSelectedPatternId(trip.pattern.id);
          }}
        />
      )}
      {position && validCoordinates(position.lon, position.lat) && (
        <Button
          variant="surface"
          size="icon"
          icon={camera === 'heading' ? Navigation : Crosshair}
          selected={camera !== 'free'}
          label={t(
            camera === 'centered'
              ? 'follow_vehicle_heading'
              : camera === 'heading'
                ? 'stop_following_vehicle'
                : 're_center',
          )}
          onPress={() => {
            let fallbackHeading = position.heading;
            if (fallbackHeading == null || !Number.isFinite(fallbackHeading)) {
              const nextStop = items[progress.nextIndex >= 0 ? progress.nextIndex : 0]?.stop;
              if (nextStop && validCoordinates(nextStop.lon, nextStop.lat)) {
                const toRad = (deg: number) => (deg * Math.PI) / 180;
                const dLon = toRad(nextStop.lon! - position.lon!);
                const y = Math.sin(dLon) * Math.cos(toRad(nextStop.lat!));
                const x =
                  Math.cos(toRad(position.lat!)) * Math.sin(toRad(nextStop.lat!)) -
                  Math.sin(toRad(position.lat!)) * Math.cos(toRad(nextStop.lat!)) * Math.cos(dLon);
                fallbackHeading = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
              }
            }
            useMapStore
              .getState()
              .cycleVehicleCamera([position.lon!, position.lat!], fallbackHeading);
          }}
        />
      )}
    </>
  );
  return (
    <View style={{ flex: 1 }}>
      <PanelHeader
        loading={query.isLoading && !trip}
        skeletonHasRoute
        bkk={isBkkRoute(route)}
        boarding={frontDoor ? 'front-door' : 'none'}
        title={headsign.destination || headsign.notices.join(' · ') || t('trip_details')}
        subtitle={[
          headsign.destination ? headsign.notices.join(' · ') : '',
          cleanTransitLabel(trip?.tripShortName),
        ]
          .filter(Boolean)
          .join(' · ')}
        routeLabel={route?.shortName}
        mode={route?.mode}
        color={color}
        headerActions={
          previousTrips.length ? (
            <Button
              size="icon"
              variant="ghost"
              icon={ArrowLeft}
              label={t('back_to_previous_trip')}
              onPress={useMapStore.getState().goBackToTrip}
            />
          ) : previous ? (
            <Button
              size="icon"
              variant="ghost"
              icon={ArrowLeft}
              label={t('back_to_stop')}
              onPress={useMapStore.getState().goBackToStop}
            />
          ) : undefined
        }
      />
      <TimelineLayers.Provider value={progress.between?.afterStopIndex ?? progress.atStopIndex}>
        <QueryList
          loadingVariant="timeline"
          query={query}
          CellRendererComponent={TripTimelineCell}
          removeClippedSubviews={false}
          testID="trip-timeline"
          data={items}
          keyExtractor={(item) => item.key}
          initialNumToRender={18}
          header={
            query.isLoading && !trip ? (
              <>
                <SkeletonActionStrip />
                <View style={{ paddingHorizontal: 14, paddingTop: 14, paddingBottom: 8 }}>
                  <Skeleton width={118} height={11} radius={2} />
                </View>
              </>
            ) : (
              <>
                {trip && departureEpoch != null && <StartsInBanner departureEpoch={departureEpoch} />}
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    backgroundColor: c.surface,
                    borderBottomWidth: 1,
                    borderColor: c.border,
                  }}
                >
                  {serviceActions}
                </View>
                {!!alerts.length && (
                  <Disclosure variant="section" title={t('alerts_count', { count: alerts.length })}>
                    {alerts.map((alert, index) => (
                      <AlertCard key={alert.id || alert.alertHash || index} alert={alert} />
                    ))}
                  </Disclosure>
                )}
                {frontDoor && <FrontDoorNotice />}
                {position && (
                  <Disclosure variant="section" title={t('vehicle_info')}>
                    <VehicleDetails position={position} />
                  </Disclosure>
                )}
                {(trip?.infoServices?.some((service) => service.displayable) ||
                  trip?.serviceDescriptions?.some((description) => cleanTransitLabel(description).trim())) && (
                  <View style={{ paddingVertical: 10, gap: 8, borderBottomWidth: 1, borderColor: c.border }}>
                    <TripAmenities services={trip?.infoServices} />
                    {trip?.serviceDescriptions?.map((description, i) => {
                      const label = cleanTransitLabel(description).trim();
                      return label ? (
                        <Text
                          key={i}
                          style={{ color: c.secondary, paddingHorizontal: 14, fontSize: 13, lineHeight: 18 }}
                        >
                          {t('operating_days')}: {label}
                        </Text>
                      ) : null;
                    })}
                  </View>
                )}
                {trip && (
                  <>
                    <Section
                      title={t('stops')}
                      style={{
                        paddingHorizontal: 12,
                        paddingTop: 10,
                        paddingBottom: 4,
                        includeFontPadding: false,
                      }}
                    />
                    {!!trip.stoptimes?.length && (
                      <TripTimelineHeader mode={route?.mode} showPlatform={showPlatforms} />
                    )}
                  </>
                )}
              </>
            )
          }
          emptyMessage={t(trip ? 'no_stop_info' : 'no_trip_info')}
          renderItem={({ item, index }) => (
            <TripTimelineRow
              showPlatform={showPlatforms}
              item={item}
              index={index}
              items={items}
              progress={progress}
              mode={route?.mode}
              color={color}
              onSelect={() => {
                const id = 'gtfsId' in item.stop ? item.stop.gtfsId || item.stop.id : item.stop.id;
                if (id) {
                  const arrival =
                    item.time &&
                    (stopTiming(item.time, 'arrivals').epoch ??
                      stopTiming(item.time, 'departures').epoch);
                  useStopPreview.setState({
                    board: {
                      id,
                      tab: 'departures',
                      fromVehicle: true,
                      ...(selection ? { vehicle: selection } : {}),
                      ...(arrival != null ? { at: arrival } : {}),
                    },
                  });
                  useMapStore.getState().setSelectedStopId(id);
                  if (validCoordinates(item.stop.lon, item.stop.lat))
                    useMapStore.getState().flyTo([item.stop.lon!, item.stop.lat!], 15);
                }
              }}
            />
          )}
          ListFooterComponent={
            <>
              <TripContinuation continuation={continuation} />
              {trip?.route?.agency?.name ? (
                <Text style={{ padding: 14, color: c.muted, fontSize: 12.5, lineHeight: 18 }}>
                  {trip.route.agency.name}
                </Text>
              ) : (
                <View style={{ height: 16 }} />
              )}
            </>
          }
        />
      </TimelineLayers.Provider>
    </View>
  );
}
