import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { background, clipShape, font, frame, lineLimit, monospacedDigit, padding } from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';
import type { ComponentProps } from 'react';

export type RideStopRow = {
  name: string;
  time: string;
  delay: string;
  etaMin?: number | null;
  isTerminus?: boolean;
};

export type RideDisplay = {
  route: string;
  destination: string;
  color: string;
  ink: string;
  symbol: NonNullable<ComponentProps<typeof Image>['systemName']>;
  status: string;
  nextTime: string;
  nextEtaMin?: number | null;
  etaTime?: string;
  delayMinutes?: number | null;
  /** 0..1 trip progress from origin to terminus for the route progress bar. */
  progress?: number;
  remainingStops?: number;
  totalStops?: number;
  hiddenStops?: number;
  vehicleLabel?: string;
  /** Language code ("hu" | "en") for localized native Live Activity labels. */
  lang?: 'hu' | 'en';
  rows: RideStopRow[];
};

function RideLayout(props: RideDisplay) {
  'widget';
  const symbol = props?.symbol || 'bus.fill';
  const color = props?.color || '#009EE3';
  const ink = props?.ink || '#ffffff';
  const route = props?.route || 'Merre';
  const destination = props?.destination || '';
  const status = props?.status || '';
  const nextTime = props?.nextTime || '';
  const rows = Array.isArray(props?.rows) ? props.rows : [];

  const badge = <Image systemName={symbol} size={14} color={ink}
    modifiers={[frame({ width: 24, height: 24 }), background(color), clipShape('circle')]} />;
  const line = <HStack spacing={4}>{badge}<Text modifiers={[font({ weight: 'bold' })]}>{route}</Text></HStack>;
  const stops = <VStack alignment="leading" spacing={2}>
    {rows.map((row, i) => <HStack key={i} spacing={5}>
      <Image systemName={i === 0 ? 'circle.inset.filled' : 'circle'} size={9} color={color} />
      <Text modifiers={[font({ size: 14 }), lineLimit(1)]}>{row.name}</Text>
      <Spacer />
      <Text modifiers={[font({ size: 12 }), monospacedDigit()]}>{row.delay}</Text>
      <Text modifiers={[font({ size: 14, weight: 'semibold' }), monospacedDigit()]}>{row.time}</Text>
    </HStack>)}
  </VStack>;
  return {
    banner: <VStack alignment="leading" spacing={6} modifiers={[padding({ all: 10 })]}>
      <HStack spacing={5}>{line}<Image systemName="arrow.right" size={12} />
        <Text modifiers={[font({ size: 16, weight: 'semibold' }), lineLimit(1)]}>{destination}</Text>
      </HStack><Text modifiers={[font({ size: 12 })]}>{status}</Text>{stops}
    </VStack>,
    compactLeading: line, compactTrailing: <Text>{nextTime}</Text>, minimal: badge,
    expandedLeading: line, expandedTrailing: <Text>{status}</Text>,
    expandedBottom: <VStack alignment="leading"><Text modifiers={[lineLimit(1)]}>→ {destination}</Text>{stops}</VStack>,
  };
}
export default createLiveActivity('TransitRide', RideLayout);
