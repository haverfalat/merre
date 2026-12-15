import * as Brightness from 'expo-brightness';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Button } from '~/components/ui/Button';
import { Text } from '~/components/ui/Text';
import { fonts, useTheme } from '~/lib/theme';
import { useTranslation } from '~/hooks/useTranslation';
import { useTicketAccounts } from '~/lib/tickets/accounts.native';
import { clearTicketPresentation, useTicketPresentation } from '~/lib/tickets/presentation.native';

export default function PresentationScreen() {
  useKeepAwake();
  const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string }>();
  const { items, incomplete, id: currentId } = useTicketPresentation();
  const [page, setPage] = useState(0);
  const presentation = items[page]?.presentation;
  const monotonicExpiresAt = items[page]?.monotonicExpiresAt ?? 0;
  const currentExpiry = useRef(monotonicExpiresAt);
  useEffect(() => {
    currentExpiry.current = monotonicExpiresAt;
  }, [monotonicExpiresAt]);
  const accounts = useTicketAccounts((s) => s.accounts);
  const { t } = useTranslation();
  const c = useTheme();
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [now, setNow] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(() => performance.now());
  const [failed, setFailed] = useState(false);
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    // Clear in the unmount cleanup, after the closing transition finishes.
    if (returnTo === 'tickets') router.dismissTo('/tickets');
    else if (router.canGoBack()) router.back();
    else router.replace('/tickets');
  };
  useEffect(() => {
    // Preserve the original brightness across every page of this presentation.
    let previous: number | null = null;
    let alive = true;
    void Brightness.getBrightnessAsync()
      .then(async (value) => {
        previous = value;
        if (alive) await Brightness.setBrightnessAsync(1);
      })
      .catch(() => {});
    const subscription = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      setNow(Date.now());
      setElapsed(performance.now());
      if (previous !== null)
        void Brightness.setBrightnessAsync(
          state === 'active' && performance.now() < currentExpiry.current ? 1 : previous,
        ).catch(() => {});
    });
    const interval = setInterval(() => {
      setNow(Date.now());
      setElapsed(performance.now());
    }, 500);
    return () => {
      alive = false;
      subscription.remove();
      clearInterval(interval);
      if (previous !== null) void Brightness.setBrightnessAsync(previous).catch(() => {});
    };
  }, []);
  useEffect(() => () => clearTicketPresentation(id), [id]);
  const valid =
    presentation &&
    currentId === id &&
    accounts.some((a) => a.id === presentation.accountId) &&
    now < presentation.expiresAt &&
    elapsed < monotonicExpiresAt;
  const centerStyle = presentation?.embeddedClose
    ? '<style>html,body{margin:0;min-height:100vh}body{display:flex;flex-direction:column;justify-content:center;align-items:center}</style>'
    : '<style>html,body{margin:0;min-height:100vh;background:#fff}body{display:flex;justify-content:center;align-items:center}main{width:100%;max-width:900px;margin:0 auto;padding:12px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center}img{display:block;max-width:100%;height:auto;margin:0 auto 12px}img:last-child{margin-bottom:0}</style>';
  const html = presentation?.html
    .replace('</head>', `${centerStyle}</head>`)
    .replace(
      '</body>',
      `<script>window.addEventListener('budapestgo:close',function(){window.ReactNativeWebView.postMessage('close');});</script></body>`,
    );
  const showHeaderBar = !presentation?.embeddedClose || !valid || failed;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.card }}>
      <StatusBar hidden />
      {showHeaderBar && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 6,
            minHeight: 44,
            backgroundColor: c.card,
            borderBottomWidth: 1,
            borderColor: c.border,
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontFamily: fonts.semibold,
              fontSize: 15,
              lineHeight: 20,
              color: c.text,
            }}
          >
            {presentation?.title || t('tickets_wallet')}
          </Text>
          <Button
            icon={X}
            iconSize={17}
            variant="ghost"
            label={t('tickets_close')}
            size="icon"
            onPress={close}
            style={{ width: 34, height: 34, minWidth: 34, minHeight: 34 }}
          />
        </View>
      )}
      {valid && foreground && !failed ? (
        <WebView
          key={page}
          source={{ html: html! }}
          style={{ flex: 1, backgroundColor: '#fff' }}
          originWhitelist={['about:*', 'data:*']}
          onShouldStartLoadWithRequest={(request) =>
            request.url === 'about:blank' ||
            request.url.startsWith('about:srcdoc') ||
            request.url.startsWith('data:text/html')
          }
          javaScriptEnabled
          domStorageEnabled={false}
          incognito
          cacheEnabled={false}
          mixedContentMode="never"
          allowFileAccess={false}
          allowUniversalAccessFromFileURLs={false}
          setSupportMultipleWindows={false}
          onMessage={(event) => {
            if (event.nativeEvent.data === 'close') close();
          }}
          onError={() => setFailed(true)}
        />
      ) : (
        <View
          style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 }}
        >
          <Text accessibilityLiveRegion="polite" style={{ color: c.text, fontSize: 15, lineHeight: 22 }}>
            {failed
              ? t('tickets_error')
              : !presentation
                ? t('tickets_missing_presentation')
                : now >= presentation.expiresAt || elapsed >= monotonicExpiresAt
                  ? t('tickets_expired')
                  : foreground && !valid
                    ? t('tickets_missing_presentation')
                    : ''}
          </Text>
        </View>
      )}
      {(items.length > 1 || incomplete) && (
        <View
          style={{
            padding: 12,
            gap: 8,
            backgroundColor: c.card,
            borderTopWidth: 1,
            borderColor: c.border,
          }}
        >
          {incomplete && (
            <Text style={{ color: c.danger, fontSize: 14, lineHeight: 20 }}>
              {t('tickets_batch_incomplete', incomplete)}
            </Text>
          )}
          {items.length > 1 && (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Button
                style={{ flexGrow: 1, flexBasis: 100 }}
                label={t('tickets_previous')}
                disabled={page === 0}
                onPress={() => {
                  setFailed(false);
                  setPage(page - 1);
                }}
              />
              <Text
                style={{
                  color: c.secondary,
                  fontFamily: fonts.medium,
                  fontVariant: ['tabular-nums'],
                  textAlign: 'center',
                  flexShrink: 0,
                }}
              >
                {page + 1} / {items.length}
              </Text>
              <Button
                style={{ flexGrow: 1, flexBasis: 100 }}
                label={t('tickets_next')}
                disabled={page === items.length - 1}
                onPress={() => {
                  setFailed(false);
                  setPage(page + 1);
                }}
              />
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}
