import { useTranslation } from '@/hooks/useTranslation';
import { useMapStore } from '@/store/useMapStore';
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ActionRow } from '~/components/ui/ActionRow';
import { Button } from '~/components/ui/Button';
import { SmoothContent } from '~/components/ui/Motion';
import { SkeletonPanelHeader } from '~/components/ui/Skeleton';
import { ModeIcon } from '~/components/ui/transit/ModeIcon';
import { RouteDestination } from '~/components/ui/transit/RouteDestination';
import { TransitLabel } from '~/components/ui/transit/TransitLabel';
import { fonts, useTheme } from '~/lib/theme';
import { useSheetPanHandlers } from './sheet-pan';

const compactIconStyle = { width: 34, height: 34, minWidth: 34, minHeight: 34 } as const;

export function PanelHeader({
  title,
  subtitle,
  routeLabel,
  mode,
  color,
  actions,
  headerActions,
  boarding = 'none',
  variant = 'regular',
  bkk = false,
  loading = false,
  skeletonHasRoute = false,
}: {
  bkk?: boolean;
  title?: string | null;
  subtitle?: string | null;
  routeLabel?: string | null;
  mode?: string | null;
  color?: string | null;
  actions?: ReactNode;
  headerActions?: ReactNode;
  boarding?: 'none' | 'front-door';
  variant?: 'compact' | 'regular';
  loading?: boolean;
  skeletonHasRoute?: boolean;
}) {
  const c = useTheme();
  const { t } = useTranslation();
  const panHandlers = useSheetPanHandlers();

  return (
    <View
      {...panHandlers}
      style={{
        backgroundColor: c.card,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        paddingHorizontal: 12,
        paddingVertical: 6,
        gap: 4,
      }}
    >
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 34 }}>
        {loading ? (
          <SkeletonPanelHeader hasRouteBadge={skeletonHasRoute} hasSubtitle={variant !== 'compact'} />
        ) : (
          <SmoothContent
            subtle
            style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: 8, alignItems: 'center' }}
          >
            {!routeLabel && variant !== 'compact' && (
              <ModeIcon mode={mode} size={18} color={c.secondary} />
            )}
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              {routeLabel ? (
                <RouteDestination
                  bkk={bkk}
                  leading="mode"
                  size="compact"
                  boarding={boarding}
                  label={routeLabel}
                  mode={mode}
                  color={color}
                  destination={title || t('details')}
                  lines={2}
                />
              ) : (
                <TransitLabel
                  html={title || t('details')}
                  placeName
                  accessibilityRole="header"
                  style={{
                    fontFamily: fonts.semibold,
                    fontSize: 17,
                    lineHeight: 22,
                    letterSpacing: -0.2,
                  }}
                />
              )}
              {!!subtitle && (
                <TransitLabel
                  html={subtitle}
                  numberOfLines={1}
                  style={{ fontSize: 12.5, lineHeight: 16, color: c.muted }}
                />
              )}
            </View>
          </SmoothContent>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          {headerActions}
          <Button
            icon={X}
            iconSize={17}
            size="icon"
            label={t('close')}
            onPress={useMapStore.getState().clearSelection}
            variant="ghost"
            style={compactIconStyle}
          />
        </View>
      </View>
      {actions && <ActionRow>{actions}</ActionRow>}
    </View>
  );
}
