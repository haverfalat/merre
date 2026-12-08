import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useTranslation } from '~/hooks/useTranslation';
import { RidePreview } from './RidePreview';
import { Button } from '~/components/ui/Button';
import { Choice } from '~/components/ui/Choice';
import { Section } from '~/components/ui/Section';
import { Text } from '~/components/ui/Text';
import { useTheme } from '~/lib/theme';
import { available, isTracking, resumeTracking, setTracking, startTestLiveActivity } from './tracking.ios';

export function RideSettings() {
  const { t, language } = useTranslation();
  const c = useTheme();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(available);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!available) return;
    const refresh = () => {
      void isTracking()
        .then(setEnabled)
        .catch(() => setError(true))
        .finally(() => setBusy(false));
    };
    refresh();
  }, []);
  return (
    <View>
      <Section title={t('ride_activity')} />
      <View style={{ paddingHorizontal: 16, gap: 8 }}>
        <Choice
          kind="checkbox"
          checked={enabled}
          disabled={!available || busy}
          label={t('ride_detection')}
          style={{ minHeight: 48, borderWidth: 1, borderColor: enabled ? c.brand : c.border }}
          onPress={async () => {
            setBusy(true);
            setError(false);
            try {
              await setTracking(!enabled, language);
              setEnabled(!enabled);
            } catch {
              setError(true);
            } finally {
              setBusy(false);
            }
          }}
        />
        <Text style={{ fontSize: 13, lineHeight: 18, color: error ? c.warning : c.muted }}>
          {t(!available ? 'ride_build' : error ? 'ride_error' : 'ride_help')}
        </Text>
        <RidePreview />
      </View>
    </View>
  );
}

export function TestLiveActivityButton() {
  const { language } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Button
        variant="surface"
        label={language === 'hu' ? 'Live Activity tesztelése' : 'Test Live Activity'}
        loading={busy}
        disabled={!available || busy}
        onPress={async () => {
          setBusy(true);
          setError(false);
          try {
            await startTestLiveActivity(language);
          } catch {
            setError(true);
          } finally {
            setBusy(false);
          }
        }}
      />
      {error && (
        <Text style={{ fontSize: 12.5, color: '#f5b041' }}>
          {language === 'hu'
            ? 'Nem sikerült elindítani a Live Activity-t (ellenőrizd a natív buildet).'
            : 'Could not start Live Activity (requires native iOS build).'}
        </Text>
      )}
    </View>
  );
}

export function useRideTracking() {
  useEffect(() => {
    if (!available) return;
    const refresh = () => {
      void resumeTracking().catch(() => {});
    };
    refresh();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => listener.remove();
  }, []);
}
