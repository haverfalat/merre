// The workspace and map camera reserve the same responsive rail + sidebar width.
export const MAP_PANEL_LAYOUT = {
  breakpoint: 900,
  railWidth: 60,
  minWidth: 380,
  maxWidth: 468,
  headerHeight: 50,
} as const;

export function desktopPanelWidth(viewport: number) {
  return Math.min(
    MAP_PANEL_LAYOUT.maxWidth,
    Math.max(MAP_PANEL_LAYOUT.minWidth, Math.round(viewport * 0.31)),
  );
}
