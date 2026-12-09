import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { ChairKind, RideMode, VanKind } from '@/features/mobility/data';
import { persistStorage } from './storage';

/** Movo Mobility trips booked in this draft. `at` is null for "now". */
export type MyRide = {
  id: string;
  mode: RideMode;
  toId: string | null;
  hours: number | null;
  at: string | null;
  van: VanKind;
  chair: ChairKind;
  companions: number;
  assist: boolean;
  payment: string;
  fareCents: number;
  createdAt: string;
  status: 'active' | 'scheduled' | 'done' | 'cancelled';
};

/** What the person is choosing on the plan screen, kept so the sheets and the plan agree. */
export type RideDraft = { chair: ChairKind | null; companions: number; assist: boolean; pay: string };

type RidesState = {
  rides: MyRide[];
  draft: RideDraft;
  setDraft: (d: Partial<RideDraft>) => void;
  addRide: (r: MyRide) => void;
  cancelRide: (id: string) => void;
  finishRide: (id: string) => void;
};

export const useRides = create<RidesState>()(
  persist(
    (set) => ({
      rides: [],
      draft: { chair: null, companions: 0, assist: true, pay: 'cash' },
      setDraft: (d) => set((s) => ({ draft: { ...s.draft, ...d } })),
      addRide: (r) => set((s) => ({ rides: [r, ...s.rides.filter((x) => x.id !== r.id)] })),
      cancelRide: (id) => set((s) => ({ rides: s.rides.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)) })),
      finishRide: (id) => set((s) => ({ rides: s.rides.map((r) => (r.id === id ? { ...r, status: 'done' } : r)) })),
    }),
    { name: 'movo.rides', storage: persistStorage },
  ),
);
