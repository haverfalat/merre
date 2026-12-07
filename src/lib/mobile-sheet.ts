export const DEFAULT_SHEET_FRACTION = 0.52;
export const MIN_SHEET_HEIGHT = 140;
export function mobileSheetSnaps(shortScreen: boolean) {
  return [shortScreen ? 0.24 : 0.22, DEFAULT_SHEET_FRACTION, shortScreen ? 0.88 : 0.96];
}
export function mobileSheetFraction(value: number, shortScreen: boolean) {
  return mobileSheetSnaps(shortScreen).reduce((nearest, point) =>
    Math.abs(point - value) < Math.abs(nearest - value) ? point : nearest,
  );
}
export function mobileSheetHeight(viewportHeight: number, value: number, shortScreen: boolean) {
  return Math.min(
    viewportHeight,
    Math.max(MIN_SHEET_HEIGHT, viewportHeight * mobileSheetFraction(value, shortScreen)),
  );
}
