import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';
import { AppState } from 'react-native';
import { configureRuntime } from '~/lib/runtime';
import { getTransit } from '~/lib/transit/service';
import { TRANSIT_MODES } from '~/lib/transit/modes';
import { activeStopIndex, serviceDate, validCoordinates } from '~/lib/transit';
import { stopTiming } from '~/lib/transit/stop-times';
import { formatServiceTime } from '~/lib/transit/time/format';
import { distanceMeters } from '~/lib/tickets/boarding';
import { cleanTransitPlaceName } from '~/lib/transit/labels';
import { getRouteColor, contrastTextColor } from '~/lib/transit/colors';
import { getDelayFromVehiclePosition } from '~/lib/transit/delay';
import { t } from '~/i18n/dict';
import type { VehiclePosition } from '~/lib/transit/types/vehicle';
import type { RideDisplay } from './activity.ios';

const task = 'merre-ride-detection';
const stateKey = 'ride-detection-state';
const RIDE_STALE_MS = 180_000;
const CANDIDATE_TTL_MS = 90_000;
const MIN_OBSERVE_INTERVAL_MS = 4_500;

// Silent background tracking (no persistent blue iOS status-bar indicator) tuned for fast transit fixes.
const TRACKING_OPTIONS: Location.LocationTaskOptions = {
  accuracy: Location.Accuracy.High,
  activityType: Location.ActivityType.OtherNavigation,
  distanceInterval: 15,
  timeInterval: 5_000,
  showsBackgroundLocationIndicator: false,
  pausesUpdatesAutomatically: false,
};

export const available =
  !!requireOptionalNativeModule('ExpoWidgets') && !!requireOptionalNativeModule('ExpoTaskManager');

type Language = 'hu' | 'en';

type Candidate = {
  key: string;
  tripId: string;
  day: string;
  vehicleId?: string | null;
  startLat: number;
  startLon: number;
  startVehicleLat: number;
  startVehicleLon: number;
  lastLat: number;
  lastLon: number;
  started: number;
  seen: number;
  hits: number;
  misses: number;
  avgDistance: number;
  score: number;
  confirmed: boolean;
};

type State = {
  language: Language;
  activeKey?: string;
  candidates?: Candidate[];
  lastObserved?: number;
  lastRide?: number;
  pushRequested?: number;
  display?: RideDisplay;
};

let queue = Promise.resolve();
function serial(operation: () => Promise<void>) {
  const result = queue.then(operation);
  queue = result.catch(() => {});
  return result;
}

async function read(): Promise<State | null> {
  try {
    return JSON.parse((await AsyncStorage.getItem(stateKey)) ?? 'null');
  } catch {
    return null;
  }
}

function rideActivity(): typeof import('./activity.ios').default {
  // Load native widget code only after checking the installed build supports it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('./activity.ios').default;
}

function headingDiff(a: number, b: number) {
  return Math.abs(((a - b + 540) % 360) - 180);
}

function bearingDegrees(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

async function publish(state: State) {
  const factory = rideActivity();
  const instances = factory.getInstances();
  if (!state.display?.symbol || Date.now() - (state.lastRide ?? 0) > RIDE_STALE_MS) {
    await Promise.all(instances.map((activity) => activity.end('immediate')));
    return;
  }
  const stale = new Date(state.lastRide! + RIDE_STALE_MS);
  if (instances.length) {
    await instances[0].update(state.display, stale);
    await Promise.all(instances.slice(1).map((activity) => activity.end('immediate')));
    return;
  }
  if (AppState.currentState === 'active') {
    factory.start(state.display, undefined, stale);
    return;
  }
  if (Date.now() - (state.pushRequested ?? 0) < 25_000) return;
  const token = await SecureStore.getItemAsync('ride-push-token');
  if (!token) return;
  const origin = process.env.EXPO_PUBLIC_RIDE_API_ORIGIN || 'https://merre.bencica.hu';
  try {
    const response = await fetch(origin + '/api/rides/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, display: state.display }),
      signal: AbortSignal.timeout(8_000),
    });
    if (response.ok) {
      state.pushRequested = Date.now();
      await AsyncStorage.setItem(stateKey, JSON.stringify(state));
    }
  } catch {
    // Retry on the next fix or when app returns to foreground.
  }
}

export const isTracking = () => Location.hasStartedLocationUpdatesAsync(task);

export function setTracking(enable: boolean, language: Language) {
  return serial(async () => {
    if (!enable) {
      if (await isTracking()) await Location.stopLocationUpdatesAsync(task);
      await AsyncStorage.removeItem(stateKey);
      const factory = rideActivity();
      await Promise.all(factory.getInstances().map((a) => a.end('immediate')));
      return;
    }
    if (
      !(await Location.requestForegroundPermissionsAsync()).granted ||
      !(await Location.requestBackgroundPermissionsAsync()).granted
    ) {
      throw Error('permission');
    }
    const state: State = { language, candidates: [] };
    await AsyncStorage.setItem(stateKey, JSON.stringify(state));
    try {
      await Location.startLocationUpdatesAsync(task, TRACKING_OPTIONS);
      await publish(state);
      // Kick off an immediate observation so a ride in progress is detected right away.
      const quickFix =
        (await Location.getLastKnownPositionAsync({ maxAge: 20_000, requiredAccuracy: 120 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(
          () => null,
        ));
      if (quickFix) void serial(() => observe(quickFix));
    } catch (error) {
      if (await isTracking()) await Location.stopLocationUpdatesAsync(task);
      await AsyncStorage.removeItem(stateKey);
      throw error;
    }
  });
}

async function clearRide(state: State) {
  delete state.display;
  delete state.lastRide;
  delete state.activeKey;
  await AsyncStorage.setItem(stateKey, JSON.stringify(state));
  await publish(state);
}

async function observe(location: Location.LocationObject) {
  configureRuntime();
  const state = await read();
  if (!state) return;

  const { latitude, longitude, accuracy, heading, speed } = location.coords;
  const now = Date.now();

  if (state.lastRide && now - state.lastRide > RIDE_STALE_MS) {
    await clearRide(state);
  }

  // Accept slightly coarser GPS (up to 120m) common inside metal buses, trams, and trains.
  if (
    now - location.timestamp > 60_000 ||
    !validCoordinates(longitude, latitude) ||
    accuracy == null ||
    accuracy < 0 ||
    accuracy > 120
  ) {
    return;
  }

  if (state.lastObserved && location.timestamp - state.lastObserved < MIN_OBSERVE_INTERVAL_MS) {
    return;
  }
  state.lastObserved = location.timestamp;

  const transit = getTransit(AbortSignal.timeout(15_000), state.language);
  const vehicles = await transit.vehiclesInBounds(
    {
      swLat: latitude - 0.004,
      neLat: latitude + 0.004,
      swLon: longitude - 0.006,
      neLon: longitude + 0.006,
    },
    TRANSIT_MODES,
  );

  const maxMatchDistance = Math.max(85, 55 + accuracy);
  const activeMaxDistance = Math.max(160, 110 + accuracy);
  const moving = speed != null && speed > 1.5;

  const seenMap = new Map<
    string,
    { v: VehiclePosition; tripId: string; day: string; distance: number; quality: number }
  >();

  for (const v of vehicles) {
    const tripId = v.trip?.gtfsId || v.trip?.id;
    if (!tripId || !validCoordinates(v.lon, v.lat)) continue;
    // Allow up to 180s stale telemetry (trains/suburban rail update less frequently than buses).
    if (v.lastUpdated != null && now / 1000 - v.lastUpdated > 180) continue;

    const day =
      v.trip?.serviceDate?.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') || serviceDate(now);
    const key = JSON.stringify([tripId, day, v.vehicleId ?? null]);
    const isActive = state.activeKey === key;
    const distance = distanceMeters(latitude, longitude, v.lat!, v.lon!);
    if (distance > (isActive ? activeMaxDistance : maxMatchDistance)) continue;

    // Filter out clearly opposite-direction oncoming vehicles when the user is moving.
    if (
      moving &&
      heading != null &&
      heading >= 0 &&
      v.heading != null &&
      headingDiff(heading, v.heading) > 85
    ) {
      continue;
    }

    // Score closer + live-GPS + heading-aligned vehicles higher.
    let quality = Math.max(0, 120 - distance);
    if (!v.isEstimated) quality += 20;
    if (moving && heading != null && heading >= 0 && v.heading != null) {
      const diff = headingDiff(heading, v.heading);
      if (diff < 35) quality += 25;
      else if (diff < 60) quality += 10;
    }
    if (isActive) quality += 35;

    const existing = seenMap.get(key);
    if (!existing || distance < existing.distance) {
      seenMap.set(key, { v, tripId, day, distance, quality });
    }
  }

  // Update existing candidates without wiping progress on a single noisy/crowded frame.
  const previous = (state.candidates ?? []).filter(
    (c) => location.timestamp - c.seen < CANDIDATE_TTL_MS,
  );
  const nextCandidates = new Map<string, Candidate>();

  for (const prev of previous) {
    const hit = seenMap.get(prev.key);
    if (hit) {
      const userMoved = distanceMeters(latitude, longitude, prev.startLat, prev.startLon);
      const vehicleMoved = distanceMeters(
        hit.v.lat!,
        hit.v.lon!,
        prev.startVehicleLat,
        prev.startVehicleLon,
      );
      const elapsed = location.timestamp - prev.started;
      const hits = prev.hits + 1;
      const avgDistance = (prev.avgDistance * prev.hits + hit.distance) / hits;

      let coMovingAligned = true;
      if (userMoved >= 30 && vehicleMoved >= 20) {
        const userBearing = bearingDegrees(prev.startLat, prev.startLon, latitude, longitude);
        const vehicleBearing = bearingDegrees(
          prev.startVehicleLat,
          prev.startVehicleLon,
          hit.v.lat!,
          hit.v.lon!,
        );
        coMovingAligned = headingDiff(userBearing, vehicleBearing) <= 65;
      }

      // Fast confirmation on co-movement (~8s, 35m user + 25m vehicle) or slow/stationary dwell (~18s, 3 hits within 45m).
      const fastCoMove =
        elapsed >= 8_000 &&
        hits >= 2 &&
        userMoved >= 35 &&
        vehicleMoved >= 25 &&
        coMovingAligned;
      const dwellMatch = elapsed >= 18_000 && hits >= 3 && avgDistance <= 45;

      const score =
        prev.score * 0.65 +
        hit.quality +
        (fastCoMove ? 60 : 0) +
        (coMovingAligned ? 15 : -40);

      nextCandidates.set(prev.key, {
        ...prev,
        lastLat: latitude,
        lastLon: longitude,
        seen: location.timestamp,
        hits,
        misses: 0,
        avgDistance,
        score,
        confirmed: prev.confirmed || fastCoMove || dwellMatch,
      });
    } else {
      const misses = prev.misses + 1;
      // Give confirmed active rides a 2-miss grace window for brief GPS/tunnel dropouts.
      if (misses <= (prev.confirmed ? 2 : 1)) {
        nextCandidates.set(prev.key, { ...prev, misses });
      }
    }
  }

  for (const [key, hit] of seenMap) {
    if (nextCandidates.has(key)) continue;
    nextCandidates.set(key, {
      key,
      tripId: hit.tripId,
      day: hit.day,
      vehicleId: hit.v.vehicleId ?? null,
      startLat: latitude,
      startLon: longitude,
      startVehicleLat: hit.v.lat!,
      startVehicleLon: hit.v.lon!,
      lastLat: latitude,
      lastLon: longitude,
      started: location.timestamp,
      seen: location.timestamp,
      hits: 1,
      misses: 0,
      avgDistance: hit.distance,
      score: hit.quality,
      confirmed: false,
    });
  }

  const ranked = [...nextCandidates.values()]
    .sort((a, b) => Number(b.confirmed) - Number(a.confirmed) || b.score - a.score)
    .slice(0, 8);

  state.candidates = ranked;

  const winner = ranked.find((c) => c.confirmed && c.misses === 0);
  const runnerUp = ranked.find((c) => c.key !== winner?.key && c.misses === 0);

  if (!winner) {
    // If our active ride dropped out past its miss grace window, clear it cleanly.
    if (state.activeKey && !ranked.some((c) => c.key === state.activeKey)) {
      await clearRide(state);
      return;
    }
    await AsyncStorage.setItem(stateKey, JSON.stringify(state));
    return;
  }

  // Before locking onto a brand-new ride, ensure it clearly outscores any runner-up.
  if (
    state.activeKey !== winner.key &&
    runnerUp &&
    runnerUp.hits >= 2 &&
    winner.score - runnerUp.score < 20
  ) {
    await AsyncStorage.setItem(stateKey, JSON.stringify(state));
    return;
  }

  const matchedVehicle = seenMap.get(winner.key)?.v;
  if (!matchedVehicle) {
    await AsyncStorage.setItem(stateKey, JSON.stringify(state));
    return;
  }

  state.activeKey = winner.key;
  const trip = await transit.trip(winner.tripId, winner.day);
  if (!trip) {
    await AsyncStorage.setItem(stateKey, JSON.stringify(state));
    return;
  }

  const stops = (trip.stoptimes ?? []).filter(
    (s) => s.realtimeState !== 'SKIPPED' && s.realtimeState !== 'CANCELED',
  );
  const index = activeStopIndex(stops, matchedVehicle, now);
  if (index < 0) {
    await clearRide(state);
    return;
  }

  const remaining = stops.slice(index);
  const describeDelay = (seconds: number | null) => {
    const minutes = seconds == null ? null : Math.round(seconds / 60);
    return minutes == null
      ? t('scheduled', state.language)
      : minutes === 0
        ? t('on_time', state.language)
        : (minutes > 0 ? '+' : '') + minutes + ' min';
  };
  const rows = (
    remaining.length <= 4 ? remaining : [remaining[0], remaining[remaining.length - 1]]
  ).map((s) => {
    let timing = stopTiming(s, 'arrivals');
    if (timing.epoch == null) timing = stopTiming(s, 'departures');
    const time = timing.epoch == null ? '—' : formatServiceTime(timing.epoch * 1000);
    return {
      time,
      name: cleanTransitPlaceName(s.stop.name),
      delay: describeDelay(timing.delay),
    };
  });
  const mode = trip.route?.mode || matchedVehicle.trip?.route?.mode || 'BUS';
  const symbols: Record<string, RideDisplay['symbol']> = {
    BUS: 'bus.fill',
    COACH: 'bus.doubledecker.fill',
    RAIL_REPLACEMENT_BUS: 'bus.fill',
    TROLLEYBUS: 'bus.fill',
    TRAM: 'tram.fill',
    TRAMTRAIN: 'tram.fill',
    SUBWAY: 'tram.tunnel.fill',
    RAIL: 'train.side.front.car',
    SUBURBAN_RAILWAY: 'train.side.front.car',
    FERRY: 'ferry.fill',
  };
  const color = getRouteColor(mode, trip.route?.color, trip.route?.textColor).primary;
  state.display = {
    color,
    ink: contrastTextColor(color),
    symbol: symbols[mode] ?? 'location.fill',
    status: describeDelay(
      getDelayFromVehiclePosition(matchedVehicle) ?? stopTiming(remaining[0], 'arrivals').delay,
    ),
    route: trip.route?.shortName || trip.tripShortName || 'Merre',
    destination: cleanTransitPlaceName(trip.tripHeadsign || stops.at(-1)?.stop.name),
    nextTime: rows[0].time,
    rows,
  };
  state.lastRide = now;
  await AsyncStorage.setItem(stateKey, JSON.stringify(state));
  await publish(state);
}

if (available) {
  // Older development builds and Expo Go can lack the native task module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const widgets: typeof import('expo-widgets') = require('expo-widgets');
  widgets.addPushToStartTokenListener(({ activityPushToStartToken }) => {
    void SecureStore.setItemAsync('ride-push-token', activityPushToStartToken, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    }).catch(() => {});
  });
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const TaskManager: typeof import('expo-task-manager') = require('expo-task-manager');
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(task, async ({ data, error }) => {
    const location = data?.locations.at(-1);
    if (!error && location) await serial(() => observe(location));
  });
}

export async function startTestLiveActivity(language: Language) {
  if (!available) throw new Error('unavailable');
  const factory = rideActivity();
  const instances = factory.getInstances();
  await Promise.all(instances.map((a) => a.end('immediate')));
  const sample: RideDisplay = {
    route: '20E',
    destination: 'Keleti pályaudvar M',
    color: '#009EE3',
    ink: '#ffffff',
    symbol: 'bus.fill',
    status: language === 'hu' ? 'Teszt · +2 min' : 'Test · +2 min',
    nextTime: '16:42',
    rows: [
      { name: 'Hősök tere M', time: '16:42', delay: '+2 min' },
      { name: 'Keleti pályaudvar M', time: '16:52', delay: '+1 min' },
    ],
  };
  const stale = new Date(Date.now() + 180_000);
  factory.start(sample, undefined, stale);
}

export function resumeTracking() {
  return serial(async () => {
    const state = await read();
    if (state && (await isTracking())) {
      // Re-apply updated tracking options (including showsBackgroundLocationIndicator: false) for existing installs.
      await Location.startLocationUpdatesAsync(task, TRACKING_OPTIONS).catch(() => {});
      if (Date.now() - (state.lastRide ?? 0) > RIDE_STALE_MS) {
        delete state.display;
        delete state.activeKey;
      }
      await publish(state);
      const quickFix = await Location.getLastKnownPositionAsync({
        maxAge: 25_000,
        requiredAccuracy: 120,
      }).catch(() => null);
      if (quickFix) await observe(quickFix);
    }
  });
}
