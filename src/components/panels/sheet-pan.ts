import { createContext, useContext } from 'react';
import type { GestureResponderHandlers } from 'react-native';

export const SheetPanContext = createContext<GestureResponderHandlers | null>(null);

export function useSheetPanHandlers() {
  return useContext(SheetPanContext);
}
