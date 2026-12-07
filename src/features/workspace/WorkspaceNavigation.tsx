import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Compass, Moon, Route, Settings, Sun, Ticket } from 'lucide-react-native';
import { router } from 'expo-router';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { BrandMark } from '~/components/ui/BrandMark';
import { Button } from '~/components/ui/Button';
import { Text } from '~/components/ui/Text';
import { useTranslation } from '~/hooks/useTranslation';
import { feedback } from '~/lib/feedback';
import { elevation, fonts, motion, radii, useTheme } from '~/lib/theme';
import { usePlannerStore } from '~/store/usePlannerStore';
import { useUIStore } from '~/store/useUIStore';
import { dismissWorkspaceSearch, showWorkspaceMap, showWorkspaceSettings } from './actions';

export const WORKSPACE_NAV_HEIGHT = 58;

export function WorkspaceNavigation({
  desktop,
  bottom = 0,
}: {
  desktop: boolean;
  bottom?: number;
}) {
  const c = useTheme();
  const theme = useUIStore((s) => s.theme);
  const { t } = useTranslation();
  const planning = usePlannerStore((s) => s.open);
  const reduced = useReducedMotion();
  const [barWidth, setBarWidth] = useState(0);

  const destinations = [
    {
      id: 'map',
      label: t('workspace_map'),
      icon: Compass,
      active: !planning,
      run: showWorkspaceMap,
    },
    {
      id: 'plan',
      label: t('workspace_plan'),
      icon: Route,
      active: planning,
      run: () => usePlannerStore.getState().openPlanner(),
    },
    ...(Platform.OS === 'web'
      ? []
      : [
          {
            id: 'wallet',
            label: t('workspace_wallet'),
            icon: Ticket,
            active: false,
            run: () => router.push('/tickets'),
          },
        ]),
    ...(!desktop
      ? [
          {
            id: 'settings',
            label: t('settings'),
            icon: Settings,
            active: false,
            run: showWorkspaceSettings,
          },
        ]
      : []),
  ];

  const activeIndex = Math.max(
    0,
    destinations.findIndex((item) => item.active),
  );
  const slotWidth = barWidth > 0 ? barWidth / destinations.length : 0;
  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (slotWidth <= 0) return;
    const target = activeIndex * slotWidth;
    indicatorX.set(reduced ? target : withSpring(target, motion.springSnappy));
  }, [activeIndex, indicatorX, reduced, slotWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
  }));

  if (desktop) {
    return (
      <View style={{ backgroundColor: c.card }}>
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 7,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <BrandMark size={22} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, flex: 1 }}>
            Merre
          </Text>
          <Button
            size="icon"
            variant="ghost"
            icon={theme === 'dark' ? Sun : Moon}
            label={t(theme === 'dark' ? 'light' : 'dark')}
            onPress={() => useUIStore.getState().toggleTheme()}
          />
          <Button
            size="icon"
            variant="ghost"
            icon={Settings}
            label={t('settings')}
            onPress={showWorkspaceSettings}
          />
        </View>
        <View
          accessibilityRole="toolbar"
          accessibilityLabel={t('workspace_navigation')}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && w !== barWidth) setBarWidth(w);
          }}
          style={{
            flexDirection: 'row',
            minHeight: 38,
            backgroundColor: c.surface,
            position: 'relative',
          }}
        >
          {destinations.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: item.active }}
              onPress={() => {
                feedback();
                dismissWorkspaceSearch();
                item.run();
              }}
              style={({ pressed }) => ({
                flex: 1,
                flexDirection: 'row',
                minHeight: 38,
                paddingVertical: 5,
                gap: 6,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? c.raised : 'transparent',
              })}
            >
              <item.icon
                size={15}
                color={item.active ? c.brand : c.muted}
                strokeWidth={item.active ? 2 : 1.75}
              />
              <Text
                style={{
                  fontSize: 13,
                  lineHeight: 18,
                  fontFamily: item.active ? fonts.semibold : fonts.medium,
                  color: item.active ? c.text : c.muted,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
          {slotWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  width: slotWidth,
                  height: 2,
                  backgroundColor: c.brand,
                },
                indicatorStyle,
              ]}
            />
          )}
        </View>
      </View>
    );
  }

  // Mobile: Clean borderless floating dock with smooth animated active surface
  return (
    <View
      pointerEvents="box-none"
      style={{
        paddingHorizontal: 12,
        paddingTop: 2,
        paddingBottom: Math.max(8, bottom),
      }}
    >
      <View
        accessibilityRole="toolbar"
        accessibilityLabel={t('workspace_navigation')}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && w !== barWidth) setBarWidth(w);
        }}
        style={{
          flexDirection: 'row',
          minHeight: 50,
          backgroundColor: c.card,
          borderRadius: radii.card,
          boxShadow: elevation.panel,
          overflow: 'hidden',
          position: 'relative',
          padding: 3,
        }}
      >
        {slotWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 3,
                bottom: 3,
                left: 3,
                width: Math.max(0, slotWidth - 6),
                borderRadius: radii.control,
                backgroundColor: c.surface,
              },
              indicatorStyle,
            ]}
          />
        )}
        {destinations.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: item.active }}
            onPress={() => {
              feedback();
              dismissWorkspaceSearch();
              item.run();
            }}
            style={({ pressed }) => ({
              flex: 1,
              flexDirection: 'column',
              minHeight: 44,
              paddingVertical: 5,
              gap: 2,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radii.control,
              opacity: pressed ? 0.72 : 1,
              zIndex: 1,
            })}
          >
            <item.icon
              size={18}
              color={item.active ? c.brand : c.muted}
              strokeWidth={item.active ? 2 : 1.75}
            />
            <Text
              numberOfLines={1}
              style={{
                fontSize: 10,
                lineHeight: 13,
                letterSpacing: 0.25,
                fontFamily: item.active ? fonts.semibold : fonts.medium,
                color: item.active ? c.text : c.muted,
              }}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
