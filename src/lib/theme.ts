import { useUIStore } from '@/store/useUIStore';
import { Platform } from 'react-native';

// Precision Obsidian (dark) & Swiss Transit Paper (light).
// Solid opaque architectural surfaces — zero glassmorphism, zero purple gradients.
// Product colors remain independent of route/provider colors (lib/transit/colors).
export const themes = {
  dark: {
    background: '#0d0f11',
    card: '#14171a',
    surface: '#1b1f24',
    raised: '#242a30',
    border: '#2b323a',
    strong: '#5c6670',
    text: '#f3f5f6',
    secondary: '#c2c9d0',
    muted: '#8b95a0',
    accent: '#f3f5f6',
    accentMuted: '#242b31',
    primary: '#f0f3f5',
    onAccent: '#0f1215',
    brand: '#36d399',
    brandMuted: '#142c24',
    focus: '#36d399',
    success: '#36d399',
    early: '#38bdf8',
    earlyMuted: '#122938',
    warning: '#f5b041',
    danger: '#f46a6a',
    successMuted: '#142c24',
    warningMuted: '#332611',
    dangerMuted: '#36191a',
    skeletonBase: '#1d2228',
    skeletonHighlight: '#323b46',
  },
  light: {
    background: '#eff1ee',
    card: '#ffffff',
    surface: '#f4f6f4',
    raised: '#e6eae6',
    border: '#d3d8d4',
    strong: '#7a8480',
    text: '#13171a',
    secondary: '#3d474e',
    muted: '#626d75',
    accent: '#13171a',
    accentMuted: '#e6eae7',
    primary: '#13171a',
    onAccent: '#ffffff',
    brand: '#0f7643',
    brandMuted: '#e4f3eb',
    focus: '#0f7643',
    success: '#0f7643',
    early: '#0369a1',
    earlyMuted: '#e0f2fe',
    warning: '#9a5b00',
    danger: '#be2a24',
    successMuted: '#e4f3eb',
    warningMuted: '#fef0d6',
    dangerMuted: '#fde8e7',
    skeletonBase: '#e4e8e5',
    skeletonHighlight: '#f9fbf9',
  },
} as const;

export function useTheme() {
  return useUIStore((s) => s.theme) === 'dark' ? themes.dark : themes.light;
}

export const fonts = {
  regular: 'Geist',
  medium: 'GeistMedium',
  semibold: 'GeistSemibold',
  mono: 'GeistMono',
  symbols: 'MNR2007',
};

// Crisp architectural radii — sharp and intentional, never overly rounded.
export const radii = { badge: 2, control: 4, card: 6, sheet: 10 } as const;
export const space = { xs: 4, sm: 8, md: 12, gutter: 16, lg: 24, xl: 32 } as const;
export const stroke = { separator: 1, focus: 2, icon: 1.75 } as const;

const touchTarget = Platform.OS === 'android' ? 48 : 44;
export const controls = {
  target: touchTarget,
  compact: Platform.OS === 'web' ? 36 : touchTarget,
  icon: 19,
  iconSmall: 15,
} as const;

// Sharp architectural shadows for opaque surfaces floating over the map canvas.
export const elevation = {
  map: '0 2px 10px #0000002a',
  panel: '0 6px 24px #00000034',
} as const;

export const type = {
  micro: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.7,
    textTransform: 'uppercase' as const,
  },
  mono: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ['tabular-nums'] as 'tabular-nums'[],
  },
  meta: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  section: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.6 },
  heading: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  time: {
    fontFamily: fonts.semibold,
    fontSize: 21,
    lineHeight: 26,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'] as 'tabular-nums'[],
  },
  timeCompact: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    fontVariant: ['tabular-nums'] as 'tabular-nums'[],
  },
} as const;

export const motion = {
  quick: 130,
  standard: 220,
  smooth: 280,
  spring: { damping: 24, stiffness: 280, mass: 0.85 },
  springSnappy: { damping: 22, stiffness: 360, mass: 0.75 },
} as const;
