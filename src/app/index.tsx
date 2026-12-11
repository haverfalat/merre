import { OfflineGate } from '~/features/tickets/components/OfflineGate';
import {
  WorkspaceNavigation,
  WORKSPACE_NAV_HEIGHT,
} from '~/features/workspace/WorkspaceNavigation';
import { DesktopToolbar, DESKTOP_TOOLBAR } from '~/features/workspace/DesktopToolbar';
import { ModeStrip } from '~/features/workspace/ModeStrip';
import { PlannerHeader } from '~/features/planner/PlannerHeader';
import { usePlannerStore } from '~/store/usePlannerStore';
import { useTranslation } from '@/hooks/useTranslation';
import { DEFAULT_SHEET_FRACTION, mobileSheetHeight } from '@/lib/mobile-sheet';
import { desktopPanelWidth, MAP_PANEL_LAYOUT } from '~/lib/map-layout';
import { useMapStore } from '@/store/useMapStore';
import { useUIStore } from '@/store/useUIStore';
import { TRANSIT_MODES } from '@/lib/transit/modes';
import Head from 'expo-router/head';
import { SlidersHorizontal } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { MapErrorBoundary } from '~/components/MapErrorBoundary';
import { DetailsSheet } from '~/components/panels/DetailsSheet';
import { Presence } from '~/components/ui/Presence';
import { Backdrop } from '~/components/ui/ModalFrame';
import { Text } from '~/components/ui/Text';
import { MapControls } from '~/features/map/MapControls';
import { StopMapCard } from '~/features/map/StopMapCard';
import { TransitMap } from '~/features/map/TransitMap';
import { useMapData } from '~/features/map/useMapData';
import { SearchHeader } from '~/features/search/SearchHeader';
import { SettingsModal } from '~/features/settings/SettingsModal';
import { useLocation } from '~/hooks/useLocation';
import { useOnline } from '~/hooks/useOnline';
import { useSelectionLink } from '~/hooks/useSelectionLink';
import { useViewport } from '~/hooks/useViewport';
import { feedback } from '~/lib/feedback';
import { elevation, fonts, radii, useTheme } from '~/lib/theme';
import { dismissStopPreview, useStopPreview } from '~/store/useStopPreview';

export default function TransitScreen() {
  const { t } = useTranslation();
  const { width, height, top, insets } = useViewport();
  const desktop = width >= (Platform.OS === 'web' ? MAP_PANEL_LAYOUT.breakpoint : 768);
  const panelWidth = desktopPanelWidth(width);
  const webDesktop = desktop && Platform.OS === 'web';
  const railOffset = webDesktop ? DESKTOP_TOOLBAR.railWidth : 0;
  const panelInset = webDesktop ? DESKTOP_TOOLBAR.inset : 0;
  const c = useTheme();
  const planning = usePlannerStore((state) => state.open);
  const trip = useMapStore((s) => s.selectedVehicle);
  const stop = useMapStore((s) => s.selectedStopId);
  const route = useMapStore((s) => s.selectedRouteId);
  const selectedModes = useMapStore((s) => s.selectedModes);
  const hasStopPreview = useStopPreview((s) => !!s.stop);
  const fraction = useUIStore((s) => s.mobileSheetFraction);
  const focused = useUIStore((s) => s.searchFocused);
  const online = useOnline();
  const selected = !!(planning || trip || stop || route);
  const [modeStripOpen, setModeStripOpen] = useState(webDesktop);
  const [navigationHeight, setNavigationHeight] = useState(WORKSPACE_NAV_HEIGHT);

  // Keep the Android dock independent of detail selections and layout animations.
  const androidDock = Platform.OS === 'android' && !desktop;
  const showMobileNav = !desktop && !focused && (androidDock || (!selected && !hasStopPreview));
  const navigationInset = showMobileNav ? navigationHeight + insets.bottom : insets.bottom;
  const sheetBottom = androidDock && showMobileNav ? navigationInset : 0;

  const mobileTopClearance = insets.top + (planning ? 10 : 62);
  const sheetViewport = desktop
    ? Math.max(0, height - insets.top - insets.bottom)
    : Math.max(0, height - mobileTopClearance - sheetBottom);

  const bottom =
    !desktop && selected && !focused
      ? sheetBottom + mobileSheetHeight(sheetViewport, fraction, sheetViewport < 460)
      : navigationInset;

  const data = useMapData();
  const location = useLocation();
  useSelectionLink();

  const vehicleCount = data.markers.features.length;
  const filteredModeCount =
    selectedModes.length < TRANSIT_MODES.length ? selectedModes.length : 0;
  const desktopLeftOccupied = webDesktop
    ? railOffset + (selected ? panelInset + panelWidth : 0)
    : desktop && (selected || focused)
      ? panelWidth
      : 0;

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      const ui = useUIStore.getState();
      const map = useMapStore.getState();
      if (ui.searchFocused) {
        ui.setSearchFocused(false);
        Keyboard.dismiss();
        return true;
      }
      const planner = usePlannerStore.getState();
      if (planner.returnToJourney) {
        planner.resumeJourney();
        return true;
      }
      if (planner.open) {
        if (planner.detail) planner.showResults();
        else planner.close();
        return true;
      }
      if (useStopPreview.getState().stop) {
        dismissStopPreview();
        return true;
      }
      if (map.selectedStopId || map.selectedRouteId || map.selectedVehicle) {
        map.clearSelection();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, []);

  useEffect(
    () =>
      useMapStore.subscribe((s, previous) => {
        const cleared = !s.selectedVehicle && !s.selectedStopId && !s.selectedRouteId;
        const hadSelection =
          previous.selectedVehicle || previous.selectedStopId || previous.selectedRouteId;
        if (cleared && hadSelection) {
          useUIStore.getState().setMobileSheetFraction(DEFAULT_SHEET_FRACTION);
          if (usePlannerStore.getState().returnToJourney)
            usePlannerStore.setState({ returnToJourney: false });
        }
      }),
    [],
  );

  useEffect(
    () =>
      useMapStore.subscribe((s) => {
        if (s.selectedVehicle || s.selectedStopId || s.selectedRouteId) dismissStopPreview();
        if (!s.selectedStopId && useStopPreview.getState().board)
          useStopPreview.setState({ board: null });
      }),
    [],
  );

  const mobileModeToggle =
    !desktop && !planning ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('filter_modes')}
        accessibilityState={{ expanded: modeStripOpen }}
        onPress={() => {
          feedback();
          setModeStripOpen((v) => !v);
        }}
        style={({ pressed }) => ({
          height: 32,
          minWidth: 32,
          paddingHorizontal: 7,
          marginRight: 2,
          borderRadius: radii.control,
          backgroundColor:
            modeStripOpen || filteredModeCount > 0
              ? c.brandMuted
              : pressed
                ? c.raised
                : c.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
        })}
      >
        <SlidersHorizontal
          size={14}
          color={modeStripOpen || filteredModeCount > 0 ? c.brand : c.secondary}
        />
        {filteredModeCount > 0 && (
          <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: c.brand }}>
            {filteredModeCount}
          </Text>
        )}
      </Pressable>
    ) : undefined;

  const mobileNavStyle = { position: 'absolute', left: 0, right: 0, bottom: 0 } as const;
  const mobileNav = !desktop && (
    <View
      pointerEvents="box-none"
      onLayout={(event) => {
        const measuredHeight = event.nativeEvent.layout.height;
        if (measuredHeight > 0) {
          setNavigationHeight(Math.max(WORKSPACE_NAV_HEIGHT, measuredHeight - insets.bottom));
        }
      }}
    >
      <WorkspaceNavigation desktop={false} bottom={insets.bottom} />
    </View>
  );

  return (
    <View
      style={[
        { flex: 1, backgroundColor: c.background },
        Platform.OS === 'web' && { position: 'absolute', left: 0, right: 0, top, height },
      ]}
    >
      <Head>
        <title>{t('app_title')}</title>
        <meta name="description" content={t('app_description')} />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={c.card} />
      </Head>
      <MapErrorBoundary>
        <TransitMap
          data={data}
          location={location}
          bottomInset={bottom}
          topInset={insets.top}
          rightInset={insets.right}
          leftInset={insets.left + desktopLeftOccupied}
        />
      </MapErrorBoundary>
      <MapControls
        data={data}
        location={location}
        bottom={bottom}
        height={height}
        desktop={desktop}
        leftOffset={desktopLeftOccupied}
        safeInsets={insets}
      />
      {/* Desktop bottom-left Live Telemetry & Quick Mode Filter Strip */}
      {webDesktop && !planning && !focused && (
        <Presence
          visible={modeStripOpen}
          preset="popup"
          pointerEvents="box-none"
          {...({ className: 'merre-hud-glide' } as object)}
          style={{
            position: 'absolute',
            left: insets.left + desktopLeftOccupied + 12,
            right: insets.right + 68,
            bottom: insets.bottom + 12,
            alignItems: 'flex-start',
            zIndex: 2,
          }}
        >
          <ModeStrip
            vehicleCount={vehicleCount}
            loading={data.vehicles.isFetching}
            online={online}
            hasError={data.vehicles.isError}
          />
        </Presence>
      )}
      <StopMapCard
        width={width}
        height={height}
        topInset={insets.top}
        bottomInset={desktop ? insets.bottom : Math.max(12, insets.bottom, sheetBottom)}
        leftInset={desktop ? insets.left + railOffset + panelInset + (selected ? panelWidth : 0) : 0}
      />
      {!desktop && (
        <DetailsSheet
          location={location}
          desktop={desktop}
          height={sheetViewport}
          bottom={sheetBottom}
          bottomInset={sheetBottom ? 0 : insets.bottom}
          left={insets.left}
          right={insets.right}
        />
      )}
      {focused && (
        <Backdrop
          label={t('cancel_search')}
          color="#00000044"
          onPress={() => {
            useUIStore.getState().setSearchFocused(false);
            Keyboard.dismiss();
          }}
        />
      )}
      {webDesktop && (
        <Presence
          visible={selected}
          preset="sidebar"
          testID="desktop-details-panel"
          style={{
            position: 'absolute',
            top: insets.top + DESKTOP_TOOLBAR.inset + DESKTOP_TOOLBAR.height + DESKTOP_TOOLBAR.gap,
            left: insets.left + railOffset + panelInset,
            bottom: insets.bottom + panelInset,
            width: panelWidth,
            backgroundColor: c.card,
            borderRadius: radii.card,
            overflow: 'hidden',
            boxShadow: elevation.panel,
            zIndex: 2,
          }}
        >
          {planning && <PlannerHeader docked />}
          <DetailsSheet
            location={location}
            desktop
            keepVisibleDuringSearch
            height={sheetViewport}
            bottom={0}
            left={insets.left}
            right={insets.right}
          />
        </Presence>
      )}
      {!webDesktop && (desktop || !planning) && (
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={
            Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined
          }
          style={{
            position: 'absolute',
            left: insets.left + (desktop ? 0 : 10),
            right: desktop ? undefined : insets.right + 10,
            width: desktop ? panelWidth : undefined,
            top: insets.top + (desktop ? 0 : 10),
            bottom: desktop
              ? selected || focused
                ? insets.bottom
                : undefined
              : focused
                ? insets.bottom + 10
                : undefined,
            backgroundColor: desktop ? c.card : 'transparent',
            gap: desktop ? 0 : 6,
            ...(desktop
              ? {
                  overflow: 'hidden',
                  boxShadow: elevation.panel,
                }
              : {}),
          }}
        >
          {desktop && <WorkspaceNavigation desktop />}
          {desktop && planning ? (
            <PlannerHeader docked />
          ) : (
            <SearchHeader docked={desktop} trailingAction={mobileModeToggle} />
          )}
          {!desktop && !focused && !planning && (
            <Presence visible={modeStripOpen} preset="dropdown">
              <ModeStrip
                compact
                vehicleCount={vehicleCount}
                loading={data.vehicles.isFetching}
                online={online}
                hasError={data.vehicles.isError}
              />
            </Presence>
          )}
          {desktop && (
            <DetailsSheet
              location={location}
              desktop
              height={sheetViewport}
              bottom={0}
              left={insets.left}
              right={insets.right}
            />
          )}
        </KeyboardAvoidingView>
      )}
      {webDesktop && (
        <DesktopToolbar
          width={panelWidth}
          top={insets.top}
          left={insets.left}
          bottom={insets.bottom}
          modeStripOpen={modeStripOpen}
          onToggleModeStrip={() => setModeStripOpen((v) => !v)}
          filteredModeCount={filteredModeCount}
        />
      )}
      {androidDock ? (
        <View
          collapsable={false}
          pointerEvents="box-none"
          style={[mobileNavStyle, { zIndex: 3, display: showMobileNav ? 'flex' : 'none' }]}
        >
          {mobileNav}
        </View>
      ) : (
        <Presence visible={showMobileNav} preset="sheet" pointerEvents="box-none" style={mobileNavStyle}>
          {mobileNav}
        </Presence>
      )}
      <SettingsModal />
      <OfflineGate />
    </View>
  );
}
