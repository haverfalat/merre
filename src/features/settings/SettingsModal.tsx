import { RideSettings, TestLiveActivityButton } from '~/features/rides/RideSettings';
import { useTranslation } from '@/hooks/useTranslation';
import { useUIStore } from '@/store/useUIStore';
import { Link } from 'expo-router';
import Constants from 'expo-constants';
import { Check, ExternalLink, Moon, Sun } from 'lucide-react-native';
import { useRef } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { ActionRow } from '~/components/ui/ActionRow';
import { BrandMark } from '~/components/ui/BrandMark';
import { Button } from '~/components/ui/Button';
import { Choice } from '~/components/ui/Choice';
import { ModalFrame } from '~/components/ui/ModalFrame';
import { ModalHeader } from '~/components/ui/ModalHeader';
import { Section } from '~/components/ui/Section';
import { Text } from '~/components/ui/Text';
import { feedback } from '~/lib/feedback';
import { fonts, radii, themes, useTheme } from '~/lib/theme';
import { WalletEntry } from '~/features/tickets/components/WalletEntry';
import { BasemapSettings } from './BasemapSettings';
import { ModeFilters } from './ModeFilters';

function ThemeSwatchCard({
  mode,
  label,
  active,
  onPress,
}: {
  mode: 'light' | 'dark';
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  const palette = themes[mode];
  const Icon = mode === 'dark' ? Moon : Sun;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: active }}
      onPress={() => {
        feedback();
        onPress();
      }}
      style={({ pressed }) => ({
        flex: 1,
        borderRadius: radii.card,
        borderWidth: active ? 2 : 1,
        borderColor: active ? c.brand : c.border,
        backgroundColor: pressed ? c.raised : c.card,
        overflow: 'hidden',
      })}
    >
      {/* Mini UI surface preview swatch */}
      <View
        style={{
          height: 54,
          backgroundColor: palette.background,
          padding: 8,
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderColor: palette.border,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
          <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: palette.brand }} />
          <View style={{ width: 42, height: 6, borderRadius: 2, backgroundColor: palette.text, opacity: 0.85 }} />
        </View>
        <View
          style={{
            height: 20,
            backgroundColor: palette.card,
            borderWidth: 1,
            borderColor: palette.border,
            borderRadius: 3,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 6,
            gap: 6,
          }}
        >
          <View style={{ width: 16, height: 7, borderRadius: 1, backgroundColor: palette.brand }} />
          <View style={{ flex: 1, height: 5, borderRadius: 1, backgroundColor: palette.muted, opacity: 0.4 }} />
        </View>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 7,
          paddingHorizontal: 10,
          paddingVertical: 9,
          backgroundColor: active ? c.brandMuted : c.surface,
        }}
      >
        <Icon size={15} color={active ? c.brand : c.secondary} />
        <Text
          style={{
            flex: 1,
            fontSize: 13.5,
            fontFamily: active ? fonts.semibold : fonts.medium,
            color: active ? c.text : c.secondary,
          }}
        >
          {label}
        </Text>
        {active && <Check size={14} color={c.brand} />}
      </View>
    </Pressable>
  );
}

export function SettingsModal() {
  const open = useUIStore((s) => s.isSettingsOpen);
  const theme = useUIStore((s) => s.theme);
  const debugMode = useUIStore((s) => s.debugMode);
  const tapCount = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const c = useTheme();
  const { t, language } = useTranslation();
  const close = () => useUIStore.getState().setIsSettingsOpen(false);
  const handleAboutTap = () => {
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    if (tapCount.current >= 5) {
      tapCount.current = 0;
      feedback();
      useUIStore.getState().setDebugMode(!debugMode);
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapCount.current = 0;
    }, 1500);
  };

  return (
    <ModalFrame presentation="task" visible={open} onClose={close} testID="settings-card">
      <ModalHeader title={t('settings')} onClose={close} />
      <ScrollView
        testID="settings-scroll"
        style={{ flex: 1, minHeight: 0 }}
        contentContainerStyle={{ paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
      >
        <Section title={t('theme')} />
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('theme')}
          style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16 }}
        >
          <ThemeSwatchCard
            mode="light"
            label={t('light')}
            active={theme === 'light'}
            onPress={() => useUIStore.getState().setTheme('light')}
          />
          <ThemeSwatchCard
            mode="dark"
            label={t('dark')}
            active={theme === 'dark'}
            onPress={() => useUIStore.getState().setTheme('dark')}
          />
        </View>

        <Section title={t('language')} />
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t('language')}
          style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 4 }}
        >
          <Choice
            kind="radio"
            label="English"
            checked={language === 'en'}
            onPress={() => useUIStore.getState().setLanguage('en')}
            style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: language === 'en' ? c.brand : c.border }}
          />
          <Choice
            kind="radio"
            label="Magyar"
            checked={language === 'hu'}
            onPress={() => useUIStore.getState().setLanguage('hu')}
            style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: language === 'hu' ? c.brand : c.border }}
          />
        </View>

        <RideSettings />
        <ModeFilters />
        <BasemapSettings />

        {Platform.OS !== 'web' && (
          <ActionRow style={{ padding: 16 }}>
            <WalletEntry onOpen={close} />
          </ActionRow>
        )}

        <Section title={t('about_app')} />
        <View
          style={{
            marginHorizontal: 16,
            padding: 12,
            borderRadius: radii.card,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <Pressable
            onPress={handleAboutTap}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
          >
            <BrandMark size={24} />
            <View>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 17, lineHeight: 21 }}>Merre</Text>
              <Text style={{ fontSize: 12, lineHeight: 16, color: c.muted, fontVariant: ['tabular-nums'] }}>
                v{Constants.expoConfig?.version ?? '1.0.9'}
                {Platform.OS !== 'web' && Constants.nativeBuildVersion
                  ? ` (${Constants.nativeBuildVersion})`
                  : ''}
              </Text>
            </View>
          </Pressable>
          <Link
            href="https://github.com/haverfalat/merre"
            target="_blank"
            rel="noopener noreferrer"
            asChild
          >
            <Button
              icon={ExternalLink}
              variant="surface"
              size="small"
              label={t('source_code_github')}
              accessibilityRole="link"
            />
          </Link>
        </View>

        {debugMode && (
          <>
            <Section title="Debug" />
            <View style={{ paddingHorizontal: 16, gap: 8 }}>
              <TestLiveActivityButton />
              <Button
                variant="ghost"
                size="small"
                label={language === 'hu' ? 'Debug mód kikapcsolása' : 'Disable Debug Mode'}
                onPress={() => useUIStore.getState().setDebugMode(false)}
                style={{ alignSelf: 'flex-start' }}
              />
            </View>
          </>
        )}
      </ScrollView>
    </ModalFrame>
  );
}
