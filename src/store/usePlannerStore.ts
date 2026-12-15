import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { JourneyEndpoint, JourneyRequest } from '~/lib/transit/types/plan';
import type { JourneySort } from '~/features/planner/model/journey';
import { DEFAULT_SHEET_FRACTION } from '~/lib/mobile-sheet';
import { dismissStopPreview } from './useStopPreview';
import { useMapStore } from './useMapStore';
import { useUIStore } from './useUIStore';

const HISTORY_KEY = 'planner-history-v1';
const MAX_HISTORY = 8;

export interface PlannerHistoryEntry {
  id: string;
  from: JourneyEndpoint;
  to: JourneyEndpoint;
  searchedAt: number;
}

function historyKeyFor(from: JourneyEndpoint, to: JourneyEndpoint) {
  return `${from.name.trim().toLowerCase()}->${to.name.trim().toLowerCase()}`;
}

interface PlannerState {
  timeMode: 'now' | 'depart' | 'arrive';
  setTimeMode: (timeMode: PlannerState['timeMode']) => void;
  sort: JourneySort;
  setSort: (sort: JourneySort) => void;
  returnToJourney: boolean;
  openService: (tripId: string, serviceDay?: string) => void;
  resumeJourney: () => void;
  open: boolean;
  from: JourneyEndpoint | null;
  to: JourneyEndpoint | null;
  request: JourneyRequest | null;
  requestRevision: number;
  history: PlannerHistoryEntry[];
  historyLoaded: boolean;
  loadHistory: () => Promise<void>;
  clearHistory: () => Promise<void>;
  expandedLegs: number[];
  toggleStops: (index: number) => void;
  selectedId: string | null;
  detail: boolean;
  focusedLeg: number | null;
  mapRevision: number;
  fitJourney: () => void;
  openPlanner: (destination?: JourneyEndpoint) => void;
  close: () => void;
  setEndpoint: (field: 'from' | 'to', value: JourneyEndpoint) => void;
  swap: () => void;
  search: (request: JourneyRequest) => void;
  selectJourney: (id: string) => void;
  showResults: () => void;
  focusLeg: (index: number) => void;
}

export const usePlannerStore = create<PlannerState>((set, get) => ({
  returnToJourney: false,
  openService: (tripId, serviceDay) => {
    set({ open: false, returnToJourney: true });
    useMapStore.getState().setSelectedVehicle({ tripId, serviceDay });
  },
  resumeJourney: () => {
    set((state) => ({ open: true, returnToJourney: false, mapRevision: state.mapRevision + 1 }));
    useMapStore.getState().clearSelection();
    useUIStore.getState().setSearchFocused(false);
  },
  timeMode: 'now',
  setTimeMode: (timeMode) => set({ timeMode }),
  mapRevision: 0,
  fitJourney: () => set((state) => ({ focusedLeg: null, mapRevision: state.mapRevision + 1 })),
  sort: 'recommended',
  setSort: (sort) => set({ sort }),
  open: false,
  from: null,
  to: null,
  request: null,
  requestRevision: 0,
  history: [],
  historyLoaded: false,
  loadHistory: async () => {
    if (get().historyLoaded) return;
    try {
      const raw = await AsyncStorage.getItem(HISTORY_KEY);
      const parsed = raw ? (JSON.parse(raw) as PlannerHistoryEntry[]) : [];
      if (Array.isArray(parsed)) {
        set({ history: parsed.slice(0, MAX_HISTORY), historyLoaded: true });
        return;
      }
    } catch {
      // Ignore corrupt storage
    }
    set({ historyLoaded: true });
  },
  clearHistory: async () => {
    set({ history: [] });
    await AsyncStorage.removeItem(HISTORY_KEY).catch(() => {});
  },
  expandedLegs: [],
  toggleStops: (index) =>
    set((state) => ({
      expandedLegs: state.expandedLegs.includes(index)
        ? state.expandedLegs.filter((item) => item !== index)
        : [...state.expandedLegs, index],
      focusedLeg: index,
      mapRevision: state.mapRevision + 1,
    })),
  selectedId: null,
  detail: false,
  focusedLeg: null,
  openPlanner: (destination) => {
    useMapStore.getState().clearSelection();
    dismissStopPreview();
    useUIStore.getState().setSearchFocused(false);
    useUIStore.getState().setMobileSheetFraction(DEFAULT_SHEET_FRACTION);
    set({
      open: true,
      returnToJourney: false,
      ...(destination
        ? { to: destination, request: null, selectedId: null, detail: false, focusedLeg: null }
        : {}),
    });
  },
  close: () => set({ open: false, returnToJourney: false, focusedLeg: null }),
  setEndpoint: (field, value) =>
    set({ [field]: value, request: null, selectedId: null, detail: false, focusedLeg: null }),
  swap: () =>
    set((state) => ({
      from: state.to,
      to: state.from,
      request: null,
      selectedId: null,
      detail: false,
      focusedLeg: null,
    })),
  search: (request) =>
    set((state) => {
      const entry: PlannerHistoryEntry = {
        id: historyKeyFor(request.from, request.to),
        from: request.from,
        to: request.to,
        searchedAt: Date.now(),
      };
      const nextHistory = [
        entry,
        ...state.history.filter((item) => item.id !== entry.id),
      ].slice(0, MAX_HISTORY);
      void AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory)).catch(() => {});
      return {
        from: request.from,
        to: request.to,
        request,
        requestRevision: state.requestRevision + 1,
        history: nextHistory,
        historyLoaded: true,
        expandedLegs: [],
        selectedId: null,
        detail: false,
        focusedLeg: null,
      };
    }),
  selectJourney: (selectedId) => {
    useUIStore.getState().setMobileSheetFraction(DEFAULT_SHEET_FRACTION);
    set({ selectedId, detail: true, focusedLeg: null, expandedLegs: [] });
  },
  showResults: () => set({ detail: false, focusedLeg: null }),
  focusLeg: (focusedLeg) => {
    useUIStore.getState().setMobileSheetFraction(DEFAULT_SHEET_FRACTION);
    set((state) => ({ focusedLeg, mapRevision: state.mapRevision + 1 }));
  },
}));
