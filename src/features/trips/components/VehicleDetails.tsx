import { useTranslation } from '@/hooks/useTranslation';
import { TRANSIT_TIME_ZONE } from '@/lib/transit';
import { View } from 'react-native';
import { Text } from '~/components/ui/Text';
import { fonts, radii, type, useTheme } from '~/lib/theme';

import type { VehiclePosition } from '@/lib/transit/types/vehicle';

function TelemetryTile({
  label,
  value,
  mono = false,
  selectable = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
  selectable?: boolean;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        flexGrow: 1,
        flexBasis: '44%',
        paddingHorizontal: 10,
        paddingVertical: 8,
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: radii.control,
        gap: 2,
      }}
    >
      <Text style={{ ...type.micro, fontSize: 10, color: c.muted }}>{label}</Text>
      <Text
        selectable={selectable}
        style={{
          fontSize: 14,
          lineHeight: 19,
          fontFamily: fonts.medium,
          fontVariant: mono ? ['tabular-nums'] : undefined,
          color: c.text,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

export function VehicleDetails({ position }: { position: VehiclePosition }) {
  const { t, language } = useTranslation();
  const c = useTheme();
  const speedText =
    position.speed != null && Number.isFinite(position.speed)
      ? `${Math.round(position.speed * 3.6)} km/h`
      : '— km/h';

  return (
    <View
      testID="vehicle-details"
      style={{
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 8,
        backgroundColor: c.surface,
        borderBottomWidth: 1,
        borderColor: c.border,
      }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {position.licensePlate && (
          <TelemetryTile label={t('plate')} value={position.licensePlate} mono selectable />
        )}
        <TelemetryTile label={t('speed')} value={speedText} mono />
        {position.vehicleModel && (
          <TelemetryTile label={t('model')} value={position.vehicleModel} />
        )}
        {position.uicCode && (
          <TelemetryTile label="UIC" value={position.uicCode} mono selectable />
        )}
      </View>

      {position.isEstimated === false && (
        <Text style={{ fontSize: 12.5, lineHeight: 18, color: c.muted }}>
          {language === 'hu'
            ? 'Két GPS-frissítés között a térképi mozgás rövid ideig becsült lehet.'
            : 'Map movement may be briefly estimated between GPS updates.'}
        </Text>
      )}

      {position.lastUpdated != null && (
        <Text
          style={{
            fontSize: 12.5,
            lineHeight: 17,
            fontFamily: fonts.regular,
            color: c.secondary,
            fontVariant: ['tabular-nums'],
          }}
        >
          {t('last_update', {
            time: new Date(position.lastUpdated * 1000).toLocaleTimeString(
              language === 'hu' ? 'hu-HU' : 'en-GB',
              {
                timeZone: TRANSIT_TIME_ZONE,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              },
            ),
          })}
          {position.isEstimated != null
            ? ` · ${position.isEstimated ? t('estimated') : 'GPS'}`
            : ''}
        </Text>
      )}
    </View>
  );
}
