import { useTranslation } from '@/hooks/useTranslation';
import { useMapStore } from '@/store/useMapStore';
import { useUIStore } from '@/store/useUIStore';
import { ArrowLeft } from 'lucide-react-native';
import { lazy, Suspense, useMemo } from 'react';
import { Animated, Pressable, View } from 'react-native';
import {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  ReduceMotion,
} from 'react-native-reanimated';
import { DensityContext } from '~/components/ui/Density';
import { Presence } from '~/components/ui/Presence';
import { Button } from '~/components/ui/Button';
import { SkeletonPanel } from '~/components/ui/Skeleton';
import { PlannerHeader } from '~/features/planner/PlannerHeader';
import type { LocationState } from '~/hooks/useLocation';
import { feedback } from '~/lib/feedback';
import { mobileSheetHeight } from '~/lib/mobile-sheet';
import { usePlannerStore } from '~/store/usePlannerStore';
import { controls, elevation, motion, radii, useTheme } from '~/lib/theme';
import { useSheetGesture } from './useSheetGesture';
import { PanelLayout } from './PanelLayout';
import { SheetPanContext } from './sheet-pan';

const PlannerPanel = lazy(() =>
  import('~/features/planner/PlannerPanel').then((m) => ({ default: m.PlannerPanel })),
);
const StopPanel = lazy(() =>
  import('~/features/stops/StopPanel').then((m) => ({ default: m.StopPanel })),
);
const TripPanel = lazy(() =>
  import('~/features/trips/TripPanel').then((m) => ({ default: m.TripPanel })),
);
const RoutePanel = lazy(() =>
  import('~/features/routes/RoutePanel').then((m) => ({ default: m.RoutePanel })),
);
const desktopEnter = FadeIn.duration(motion.standard).reduceMotion(ReduceMotion.System);
const desktopExit = FadeOut.duration(motion.quick).reduceMotion(ReduceMotion.System);

export function DetailsSheet({
  location,
  desktop,
  height,
  bottom,
  bottomInset = 0,
  left,
  right,
  keepVisibleDuringSearch = false,
}: {
  location: LocationState;
  desktop: boolean;
  height: number;
  bottom: number;
  bottomInset?: number;
  left: number;
  right: number;
  keepVisibleDuringSearch?: boolean;
}) {
  const returnToJourney = usePlannerStore((state) => state.returnToJourney);
  const planning = usePlannerStore((state) => state.open);
  const journeyDetail = usePlannerStore((state) => state.detail);
  const journeyId = usePlannerStore((state) => state.selectedId);
  const trip = useMapStore((s) => s.selectedVehicle);
  const stop = useMapStore((s) => s.selectedStopId);
  const route = useMapStore((s) => s.selectedRouteId);
  const focused = useUIStore((s) => s.searchFocused);
  const c = useTheme();
  const { t } = useTranslation();
  const visible = !!(planning || trip || stop || route);
  const hiddenBySearch = focused && !keepVisibleDuringSearch;
  const { fraction, animatedHeight, pan, toggle, adjust } = useSheetGesture(height, visible);
  const travel = mobileSheetHeight(height, fraction, height < 500) + bottom + 24;
  const entering = useMemo(
    () =>
      desktop
        ? desktopEnter
        : FadeInDown.duration(260)
            .easing(Easing.bezier(0.16, 1, 0.3, 1))
            .withInitialValues({ opacity: 1, translateY: travel })
            .reduceMotion(ReduceMotion.System),
    [desktop, travel],
  );
  const exiting = useMemo(
    () =>
      desktop
        ? desktopExit
        : FadeOutDown.duration(170)
            .easing(Easing.bezier(0.4, 0, 1, 1))
            .withTargetValues({ opacity: 1, translateY: travel })
            .reduceMotion(ReduceMotion.System),
    [desktop, travel],
  );
  const contentKey = planning
    ? journeyDetail
      ? `journey-${journeyId}`
      : 'planner-results'
    : trip
      ? `trip-${trip.tripId}-${trip.serviceDay}`
      : stop
        ? `stop-${stop}`
        : `route-${route}`;

  return (
    <DensityContext.Provider value={desktop ? 'regular' : 'compact'}>
      <Presence
        visible={visible && !(desktop && hiddenBySearch)}
        preset={desktop ? 'fade' : 'sheet'}
        testID="details-sheet"
        collapsable={false}
        entering={entering}
        exiting={exiting}
        pointerEvents={hiddenBySearch ? 'none' : 'auto'}
        style={[
          desktop
            ? { flex: 1, minHeight: 0 }
            : {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom,
              },
        ]}
      >
        <Animated.View
          style={[
            {
              backgroundColor: c.card,
              overflow: 'hidden',
              opacity: hiddenBySearch ? 0 : 1,
              boxShadow: desktop ? 'none' : elevation.panel,
            },
            desktop
              ? { flex: 1 }
              : {
                  height: animatedHeight,
                  borderTopLeftRadius: radii.sheet,
                  borderTopRightRadius: radii.sheet,
                  paddingLeft: left,
                  paddingRight: right,
                  paddingBottom: bottomInset,
                },
          ]}
        >
          {!desktop && (
            <View
              {...pan.panHandlers}
              style={{
                height: 34,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: c.card,
              }}
            >
              <Pressable
                accessibilityRole="adjustable"
                accessibilityLabel={t('resize_panel')}
                accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
                accessibilityActions={[
                  { name: 'increment', label: t('expand_panel') },
                  { name: 'decrement', label: t('collapse_panel') },
                ]}
                onAccessibilityAction={({ nativeEvent }) => adjust(nativeEvent.actionName)}
                onPress={() => {
                  feedback();
                  toggle();
                }}
                hitSlop={{ top: 18, bottom: 18, left: 40, right: 40 }}
                style={{
                  width: '100%',
                  height: 34,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View style={{ width: 42, height: 4.5, borderRadius: 2.5, backgroundColor: c.strong }} />
              </Pressable>
            </View>
          )}
          {!desktop && planning && (
            <View {...pan.panHandlers}>
              <PlannerHeader docked />
            </View>
          )}
          {!planning && returnToJourney && (
            <View
              style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                backgroundColor: c.surface,
              }}
            >
              <Button
                icon={ArrowLeft}
                label={t('planner_back_to_journey')}
                variant="ghost"
                size="small"
                onPress={usePlannerStore.getState().resumeJourney}
                style={{ alignSelf: 'flex-start', minHeight: controls.compact }}
              />
            </View>
          )}
          <SheetPanContext.Provider value={desktop ? null : pan.panHandlers}>
            <Presence key={contentKey} visible preset="content" style={{ flex: 1, minHeight: 0 }}>
              <PanelLayout>
                <Suspense
                  fallback={
                    <SkeletonPanel
                      variant={planning ? 'planner' : trip || route ? 'timeline' : 'departure'}
                    />
                  }
                >
                  {planning ? (
                    <PlannerPanel location={location} />
                  ) : trip ? (
                    <TripPanel />
                  ) : stop ? (
                    <StopPanel />
                  ) : (
                    <RoutePanel />
                  )}
                </Suspense>
              </PanelLayout>
            </Presence>
          </SheetPanContext.Provider>
        </Animated.View>
      </Presence>
    </DensityContext.Provider>
  );
}
