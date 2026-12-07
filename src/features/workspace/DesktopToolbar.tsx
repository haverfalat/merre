import { Compass, Layers, Moon, Route, Settings, Sun } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { BrandMark } from '~/components/ui/BrandMark';
import { Text } from '~/components/ui/Text';
import { SearchHeader } from '~/features/search/SearchHeader';
import { useTranslation } from '~/hooks/useTranslation';
import { feedback } from '~/lib/feedback';
import { MAP_PANEL_LAYOUT } from '~/lib/map-layout';
import { elevation, fonts, radii, useTheme } from '~/lib/theme';
import { usePlannerStore } from '~/store/usePlannerStore';
import { useUIStore } from '~/store/useUIStore';
import { dismissWorkspaceSearch, showWorkspaceMap, showWorkspaceSettings } from './actions';

export const DESKTOP_TOOLBAR = {
  inset: 12,
  height: 44,
  gap: 10,
  railWidth: MAP_PANEL_LAYOUT.railWidth,
} as const;

function RailItem({
  icon: Icon,
  label,
  active = false,
  badge,
  onPress,
}: {
  icon: typeof Compass;
  label: string;
  active?: boolean;
  badge?: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={() => {
        feedback();
        onPress();
      }}
      style={({ pressed }) => ({
        width: DESKTOP_TOOLBAR.railWidth - 10,
        minHeight: 48,
        paddingVertical: 6,
        borderRadius: radii.control,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        backgroundColor: pressed ? c.raised : active ? c.surface : 'transparent',
      })}
    >
      <View style={{ position: 'relative' }}>
        <Icon size={18} strokeWidth={active ? 2 : 1.7} color={active ? c.brand : c.secondary} />
        {!!badge && (
          <View
            style={{
              position: 'absolute',
              top: -4,
              right: -7,
              minWidth: 14,
              height: 14,
              paddingHorizontal: 3,
              borderRadius: radii.badge,
              backgroundColor: c.brand,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 9, fontFamily: fonts.semibold, color: c.onAccent }}>{badge}</Text>
          </View>
        )}
      </View>
      <Text
        numberOfLines={1}
        style={{
          fontSize: 9.5,
          lineHeight: 12,
          fontFamily: active ? fonts.semibold : fonts.medium,
          letterSpacing: 0.2,
          color: active ? c.text : c.muted,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function DesktopToolbar({
  width,
  top,
  left,
  bottom = 0,
  modeStripOpen = true,
  onToggleModeStrip,
  filteredModeCount,
}: {
  width: number;
  top: number;
  left: number;
  bottom?: number;
  modeStripOpen?: boolean;
  onToggleModeStrip?: () => void;
  filteredModeCount?: number;
}) {
  const c = useTheme();
  const theme = useUIStore((s) => s.theme);
  const { t } = useTranslation();
  const planning = usePlannerStore((state) => state.open);

  return (
    <>
      {/* Clean borderless Left Command Rail */}
      <View
        testID="desktop-command-rail"
        style={{
          position: 'absolute',
          top,
          left,
          bottom,
          width: DESKTOP_TOOLBAR.railWidth,
          backgroundColor: c.card,
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingVertical: 6,
          boxShadow: elevation.panel,
          zIndex: 4,
        }}
      >
        <View style={{ width: '100%', alignItems: 'center', gap: 4 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workspace_map')}
            onPress={() => {
              feedback();
              showWorkspaceMap();
            }}
            style={({ pressed }) => ({
              width: DESKTOP_TOOLBAR.railWidth - 10,
              height: 46,
              borderRadius: radii.control,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 4,
              backgroundColor: pressed ? c.surface : 'transparent',
            })}
          >
            <BrandMark size={25} />
          </Pressable>

          <RailItem
            icon={Compass}
            label={t('workspace_map')}
            active={!planning}
            onPress={showWorkspaceMap}
          />
          <RailItem
            icon={Route}
            label={t('workspace_plan')}
            active={planning}
            onPress={() => {
              dismissWorkspaceSearch();
              if (planning) usePlannerStore.getState().close();
              else usePlannerStore.getState().openPlanner();
            }}
          />
          {onToggleModeStrip && (
            <RailItem
              icon={Layers}
              label={t('route')}
              active={modeStripOpen}
              badge={filteredModeCount ? String(filteredModeCount) : undefined}
              onPress={onToggleModeStrip}
            />
          )}
        </View>

        <View style={{ width: '100%', alignItems: 'center', gap: 4 }}>
          <RailItem
            icon={theme === 'dark' ? Sun : Moon}
            label={t(theme === 'dark' ? 'light' : 'dark')}
            onPress={() => useUIStore.getState().toggleTheme()}
          />
          <RailItem
            icon={Settings}
            label={t('settings')}
            onPress={showWorkspaceSettings}
          />
        </View>
      </View>

      {/* Command Search Header docked cleanly beside the Command Rail */}
      <View
        pointerEvents="box-none"
        testID="desktop-toolbar"
        style={{
          position: 'absolute',
          top: top + DESKTOP_TOOLBAR.inset,
          left: left + DESKTOP_TOOLBAR.railWidth + DESKTOP_TOOLBAR.inset,
          width,
          zIndex: 3,
        }}
      >
        <SearchHeader floating />
      </View>
    </>
  );
}
