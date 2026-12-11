import { useTranslation } from '@/hooks/useTranslation';
import { useEffect, useState } from 'react';
import {
  Platform,
  RefreshControl,
  View,
  type RefreshControlProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radii, useTheme } from '~/lib/theme';

interface SkeletonProps {
  width?: ViewStyle['width'];
  height?: number;
  radius?: number;
  style?: ViewStyle;
}

export function Skeleton(props: SkeletonProps) {
  const c = useTheme();
  if (Platform.OS === 'android') {
    const { width, height = 12, radius = 3, style } = props;
    return <View accessible={false} importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: radius, backgroundColor: c.skeletonBase }, style]} />;
  }
  return <AnimatedSkeleton {...props} />;
}

function AnimatedSkeleton({ width, height = 12, radius = 3, style }: SkeletonProps) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const [measuredWidth, setMeasuredWidth] = useState<number>(
    typeof width === 'number' ? width : 180,
  );
  const progress = useSharedValue(-1);

  useEffect(() => {
    if (Platform.OS === 'web' || reduced) {
      cancelAnimation(progress);
      progress.set(-1);
      return;
    }
    progress.set(-1);
    progress.set(
      withRepeat(
        withTiming(1.35, {
          duration: 1300,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
        }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(progress);
  }, [progress, reduced]);

  const bandWidth = Math.max(64, Math.round(measuredWidth * 0.65));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.get() * (measuredWidth + bandWidth) }, { skewX: '-18deg' }],
  }));

  if (Platform.OS === 'web') {
    const gradient = `linear-gradient(105deg, ${c.skeletonBase} 25%, ${c.skeletonHighlight} 48%, ${c.skeletonBase} 72%)`;
    return (
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        {...({ className: reduced ? undefined : 'merre-skeleton-wave' } as object)}
        style={[
          {
            width,
            height,
            borderRadius: radius,
            backgroundColor: c.skeletonBase,
            overflow: 'hidden',
            ...(!reduced ? ({ backgroundImage: gradient } as ViewStyle) : {}),
          },
          style,
        ]}
      />
    );
  }

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      onLayout={(event) => {
        const w = Math.round(event.nativeEvent.layout.width);
        if (w > 0 && w !== measuredWidth) setMeasuredWidth(w);
      }}
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: c.skeletonBase,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {!reduced && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: -4,
              bottom: -4,
              left: 0,
              width: bandWidth,
              flexDirection: 'row',
            },
            shimmerStyle,
          ]}
        >
          <View style={{ flex: 1, backgroundColor: c.skeletonHighlight, opacity: 0.25 }} />
          <View style={{ flex: 1.6, backgroundColor: c.skeletonHighlight, opacity: 0.75 }} />
          <View style={{ flex: 1, backgroundColor: c.skeletonHighlight, opacity: 0.25 }} />
        </Animated.View>
      )}
    </View>
  );
}

/** Exact in-place placeholder for PanelHeader while a stop, trip, or route loads. */
export function SkeletonPanelHeader({
  hasRouteBadge = false,
  hasSubtitle = true,
}: {
  hasRouteBadge?: boolean;
  hasSubtitle?: boolean;
}) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 6, paddingVertical: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        {hasRouteBadge && (
          <>
            <Skeleton width={22} height={22} radius={11} />
            <Skeleton width={38} height={22} radius={radii.badge} />
          </>
        )}
        <Skeleton width={hasRouteBadge ? '58%' : '68%'} height={19} radius={3} />
      </View>
      {hasSubtitle && <Skeleton width="42%" height={12} radius={3} />}
    </View>
  );
}

/** Exact in-place placeholder for TripPanel's service actions bar. */
export function SkeletonActionStrip() {
  const c = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        backgroundColor: c.surface,
        borderBottomWidth: 1,
        borderColor: c.border,
      }}
    >
      <Skeleton width={64} height={28} radius={radii.control} />
      <Skeleton width={104} height={32} radius={radii.control} />
      <Skeleton width={34} height={32} radius={radii.control} />
    </View>
  );
}

/** Exact in-place placeholder for RoutePanel's direction selector + info disclosure. */
export function SkeletonRouteMeta() {
  const c = useTheme();
  return (
    <View style={{ borderBottomWidth: 1, borderColor: c.border }}>
      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10, gap: 8 }}>
        <Skeleton width={110} height={10} radius={2} />
        <Skeleton width="100%" height={40} radius={radii.control} />
      </View>
      <View
        style={{
          paddingHorizontal: 14,
          paddingVertical: 12,
          borderTopWidth: 1,
          borderColor: c.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Skeleton width={132} height={12} radius={2} />
        <Skeleton width={14} height={14} radius={2} />
      </View>
    </View>
  );
}

export type SkeletonVariant = 'departure' | 'search' | 'timeline' | 'timetable' | 'stop-card';

const DEST_WIDTHS = ['74%', '58%', '82%', '62%', '70%', '54%', '78%'] as const;
const SUB_WIDTHS = ['38%', '46%', '32%', '42%', '36%', '48%', '34%'] as const;

export function SkeletonRows({
  count = 6,
  variant = 'departure',
}: {
  count?: number;
  variant?: SkeletonVariant;
}) {
  const { t } = useTranslation();
  const c = useTheme();

  if (variant === 'stop-card') {
    return (
      <View
        testID="loading-stop-card"
        accessibilityLabel={t('loading')}
        accessibilityState={{ busy: true }}
        aria-busy
        style={{ gap: 0 }}
      >
        {Array.from({ length: count }, (_, index) => (
          <View
            key={index}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingVertical: 6,
              borderTopWidth: index ? 1 : 0,
              borderColor: c.border,
            }}
          >
            <Skeleton width={20} height={20} radius={10} />
            <Skeleton width={index % 2 ? 30 : 38} height={20} radius={radii.badge} />
            <Skeleton width={DEST_WIDTHS[index % DEST_WIDTHS.length]} height={13} style={{ flexShrink: 1 }} />
            <View style={{ flex: 1 }} />
            <Skeleton width={30} height={15} />
            <Skeleton width={26} height={13} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <View
      testID="loading-rows"
      accessibilityLabel={t('loading')}
      accessibilityState={{ busy: true }}
      aria-busy
      style={{ paddingHorizontal: variant === 'timeline' ? 6 : 12 }}
    >
      {Array.from({ length: count }, (_, index) => {
        const primaryWidth = DEST_WIDTHS[index % DEST_WIDTHS.length];
        const secondaryWidth = SUB_WIDTHS[index % SUB_WIDTHS.length];

        if (variant === 'timeline') {
          const isTerminal = index === 0 || index === count - 1;
          return (
            <View
              key={index}
              style={{
                minHeight: 48,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingRight: 8,
              }}
            >
              <View style={{ width: 24, alignItems: 'center', alignSelf: 'stretch', justifyContent: 'center' }}>
                {index > 0 && (
                  <View
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: '50%',
                      width: 2.5,
                      backgroundColor: c.border,
                    }}
                  />
                )}
                {index < count - 1 && (
                  <View
                    style={{
                      position: 'absolute',
                      top: '50%',
                      bottom: 0,
                      width: 2.5,
                      backgroundColor: c.border,
                    }}
                  />
                )}
                <Skeleton
                  width={isTerminal ? 12 : 10}
                  height={isTerminal ? 12 : 10}
                  radius={isTerminal ? 2 : 5}
                />
              </View>
              <View
                style={{
                  flex: 1,
                  gap: 6,
                  paddingVertical: 11,
                  paddingHorizontal: 6,
                  borderBottomWidth: 1,
                  borderColor: c.border,
                }}
              >
                <Skeleton width={primaryWidth} height={13} />
                {index % 3 === 0 && <Skeleton width={secondaryWidth} height={10} />}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4, width: 46 }}>
                <Skeleton width={40} height={14} />
              </View>
            </View>
          );
        }

        if (variant === 'timetable') {
          return (
            <View
              key={index}
              style={{
                minHeight: 54,
                paddingVertical: 10,
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 10,
                borderBottomWidth: 1,
                borderColor: c.border,
              }}
            >
              <View style={{ width: 34, paddingTop: 4, paddingRight: 8, borderRightWidth: 1, borderColor: c.border, alignItems: 'flex-end' }}>
                <Skeleton width={22} height={16} />
              </View>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {Array.from({ length: index % 2 ? 4 : 6 }, (_, minute) => (
                  <View key={minute} style={{ alignItems: 'center', gap: 4, width: 38 }}>
                    <Skeleton width={24} height={15} />
                    <Skeleton width={28} height={13} radius={radii.badge} />
                  </View>
                ))}
              </View>
            </View>
          );
        }

        if (variant === 'search') {
          return (
            <View
              key={index}
              style={{
                minHeight: 62,
                paddingVertical: 11,
                paddingHorizontal: 2,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 11,
                borderBottomWidth: 1,
                borderColor: c.border,
              }}
            >
              <Skeleton width={30} height={30} radius={radii.control} />
              <View style={{ flex: 1, gap: 7 }}>
                <Skeleton width={primaryWidth} height={14} />
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  <Skeleton width={30} height={16} radius={radii.badge} />
                  <Skeleton width={36} height={16} radius={radii.badge} />
                  <Skeleton width={26} height={16} radius={radii.badge} />
                  {index % 2 === 0 && <Skeleton width={40} height={16} radius={radii.badge} />}
                </View>
              </View>
              <Skeleton width={12} height={12} radius={2} />
            </View>
          );
        }

        // Exact Swiss departure board row placeholder matching DepartureRow geometry
        return (
          <View
            key={index}
            style={{
              minHeight: 54,
              paddingVertical: 8,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Skeleton width={22} height={22} radius={11} />
            <Skeleton width={index % 2 ? 32 : 40} height={22} radius={radii.badge} />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton width={primaryWidth} height={14} />
              <Skeleton width={secondaryWidth} height={10} />
            </View>
            <View style={{ gap: 5, alignItems: 'flex-end', width: 64 }}>
              <Skeleton width={index === 0 ? 46 : 52} height={18} />
              <Skeleton width={38} height={11} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function SkeletonCards({ kind, count = 3 }: { kind: 'ticket' | 'journey'; count?: number }) {
  const c = useTheme();
  const { t } = useTranslation();
  return (
    <View
      testID={`loading-${kind}-cards`}
      accessibilityLabel={t('loading')}
      accessibilityState={{ busy: true }}
      aria-busy
      style={{ gap: 10 }}
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={{
            padding: 14,
            gap: 11,
            backgroundColor: c.card,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: radii.card,
          }}
        >
          {kind === 'ticket' ? (
            <>
              <Skeleton width="42%" height={10} />
              <Skeleton width="72%" height={20} />
              <Skeleton width={76} height={16} radius={radii.badge} />
              <View style={{ gap: 6, paddingVertical: 4 }}>
                {[0, 1].map((row) => (
                  <View key={row} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Skeleton width="24%" height={10} />
                    <Skeleton width="48%" height={12} />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Skeleton width="45%" height={36} radius={radii.control} />
                <Skeleton width="45%" height={36} radius={radii.control} />
              </View>
            </>
          ) : (
            <>
              {/* Exact JourneyCard geometry */}
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Skeleton width={58} height={24} />
                <Skeleton width={12} height={10} />
                <Skeleton width={58} height={24} />
                <View style={{ flex: 1 }} />
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Skeleton width={56} height={21} radius={radii.badge} />
                  {index === 0 && <Skeleton width={68} height={9} />}
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                <Skeleton width={16} height={16} radius={8} />
                <Skeleton width={36} height={21} radius={radii.badge} />
                <Skeleton width={10} height={10} />
                <Skeleton width={16} height={16} radius={8} />
                <Skeleton width={46} height={21} radius={radii.badge} />
                <Skeleton width={10} height={10} />
                <Skeleton width={38} height={16} />
              </View>
              {/* Multi-segment timeline bar */}
              <View style={{ flexDirection: 'row', gap: 3, height: 5 }}>
                <Skeleton width="22%" height={5} radius={1} />
                <Skeleton width="46%" height={5} radius={1} />
                <Skeleton width="28%" height={5} radius={1} />
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 6,
                  borderTopWidth: 1,
                  borderColor: c.border,
                }}
              >
                <Skeleton width="54%" height={11} />
                <Skeleton width={14} height={14} radius={2} />
              </View>
            </>
          )}
        </View>
      ))}
    </View>
  );
}

export function SkeletonPanel({ variant = 'departure' }: { variant?: SkeletonVariant | 'planner' }) {
  const c = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      <View
        style={{
          paddingHorizontal: 14,
          paddingVertical: 12,
          borderBottomWidth: 1,
          borderColor: c.border,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <SkeletonPanelHeader hasRouteBadge={variant === 'timeline'} />
        <Skeleton width={32} height={32} radius={radii.control} />
      </View>
      {variant === 'departure' && (
        <>
          <View
            style={{
              flexDirection: 'row',
              paddingHorizontal: 14,
              paddingVertical: 11,
              gap: 18,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Skeleton width="34%" height={13} />
            <Skeleton width="26%" height={13} />
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 12,
              paddingVertical: 9,
              backgroundColor: c.surface,
              borderBottomWidth: 1,
              borderColor: c.border,
            }}
          >
            <Skeleton width={28} height={24} radius={radii.control} />
            <Skeleton width={148} height={18} radius={radii.control} />
            <Skeleton width={28} height={24} radius={radii.control} />
          </View>
        </>
      )}
      {variant === 'timeline' && <SkeletonActionStrip />}
      {variant === 'planner' ? (
        <View style={{ padding: 14 }}>
          <SkeletonCards kind="journey" count={3} />
        </View>
      ) : (
        <SkeletonRows variant={variant} count={7} />
      )}
    </View>
  );
}

export function SkeletonRefreshControl(props: RefreshControlProps) {
  // React Native Web clones this element with the scroll view as its children.
  // Forward every prop so the wrapper preserves that content and its layout.
  return (
    <RefreshControl
      {...props}
      tintColor="transparent"
      colors={['transparent']}
      progressBackgroundColor="transparent"
      style={[props.style, Platform.OS === 'ios' && { opacity: 0 }]}
    />
  );
}

/** Crisp sweeping progress beam along the top edge while refreshing. */
export function RefreshSkeleton({ active }: { active: boolean }) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(320);
  const offset = useSharedValue(-0.4);

  useEffect(() => {
    if (Platform.OS === 'web' || !active || reduced) {
      cancelAnimation(offset);
      offset.set(-0.4);
      return;
    }
    offset.set(-0.4);
    offset.set(
      withRepeat(
        withTiming(1.15, { duration: 1050, easing: Easing.bezier(0.4, 0, 0.2, 1) }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(offset);
  }, [active, reduced, offset]);

  const beamStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.get() * width }],
  }));

  if (!active) return null;

  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        aria-busy={active}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          backgroundColor: c.brandMuted,
          overflow: 'hidden',
          zIndex: 5,
        }}
      >
        <View
          {...({ className: reduced ? undefined : 'merre-refresh-beam' } as object)}
          style={{
            width: '38%',
            height: 2,
            backgroundColor: c.brand,
          }}
        />
      </View>
    );
  }

  return (
    <View
      pointerEvents="none"
      aria-busy={active}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w > 0) setWidth(w);
      }}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        backgroundColor: c.brandMuted,
        overflow: 'hidden',
        zIndex: 5,
      }}
    >
      <Animated.View
        style={[
          {
            width: Math.max(80, Math.round(width * 0.36)),
            height: 2,
            backgroundColor: c.brand,
          },
          beamStyle,
        ]}
      />
    </View>
  );
}
