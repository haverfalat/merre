import { useTranslation } from '@/hooks/useTranslation';
import { safeExternalUrl } from '@/lib/external-url';
import type { Alert } from '@/lib/transit/types/alerts';
import { useState } from 'react';
import { Info, TriangleAlert } from 'lucide-react-native';
import { View } from 'react-native';
import { TransitLabel } from '~/components/ui/transit/TransitLabel';
import { fonts, useTheme } from '~/lib/theme';
import { Button } from '../Button';
import { ExternalLink } from '../ExternalLink';

export function AlertCard({ alert }: { alert: Alert }) {
  const c = useTheme();
  const { language, t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const translated = (
    translations: Alert['alertHeaderTextTranslations'],
    fallback: string | null,
  ) => translations?.find((x) => x.language?.startsWith(language))?.text || fallback;
  const header = translated(alert.alertHeaderTextTranslations, alert.alertHeaderText);
  const description = translated(
    alert.alertDescriptionTextTranslations,
    alert.alertDescriptionText,
  );
  const url = safeExternalUrl(translated(alert.alertUrlTranslations, alert.alertUrl));
  const severity =
    alert.alertSeverityLevel === 'SEVERE'
      ? c.danger
      : alert.alertSeverityLevel === 'WARNING'
        ? c.warning
        : c.brand;
  const surface =
    alert.alertSeverityLevel === 'SEVERE'
      ? c.dangerMuted
      : alert.alertSeverityLevel === 'WARNING'
        ? c.warningMuted
        : c.surface;
  const Icon =
    alert.alertSeverityLevel === 'SEVERE' || alert.alertSeverityLevel === 'WARNING'
      ? TriangleAlert
      : Info;
  return (
    <View
      style={{
        backgroundColor: surface,
        paddingHorizontal: 14,
        paddingVertical: 11,
        gap: 6,
        borderLeftWidth: 3,
        borderLeftColor: severity,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
      }}
    >
      <View style={{ flexDirection: 'row', gap: 9, alignItems: 'flex-start' }}>
        <Icon size={16} color={severity} style={{ marginTop: 2, flexShrink: 0 }} />
        <View style={{ flex: 1, gap: 4 }}>
          {!!header && (
            <TransitLabel
              html={header}
              style={{ fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 19, color: c.text }}
            />
          )}
          {!!description && (
            <TransitLabel
              html={description}
              numberOfLines={expanded ? undefined : 3}
              style={{ fontSize: 13, color: c.secondary, lineHeight: 19 }}
            />
          )}
          {((!!description && description.length > 140) || !!url) && (
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, flexWrap: 'wrap', marginTop: 2 }}>
              {!!description && description.length > 140 && (
                <Button
                  variant="text"
                  size="small"
                  label={t(expanded ? 'show_less' : 'show_more')}
                  aria-expanded={expanded}
                  accessibilityState={{ expanded }}
                  onPress={() => setExpanded(!expanded)}
                  style={{ minHeight: 28, paddingHorizontal: 0, paddingVertical: 2 }}
                />
              )}
              {url && <ExternalLink label={t('details')} url={url} />}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
