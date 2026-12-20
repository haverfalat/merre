import { isRailMode } from './modes';

export function getRouteColor(
  mode?: string | null,
  apiColor?: string | null,
  textColor?: string | null,
): ReturnType<typeof getTransitColor> {
  // Never treat white/near-white textColor (e.g. #FFFFFF on MÁV S70) as the vehicle's fill color.
  const normText = normalizeHexColor(textColor);
  const usableText = normText && brightness(normText) < 220 ? normText : null;
  return getTransitColor(
    mode ?? undefined,
    isRailMode(mode) ? apiColor || usableText || undefined : apiColor || undefined,
  );
}

function brightness(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

export function hexToRgba(hex: string, alpha = 255): [number, number, number, number] {
  const full = (normalizeHexColor(hex) ?? '#64748b').slice(1);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return [r, g, b, alpha];
}

function mixHexColors(a: string, bHex: string, t: number): string {
  const ar = parseInt(a.slice(1, 3), 16);
  const ag = parseInt(a.slice(3, 5), 16);
  const ab = parseInt(a.slice(5, 7), 16);
  const br = parseInt(bHex.slice(1, 3), 16);
  const bg = parseInt(bHex.slice(3, 5), 16);
  const bb = parseInt(bHex.slice(5, 7), 16);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const b = Math.round(ab + (bb - ab) * t);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function getMapRouteColor(
  mode: string | undefined,
  apiColor: string | null | undefined,
  theme: 'dark' | 'light',
): string {
  const base = getTransitColor(mode, apiColor).primary;
  if (theme === 'dark') {
    return brightness(base) < 70 ? mixHexColors(base, '#ffffff', 0.45) : base;
  }
  return brightness(base) > 180 ? mixHexColors(base, '#0f172a', 0.45) : base;
}

export function getTransitColor(
  mode: string | undefined,
  apiColor?: string | null,
): {
  primary: string;
} {
  const hex = normalizeHexColor(apiColor);
  if (hex) return { primary: hex };
  const m = mode?.toUpperCase() || 'BUS';
  switch (m) {
    case 'RAIL':
    case 'SUBURBAN_RAILWAY':
      return { primary: '#00509d' };
    case 'BUS':
      return { primary: '#009EE3' };
    case 'COACH':
    case 'RAIL_REPLACEMENT_BUS':
      return { primary: '#e5a93c' };
    case 'TRAM':
    case 'TRAMTRAIN':
      return { primary: '#ffcc00' };
    case 'SUBWAY':
      return { primary: '#e63946' };
    default:
      return { primary: '#475569' };
  }
}

export function normalizeHexColor(value?: string | null): string | null {
  const raw = value?.trim().replace(/^#/, '');
  if (!raw || !/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(raw)) return null;
  return `#${
    raw.length === 3
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw
  }`;
}

export function contrastTextColor(color: string): string {
  const [r, g, b] = hexToRgba(color)
    .slice(0, 3)
    .map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#0f172a' : '#ffffff';
}
