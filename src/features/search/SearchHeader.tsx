import { useTransitPrefetch } from '~/hooks/useTransitPrefetch';
import { useTranslation } from '@/hooks/useTranslation';
import { DEFAULT_SHEET_FRACTION } from '@/lib/mobile-sheet';
import { useUIStore } from '@/store/useUIStore';
import { Loader2, Search, X } from 'lucide-react-native';
import { useEffect, useId, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  FlatList,
  Keyboard,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { Easing, FadeInDown, FadeOutUp, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { Presence } from '~/components/ui/Presence';
import { Button } from '~/components/ui/Button';
import { BrandMark } from '~/components/ui/BrandMark';
import { Empty } from '~/components/ui/Empty';
import { SpinView } from '~/components/ui/Motion';
import { Section } from '~/components/ui/Section';
import { RefreshSkeleton, SkeletonRows } from '~/components/ui/Skeleton';
import { Text } from '~/components/ui/Text';
import { feedback } from '~/lib/feedback';
import { elevation, fonts, radii, useTheme } from '~/lib/theme';
import type { SearchResult } from './search-results';
import { SearchResultRow } from './SearchResultRow';
import { useTransitSearch } from './useTransitSearch';
import { useViewport } from '~/hooks/useViewport';

const searchEnter = FadeInDown.duration(180)
  .easing(Easing.bezier(0.16, 1, 0.3, 1))
  .withInitialValues({ translateY: -8 })
  .reduceMotion(ReduceMotion.System);
const searchExit = FadeOutUp.duration(130)
  .withTargetValues({ translateY: -6 })
  .reduceMotion(ReduceMotion.System);
const searchLayout = LinearTransition.duration(180)
  .easing(Easing.bezier(0.16, 1, 0.3, 1))
  .reduceMotion(ReduceMotion.System);

export function SearchHeader({
  docked = false,
  floating = false,
  trailingAction,
}: {
  docked?: boolean;
  floating?: boolean;
  trailingAction?: ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const listId = useId();
  const root = useRef<ComponentRef<typeof View>>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const list = useRef<FlatList<SearchResult>>(null);
  const focused = useUIStore((s) => s.searchFocused);
  useEffect(() => {
    if (focused) input.current?.focus();
  }, [focused]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !focused) return;
    const subscription = Keyboard.addListener('keyboardDidHide', () => {
      useUIStore.getState().setSearchFocused(false);
      input.current?.blur();
      setActive(-1);
    });
    return () => subscription.remove();
  }, [focused]);

  // Quick '/' keyboard shortcut on web to focus command search
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      useUIStore.getState().setSearchFocused(true);
      input.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const { t } = useTranslation();
  const c = useTheme();
  const viewport = useViewport();
  const grow = focused && !floating;
  const { results, searching, failed, retry } = useTransitSearch(query, focused);
  const prefetch = useTransitPrefetch();
  useEffect(() => {
    if (!focused || searching) return;
    const timer = setTimeout(() => {
      results.slice(0, 2).forEach((item) => prefetch(item.prefetch));
    }, 250);
    return () => clearTimeout(timer);
  }, [focused, searching, results, prefetch]);
  useEffect(() => {
    if (focused && active >= 0) prefetch(results[active]?.prefetch);
  }, [active, focused, results, prefetch]);
  const dismiss = () => {
    setActive(-1);
    useUIStore.getState().setSearchFocused(false);
    input.current?.blur();
    Keyboard.dismiss();
  };
  const select = (result: SearchResult) => {
    feedback();
    result.select();
    useUIStore.getState().setMobileSheetFraction(DEFAULT_SHEET_FRACTION);
    setQuery('');
    dismiss();
  };
  useEffect(() => {
    if (!focused || Platform.OS !== 'web') return;
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !(root.current as unknown as HTMLElement)?.contains(event.target)
      ) {
        useUIStore.getState().setSearchFocused(false);
        input.current?.blur();
        setActive(-1);
      }
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [focused]);
  return (
    <Animated.View
      ref={root}
      pointerEvents="box-none"
      layout={Platform.OS === 'web' ? undefined : searchLayout}
      style={{ flexGrow: grow ? 1 : 0, flexShrink: 1, flexBasis: grow ? 0 : 'auto', minHeight: 0 }}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: docked ? c.surface : c.card,
            borderWidth: focused ? 1 : 0,
            borderColor: focused ? c.brand : 'transparent',
          },
          docked && { margin: 10, boxShadow: 'none' },
        ]}
      >
        <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
          {searching && focused && query ? (
            <SpinView spinning>
              <Loader2 size={17} color={c.brand} />
            </SpinView>
          ) : focused || docked || floating ? (
            <Search size={17} color={focused ? c.brand : c.muted} />
          ) : (
            <BrandMark size={22} />
          )}
        </View>
        <TextInput
          ref={input}
          role="combobox"
          aria-expanded={focused && !!query.trim()}
          aria-busy={searching}
          {...(Platform.OS === 'web'
            ? {
                'aria-controls': focused && query.trim() ? listId : undefined,
                'aria-autocomplete': 'list',
                'aria-activedescendant':
                  focused && active >= 0 && results[active] ? `${listId}-${active}` : undefined,
              }
            : {})}
          accessibilityState={{ expanded: focused && !!query.trim(), busy: searching }}
          accessibilityLabel={t('search_placeholder')}
          placeholder={t('search_placeholder')}
          placeholderTextColor={c.muted}
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            setActive(-1);
            useUIStore.getState().setSearchFocused(true);
          }}
          onFocus={() => useUIStore.getState().setSearchFocused(true)}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => {
            if (results[active < 0 ? 0 : active]) select(results[active < 0 ? 0 : active]);
          }}
          onKeyPress={(event) => {
            const key = event.nativeEvent.key;
            if (key === 'Escape') {
              event.preventDefault();
              dismiss();
            }
            if ((key === 'ArrowDown' || key === 'ArrowUp') && results.length) {
              event.preventDefault();
              const direction = key === 'ArrowDown' ? 1 : -1;
              const next =
                active < 0
                  ? direction > 0
                    ? 0
                    : results.length - 1
                  : (active + direction + results.length) % results.length;
              setActive(next);
              list.current?.scrollToIndex({ index: next, viewPosition: 0.5 });
            }
          }}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 40,
            fontFamily: fonts.regular,
            fontSize: 15,
            color: c.text,
          }}
        />
        {Platform.OS === 'web' && floating && !focused && !query && (
          <View
            accessible={false}
            style={{
              height: 22,
              minWidth: 22,
              paddingHorizontal: 6,
              marginRight: 8,
              borderRadius: radii.badge,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: c.muted }}>/</Text>
          </View>
        )}
        {!!query && (
          <Button
            variant="ghost"
            size="icon"
            icon={X}
            label={t('clear_search')}
            onPress={() => {
              setQuery('');
              setActive(-1);
              input.current?.focus();
            }}
            style={styles.icon}
          />
        )}
        {focused && !floating && (
          <Button variant="ghost" size="small" label={t('cancel')} onPress={dismiss} />
        )}
        {!focused && trailingAction}
      </View>
      <Presence
        visible={focused && !!query.trim()}
        preset="dropdown"
        testID="search-results-panel"
        entering={searchEnter}
        exiting={searchExit}
        style={[
          styles.results,
          {
            backgroundColor: c.card,
            borderColor: c.border,
            ...(docked ? { marginTop: 0, borderWidth: 0, borderRadius: 0, boxShadow: 'none' } : {}),
            ...(floating
              ? {
                  position: 'absolute',
                  top: 50,
                  left: 0,
                  right: 0,
                  marginTop: 0,
                  flexGrow: 0,
                  flexBasis: 'auto',
                  height: Math.max(
                    0,
                    Math.min(480, viewport.height - viewport.insets.top - viewport.insets.bottom - 88),
                  ),
                }
              : {}),
          },
        ]}
      >
        <FlatList
          ref={list}
          nativeID={listId}
          accessibilityRole={Platform.OS === 'web' ? 'listbox' : 'list'}
          accessibilityLabel={t('search_results')}
          data={results}
          style={{ flex: 1, minHeight: 0 }}
          keyExtractor={(r) => r.key}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={12}
          onScrollToIndexFailed={({ averageItemLength, index }) =>
            list.current?.scrollToOffset({ offset: averageItemLength * index })
          }
          ListEmptyComponent={
            searching ? (
              <SkeletonRows variant="search" count={5} />
            ) : !failed ? (
              <Empty message={t('no_results')} />
            ) : undefined
          }
          ListFooterComponent={
            <>
              {failed && (
                <View style={{ padding: 12, gap: 6, borderTopWidth: 1, borderColor: c.border }}>
                  <Text style={{ fontSize: 13, color: c.warning }}>{t('partial_search_error')}</Text>
                  <Button variant="surface" size="small" label={t('retry')} onPress={retry} style={{ alignSelf: 'flex-start' }} />
                </View>
              )}
            </>
          }
            renderItem={({ item, index }) => (
              <View>
                {(index === 0 || results[index - 1].section !== item.section) && (
                  <Section
                    title={t(item.section)}
                    style={{
                      backgroundColor: c.surface,
                      paddingTop: 8,
                      paddingBottom: 8,
                      borderBottomWidth: 1,
                      borderColor: c.border,
                    }}
                  />
                )}
                <SearchResultRow
                  item={item}
                  id={`${listId}-${index}`}
                  active={active === index}
                  onActivate={() => setActive(index)}
                  onSelect={() => select(item)}
                />
              </View>
            )}
          />
        <RefreshSkeleton active={searching && results.length > 0} />
      </Presence>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexShrink: 0,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 4,
    gap: 8,
    borderRadius: radii.card,
    boxShadow: elevation.map,
  },
  icon: { paddingHorizontal: 8 },
  results: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: 0,
    marginTop: 6,
    borderRadius: radii.card,
    overflow: 'hidden',
    boxShadow: elevation.panel,
  },
});
