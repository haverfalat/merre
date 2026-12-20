import type { VehiclePosition } from './transit/types/vehicle';
import type { SelectedVehicle } from '@/store/useMapStore';

export const vehiclePositionKey = (position: VehiclePosition) =>
  position.vehicleId ||
  `${position.trip?.gtfsId || position.trip?.id}|${position.trip?.serviceDate?.replaceAll('-', '') ?? ''}`;

function samePhysicalVehicle(a: VehiclePosition, b: VehiclePosition): boolean {
  if (sameVehicle(a, b)) return true;
  if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) return false;
  const routeA = (a.trip?.route?.shortName || a.trip?.routeShortName || '').trim().toUpperCase();
  const routeB = (b.trip?.route?.shortName || b.trip?.routeShortName || '').trim().toUpperCase();
  if (!routeA || routeA !== routeB) return false;
  const tripShortA = (a.trip?.tripShortName || a.trip?.tripNumber || '').trim();
  const tripShortB = (b.trip?.tripShortName || b.trip?.tripNumber || '').trim();
  if (tripShortA && tripShortB && tripShortA === tripShortB) return true;
  const distM =
    Math.hypot((a.lon - b.lon) * Math.cos((a.lat * Math.PI) / 180), a.lat - b.lat) * 111_195;
  return distM <= 80;
}

function pickPreferredVehicle(a: VehiclePosition, b: VehiclePosition): VehiclePosition {
  const newest = newestVehiclePosition([a, b]) ?? a;
  const other = newest === a ? b : a;
  const route =
    newest.trip?.route?.color
      ? newest.trip.route
      : other.trip?.route?.color
        ? other.trip.route
        : newest.trip?.route;
  return route && newest.trip && route !== newest.trip.route
    ? { ...newest, trip: { ...newest.trip, route } }
    : newest;
}

/** A vehicle can occur in multiple feeds; keep its newest fix and known metadata. */
export function uniqueVehiclePositions(positions: VehiclePosition[]) {
  const unique = new Map<string, VehiclePosition>();
  for (const position of positions) {
    const key = vehiclePositionKey(position);
    const previous = unique.get(key);
    if (previous) {
      unique.set(key, pickPreferredVehicle(previous, position));
      continue;
    }
    let matchedKey: string | null = null;
    for (const [existingKey, existing] of unique) {
      if (samePhysicalVehicle(existing, position)) {
        matchedKey = existingKey;
        break;
      }
    }
    if (matchedKey) {
      unique.set(matchedKey, pickPreferredVehicle(unique.get(matchedKey)!, position));
    } else {
      unique.set(key, position);
    }
  }
  return [...unique.values()];
}

export function matchesSelectedVehicle(position: VehiclePosition, selection: SelectedVehicle) {
  if (selection.vehicleId && position.vehicleId && selection.vehicleId !== position.vehicleId)
    return false;
  const tripId = position.trip?.gtfsId || position.trip?.id;
  const date = position.trip?.serviceDate;
  return (
    (tripId === selection.tripId ||
      (!!selection.vehicleId && position.vehicleId === selection.vehicleId)) &&
    (!selection.serviceDay || !date ||
      selection.serviceDay.replaceAll('-', '') === date.replaceAll('-', ''))
  );
}

export function sameVehicle(left: VehiclePosition, right: VehiclePosition): boolean {
  if (left.vehicleId && right.vehicleId) return left.vehicleId === right.vehicleId;
  if (left.licensePlate && right.licensePlate) return left.licensePlate === right.licensePlate;
  if (left.uicCode && right.uicCode) return left.uicCode === right.uicCode;
  return false;
}
export function retainVehicleMetadata(
  position: VehiclePosition,
  previous: VehiclePosition | undefined,
): VehiclePosition {
  if (!previous || !sameVehicle(position, previous)) return position;
  const vehicleModel = position.vehicleModel || previous.vehicleModel;
  const licensePlate = position.licensePlate || previous.licensePlate;
  const uicCode = position.uicCode || previous.uicCode;
  const prevOrCurrentStop = position.prevOrCurrentStop ?? previous.prevOrCurrentStop;
  const nextStop = position.nextStop ?? previous.nextStop;
  if (
    vehicleModel === position.vehicleModel &&
    licensePlate === position.licensePlate &&
    uicCode === position.uicCode &&
    prevOrCurrentStop === position.prevOrCurrentStop &&
    nextStop === position.nextStop
  )
    return position;
  return { ...position, vehicleModel, licensePlate, uicCode, prevOrCurrentStop, nextStop };
}
export function retainVehicleListMetadata(
  incoming: VehiclePosition[],
  previous: VehiclePosition[],
): VehiclePosition[] {
  const byId = new Map<string, VehiclePosition>();
  const withoutId: VehiclePosition[] = [];
  for (const position of previous) {
    if (position.vehicleId) {
      if (!byId.has(position.vehicleId)) byId.set(position.vehicleId, position);
    } else withoutId.push(position);
  }
  return incoming.map((position) =>
    retainVehicleMetadata(
      position,
      position.vehicleId
        ? byId.get(position.vehicleId) ?? withoutId.find((candidate) => sameVehicle(position, candidate))
        : previous.find((candidate) => sameVehicle(position, candidate)),
    ),
  );
}
export function newestVehiclePosition(
  positions: (VehiclePosition | null | undefined)[],
): VehiclePosition | null {
  const candidates = positions.filter((position): position is VehiclePosition => !!position);
  const latest = candidates.reduce<VehiclePosition | null>(
    (latest, position) =>
      !latest || (position.lastUpdated ?? -Infinity) > (latest.lastUpdated ?? -Infinity)
        ? position
        : latest,
    null,
  );
  if (!latest) return null;
  const enriched = candidates.reduce(
    (value, candidate) => retainVehicleMetadata(value, candidate),
    latest,
  );
  if (enriched.speed != null) return enriched;
  const speed = candidates.find(
    (candidate) =>
      sameVehicle(enriched, candidate) &&
      candidate.speed != null &&
      Number.isFinite(candidate.speed) &&
      enriched.lastUpdated != null &&
      candidate.lastUpdated != null &&
      Math.abs(enriched.lastUpdated - candidate.lastUpdated) <= 15,
  )?.speed;
  return speed != null ? { ...enriched, speed } : enriched;
}
