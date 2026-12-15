import { serviceDate } from '~/lib/transit/time/service-day';
import { formatDuration } from '~/lib/transit/time/format';
import type { TranslationKey } from '~/i18n/dict';
import type { Journey, JourneyEndpoint } from '~/lib/transit/types/plan';

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string;
export { formatServiceTime as journeyTime } from '~/lib/transit/time/format';
export const journeyDuration = (seconds: number, t: Translate) =>
  formatDuration(Math.ceil(seconds / 60), t);
export function dayOffset(start: number, end: number) {
  return Math.round((Date.parse(serviceDate(end)) - Date.parse(serviceDate(start))) / 86400000);
}
export function sameEndpoint(from: JourneyEndpoint | null, to: JourneyEndpoint | null) {
  return (
    !!from &&
    !!to &&
    ((!!from.stopId && from.stopId === to.stopId) ||
      (Math.abs(from.lat - to.lat) < 0.00001 && Math.abs(from.lon - to.lon) < 0.00001))
  );
}
export function journeyTransferLabel(journey: Journey, t: Translate) {
  if (!journey.legs.some((leg) => leg.transit)) return t('planner_walk_only');
  return journey.transfers
    ? t('planner_transfers', { count: journey.transfers })
    : t('planner_direct');
}

export type JourneySort = 'recommended' | 'duration' | 'transfers' | 'walk' | 'arrival' | 'departure';

function isWalkOnly(journey: Journey) {
  return !journey.legs.some((leg) => leg.transit);
}

function recommendedScore(journey: Journey) {
  const canceledPenalty = journey.legs.some((leg) => leg.canceled) ? 3_600_000 : 0;
  // Prefer earliest arrival with light transfer & walk weighting; keep long walk-only routes after transit.
  const walkOnlyPenalty = isWalkOnly(journey) && journey.duration > 600 ? 7_200_000 : 0;
  return journey.endTime + journey.transfers * 240_000 + journey.walkTime * 250 + canceledPenalty + walkOnlyPenalty;
}

export function sortJourneys(journeys: Journey[], sort: JourneySort) {
  return [...journeys].sort((a, b) => {
    if (sort === 'recommended') {
      return recommendedScore(a) - recommendedScore(b) || a.duration - b.duration;
    }
    if (sort === 'duration') {
      return a.duration - b.duration || a.endTime - b.endTime;
    }
    if (sort === 'transfers') {
      return (
        Number(isWalkOnly(a)) - Number(isWalkOnly(b)) ||
        a.transfers - b.transfers ||
        a.duration - b.duration
      );
    }
    if (sort === 'walk') {
      return a.walkTime - b.walkTime || a.duration - b.duration;
    }
    if (sort === 'arrival') {
      return a.endTime - b.endTime || a.duration - b.duration;
    }
    return (
      Number(isWalkOnly(a)) - Number(isWalkOnly(b)) ||
      a.startTime - b.startTime ||
      a.duration - b.duration
    );
  });
}
