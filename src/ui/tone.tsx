import { useRoute } from 'expo-router';
import { createContext, useContext } from 'react';

import type { TintName } from '@/theme/colors';
import { TabGroupContext } from './nav';

/** Colours that name a section of the app (see `lightFields`). */
export type SectionTone = TintName;

const BY_GROUP: Record<string, SectionTone> = { '(home)': 'mint', '(map)': 'sky', '(shop)': 'peach', '(care)': 'lilac', '(community)': 'butter', '(profile)': 'mint' };
/** Shared routes keep their own section's colour whichever tab they were opened from. */
const BY_ROUTE: Record<string, SectionTone> = {
  mobility: 'sky', place: 'sky', saved: 'sky',
  product: 'peach', products: 'peach', cart: 'peach', checkout: 'peach', order: 'peach', orders: 'peach',
  specialist: 'lilac', specialists: 'lilac', book: 'lilac', booking: 'lilac', bookings: 'lilac',
  event: 'butter', campaign: 'butter', 'my-events': 'butter', donations: 'butter',
  settings: 'mint', account: 'mint', caregiver: 'mint', credits: 'mint', notifications: 'mint', 'notification-settings': 'mint',
};

const ToneContext = createContext<SectionTone | null>(null);
export const ToneProvider = ToneContext.Provider;

/** The colour of the page this component sits on. It goes by the page's own route, so it holds while a sheet is open over it. */
export function useTone(): SectionTone {
  const set = useContext(ToneContext);
  const group = useContext(TabGroupContext);
  const page = useRoute().name.split('/')[0];
  if (set) return set;
  return group ? BY_ROUTE[page] ?? BY_GROUP[group] ?? 'mint' : 'mint';
}
