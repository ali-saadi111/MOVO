import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { RatingLevel } from '@/data/models';
import { persistStorage } from './storage';

export type MustHave = 'stepFree' | 'toilet' | 'parking' | 'elevator';

type FiltersState = {
  map: { ratings: RatingLevel[]; fitsMe: boolean; mustHave: MustHave[]; category: string };
  shop: { price: string | null; weightLimit: number | null; seatWidth: string | null; folds: boolean; inStock: boolean; sort: 'recommended' | 'priceAsc' | 'priceDesc' | 'newest' };
  setMap: (p: Partial<FiltersState['map']>) => void;
  setShop: (p: Partial<FiltersState['shop']>) => void;
  clearShop: () => void;
  clearMap: () => void;
  /** The Shop's “Picked for you” row: hidden, or skipping past picks the member didn't want. */
  picksHidden: boolean;
  picksSkip: number;
  setPicks: (p: Partial<Pick<FiltersState, 'picksHidden' | 'picksSkip'>>) => void;
  /** Places opened from the map's search, newest first. */
  recentPlaces: string[];
  addRecentPlace: (id: string) => void;
};

const shopDefault: FiltersState['shop'] = { price: null, weightLimit: null, seatWidth: null, folds: false, inStock: false, sort: 'recommended' };
const mapDefault: FiltersState['map'] = { ratings: [], fitsMe: true, mustHave: [], category: 'all' };

export const useFilters = create<FiltersState>()(
  persist(
    (set) => ({
      map: mapDefault,
      shop: shopDefault,
      setMap: (p) => set((s) => ({ map: { ...s.map, ...p } })),
      setShop: (p) => set((s) => ({ shop: { ...s.shop, ...p } })),
      clearShop: () => set((s) => ({ shop: { ...shopDefault, sort: s.shop.sort } })),
      clearMap: () => set((s) => ({ map: { ...mapDefault, category: s.map.category } })),
      picksHidden: false,
      picksSkip: 0,
      setPicks: (p) => set(p),
      recentPlaces: ['plc_cafe_rami', 'plc_hamra_pharm'],
      addRecentPlace: (id) => set((s) => ({ recentPlaces: [id, ...s.recentPlaces.filter((x) => x !== id)].slice(0, 4) })),
    }),
    { name: 'movo.filters', storage: persistStorage },
  ),
);

export const mapFilterCount = (m: FiltersState['map']) => m.ratings.length + m.mustHave.length;
export const shopFilterCount = (s: FiltersState['shop']) =>
  [s.price, s.weightLimit, s.seatWidth].filter(Boolean).length + (s.folds ? 1 : 0) + (s.inStock ? 1 : 0);
