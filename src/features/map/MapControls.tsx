import { useEffect } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { Crosshair, Minus, Plus, RefreshCw } from 'lucide-react-native';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { Button } from '~/components/ui/Button';
import { Text } from '~/components/ui/Text';
import type { LocationState } from '~/hooks/useLocation';
import { elevation, fonts, motion, radii, useTheme } from '~/lib/theme';
import { useMapControls } from './useMapControls';
import type { MapData } from './useMapData';

export function MapControls({
  data,
  location,
  bottom,
  height,
  desktop,
  safeInsets,
  leftOffset = 0,
}: {
  data: MapData;
  location: LocationState;
  bottom: number;
  height: number;
  desktop: boolean;
  safeInsets: { top: number; left: number; right: number };
  leftOffset?: number;
}) {
  const { t } = useTranslation();
  const c = useTheme();
  const reduced = useReducedMotion();
  const { focused, currentZoom, status, zoom, refresh } = useMapControls(data);
  const animatedBottom = useSharedValue(bottom);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    animatedBottom.set(reduced ? bottom : withSpring(bottom, motion.spring));
  }, [animatedBottom, bottom, reduced]);

  const stackBottomStyle = useAnimatedStyle(() => ({
    bottom: animatedBottom.get() + 14,
  }));

  const toastBottomStyle = useAnimatedStyle(() => ({
    bottom: animatedBottom.get() + (desktop ? 54 : 12),
  }));

  const available = desktop ? height : height - bottom;
  if (focused) return null;

  const stackButtonStyle = {
    backgroundColor: c.card,
    borderWidth: 0,
    borderRadius: 0,
  } as const;

  return (
    <>
      {available >= 170 && (
        <Animated.View
          testID="map-instrument-stack"
          {...(Platform.OS === 'web' ? ({ className: 'merre-hud-glide' } as object) : {})}
          style={[
            {
              position: 'absolute',
              right: safeInsets.right + 12,
              ...(desktop
                ? { top: safeInsets.top + 12 }
                : Platform.OS === 'web'
                  ? { bottom: bottom + 14 }
                  : {}),
              gap: 0,
              backgroundColor: c.card,
              borderRadius: radii.card,
              overflow: 'hidden',
              boxShadow: elevation.map,
            },
            !desktop && Platform.OS !== 'web' ? stackBottomStyle : undefined,
          ]}
        >
          {(desktop || available >= 340) && (
            <Button
              size="icon"
              icon={RefreshCw}
              loading={data.vehicles.isFetching}
              disabled={data.vehicles.isFetching}
              label={t('refresh')}
              onPress={refresh}
              style={stackButtonStyle}
            />
          )}

          <Button
            size="icon"
            icon={Crosshair}
            loading={location.locating}
            selected={!!location.position}
            label={t(location.locating ? 'locating' : 'locate_me')}
            disabled={location.locating}
            onPress={() => {
              void location.locate();
            }}
            style={stackButtonStyle}
          />

          {(desktop || available >= 340) && (
            <>
              <Button
                size="icon"
                icon={Plus}
                label={t('zoom_in')}
                disabled={currentZoom >= 19}
                onPress={() => zoom(0.5)}
                style={stackButtonStyle}
              />
              <View
                accessible={false}
                style={{
                  height: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: c.surface,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.semibold,
                    fontSize: 10,
                    lineHeight: 14,
                    fontVariant: ['tabular-nums'],
                    color: c.muted,
                  }}
                >
                  Z{Math.round(currentZoom)}
                </Text>
              </View>
              <Button
                size="icon"
                icon={Minus}
                label={t('zoom_out')}
                disabled={currentZoom <= 5}
                onPress={() => zoom(-0.5)}
                style={stackButtonStyle}
              />
            </>
          )}
        </Animated.View>
      )}

      {/* Telemetry & Alert Toast Stack */}
      <Animated.View
        pointerEvents="box-none"
        {...(Platform.OS === 'web' ? ({ className: 'merre-hud-glide' } as object) : {})}
        style={[
          {
            position: 'absolute',
            left: safeInsets.left + leftOffset + 12,
            right: safeInsets.right + 68,
            ...(Platform.OS === 'web' ? { bottom: bottom + (desktop ? 54 : 12) } : {}),
            alignItems: 'flex-start',
            gap: 6,
          },
          Platform.OS !== 'web' ? toastBottomStyle : undefined,
        ]}
      >
        {location.error && (
          <View
            style={{
              backgroundColor: c.card,
              padding: 9,
              borderRadius: radii.control,
              boxShadow: elevation.map,
              gap: 6,
              maxWidth: 360,
            }}
          >
            <Text accessibilityLiveRegion="polite" style={{ fontSize: 13, lineHeight: 18, color: c.warning }}>
              {t(location.error)}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Button
                size="small"
                label={t('retry')}
                onPress={() => {
                  void location.locate();
                }}
              />
              <Button size="small" variant="ghost" label={t('close')} onPress={location.dismissError} />
            </View>
          </View>
        )}
        {status && (
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 7,
              backgroundColor: c.card,
              borderRadius: radii.control,
              boxShadow: elevation.map,
              maxWidth: 380,
            }}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={{ fontSize: 13, lineHeight: 18, color: c.secondary, flexShrink: 1 }}
            >
              {status}
            </Text>
            {data.vehicles.isError && (
              <Button
                size="small"
                label={t('retry')}
                onPress={() => {
                  void data.vehicles.refetch();
                }}
              />
            )}
          </View>
        )}
      </Animated.View>
    </>
  );
}
