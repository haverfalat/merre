'use client';

import { Platform } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { predictVehicle, type VehiclePath } from '@/lib/vehicle-prediction';
import type { VehiclePosition } from '@/lib/transit/types/vehicle';
import {
  interpolateVehicle,
  vehicleMotionKey,
  VEHICLE_FRAME_MS,
  VEHICLE_MOTION_MS,
} from '@/lib/vehicle-motion';

/** Reconcile fixes by identity; only the selected route permits bounded prediction. */
export function useVehicleMotion(positions: VehiclePosition[] | undefined, reducedMotion: boolean, path?: VehiclePath) {
  const [frame, setFrame] = useState<VehiclePosition[] | undefined>(positions);
  const displayed = useRef<VehiclePosition[] | undefined>(positions);
  const fixes = useRef(new Map<string, { position: VehiclePosition; received: number }>());
  // Dense Android maps can publish live fixes directly without rebuilding both
  // GeoJSON layers for every intermediate animation frame.
  const direct = reducedMotion || (Platform.OS === 'android' && (positions?.length ?? 0) > 40);
  useEffect(() => {
    if (direct) {
      displayed.current = positions;
      fixes.current.clear();
      return;
    }
    const previous = new Map(
      (displayed.current ?? []).map((position) => [vehicleMotionKey(position), position]),
    );
    const next = positions ?? [];
    const active = new Set(next.map(vehicleMotionKey));
    for (const key of fixes.current.keys()) if (!active.has(key)) fixes.current.delete(key);
    for (const position of next) {
      const key = vehicleMotionKey(position), old = fixes.current.get(key);
      if (!old || old.position.lastUpdated !== position.lastUpdated || old.position.lat !== position.lat || old.position.lon !== position.lon)
        fixes.current.set(key, { position, received: performance.now() });
    }
    const moving =
      next.some((position) => {
        const from = previous.get(vehicleMotionKey(position));
        return (
          from &&
          (from.lon !== position.lon ||
            from.lat !== position.lat ||
            from.heading !== position.heading)
        );
      });
    // Match short update gaps without stretching an old fix across a long interval.
    const duration = path ? VEHICLE_MOTION_MS : Math.min(2_000, Math.max(VEHICLE_MOTION_MS,
      ...next.map((position) => {
        const from = previous.get(vehicleMotionKey(position));
        return from?.lastUpdated && position.lastUpdated
          ? (position.lastUpdated - from.lastUpdated) * 200 : 0;
      })));
    const started = performance.now();
    let lastFrame = -Infinity;
    let request = 0;
    const update = (now: number) => {
      const progress = moving ? Math.min(1, (now - started) / duration) : 1;
      if (now - lastFrame < VEHICLE_FRAME_MS) {
        request = requestAnimationFrame(update);
        return;
      }
      let predicting = false;
      const values = next.map((position) => {
        const fix = fixes.current.get(vehicleMotionKey(position));
        const elapsed = fix ? (now - fix.received) / 1000 : 0;
        const target = path ? predictVehicle(position, path, elapsed) : position;
        if (target !== position && elapsed < 3) predicting = true;
        return interpolateVehicle(previous.get(vehicleMotionKey(position)), target, progress);
      });
      displayed.current = values;
      setFrame(values);
      lastFrame = now;
      if (progress < 1 || predicting) request = requestAnimationFrame(update);
    };
    request = requestAnimationFrame(update);
    return () => cancelAnimationFrame(request);
  }, [positions, direct, path]);
  return direct ? positions : frame;
}
