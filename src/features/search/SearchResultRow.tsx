import { cleanTransitPlaceName } from '@/lib/transit/labels';
import { useTransitPrefetch } from '~/hooks/useTransitPrefetch';
import { ChevronRight } from 'lucide-react-native';
import { Platform, View } from 'react-native';
import { ListRow } from '~/components/ui/ListRow';
import { Text } from '~/components/ui/Text';
import { ModeIcon } from '~/components/ui/transit/ModeIcon';
import { RouteBadge } from '~/components/ui/transit/RouteBadge';
import { RouteDestination } from '~/components/ui/transit/RouteDestination';
import { TransitLabel } from '~/components/ui/transit/TransitLabel';
import { fonts, radii, useTheme } from '~/lib/theme';
import type { SearchResult } from './search-results';

export function SearchResultRow({
  item,
  id,
  active,
  onActivate,
  onSelect,
}: {
  item: SearchResult;
  id: string;
  active: boolean;
  onActivate: () => void;
  onSelect: () => void;
}) {
  const c = useTheme();
  const prefetch = useTransitPrefetch();
  return (
    <ListRow
      nativeID={id}
      accessibilityRole={Platform.OS === 'web' ? 'option' : 'button'}
      aria-selected={active}
      accessibilityState={{ selected: active }}
      accessibilityLabel={cleanTransitPlaceName(item.title)}
      onHoverIn={() => {
        onActivate();
        prefetch(item.prefetch);
      }}
      onFocus={() => prefetch(item.prefetch)}
      onPressIn={() => prefetch(item.prefetch)}
      onPress={onSelect}
      style={({ pressed }) => [
        {
          paddingHorizontal: 14,
          paddingVertical: 11,
          minHeight: 58,
          borderBottomWidth: 1,
          borderColor: c.border,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 11,
          backgroundColor: pressed ? c.raised : active ? c.surface : 'transparent',
        },
      ]}
    >
      {!item.routeLabel && (
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: radii.control,
            backgroundColor: c.surface,
            borderWidth: 1,
            borderColor: c.border,
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <ModeIcon mode={item.mode} size={15} color={c.secondary} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        {item.routeLabel ? (
          <RouteDestination
            boarding={item.frontDoor ? 'front-door' : 'none'}
            label={item.routeLabel}
            mode={item.mode}
            color={item.color}
            destination={item.title}
            lines={0}
          />
        ) : (
          <TransitLabel
            html={item.title}
            placeName
            style={{ fontSize: 14.5, lineHeight: 20, fontFamily: fonts.medium }}
          />
        )}
        {!!item.subtitle && (
          <Text style={{ color: c.muted, fontSize: 12.5, lineHeight: 17 }}>{item.subtitle}</Text>
        )}
        {!!item.routes?.length && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 1 }}>
            {[...item.routes]
              .sort((a, b) =>
                (a.shortName || '').localeCompare(b.shortName || '', undefined, { numeric: true }),
              )
              .slice(0, 12)
              .map((route) => (
                <RouteBadge
                  key={route.id}
                  label={route.shortName}
                  mode={route.mode}
                  color={route.color}
                  size="tiny"
                />
              ))}
            {item.routes.length > 12 && (
              <Text style={{ fontSize: 12, lineHeight: 17, fontFamily: fonts.medium, color: c.muted }}>
                +{item.routes.length - 12}
              </Text>
            )}
          </View>
        )}
        {!item.routes?.length && !!item.modes?.length && (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {item.modes.slice(0, 4).map((mode) => (
              <ModeIcon key={mode} mode={mode} size={12} color={c.muted} />
            ))}
          </View>
        )}
      </View>
      <ChevronRight size={14} color={active ? c.brand : c.muted} />
    </ListRow>
  );
}
