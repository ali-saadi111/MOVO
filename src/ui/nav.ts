import { router, useSegments, type Href } from 'expo-router';
import { createContext, useCallback, useContext } from 'react';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * The tab a page lives in, such as "(shop)", set by the tab's stack. The current address can't tell:
 * while a sheet is open, or another tab is showing, it belongs to that instead of to this page.
 */
export const TabGroupContext = createContext<string | null>(null);

const TAB_GROUPS = ['(home)', '(map)', '(shop)', '(care)', '(community)', '(profile)'] as const;

/**
 * Push a shared route (place, product, event, notifications…) inside the stack of
 * the tab the person is on, so the tab bar and back stack stay where they expect.
 */
export function useTabNav() {
  const own = useContext(TabGroupContext);
  const segments = useSegments() as string[];
  const group = own ?? segments.find((s) => (TAB_GROUPS as readonly string[]).includes(s)) ?? '(map)';
  const push = useCallback((path: string) => router.push(`/(tabs)/${group}${path.startsWith('/') ? path : '/' + path}` as Href), [group]);
  return { push, group };
}

type Closer = (done: () => void) => void;
/** Pages and sheets that animate themselves away before they are popped. Web only: native has its own transitions. */
const closers: Closer[] = [];
export function registerCloser(c: Closer) {
  closers.push(c);
  return () => { const i = closers.lastIndexOf(c); if (i >= 0) closers.splice(i, 1); };
}
let leaving = false;

/** Leaves the page or sheet. `after` runs once it is gone, e.g. to open the next one. */
function back(after?: unknown) {
  if (leaving) return;
  const pop = () => {
    leaving = false;
    if (router.canGoBack()) router.back(); else router.replace('/' as Href);
    if (typeof after === 'function') setTimeout(() => after(), 30);
  };
  const close = closers[closers.length - 1];
  if (!close) { pop(); return; }
  leaving = true;
  close(pop);
}

export const go = {
  push: (p: string) => router.push(p as Href),
  replace: (p: string) => router.replace(p as Href),
  back,
  dismissTo: (p: string) => router.dismissTo(p as Href),
};

/** Floating pill tab bar geometry, shared by the bar and the screens that clear it. */
export const TAB_BAR = {
  height: 68,
  offset: (safeBottom: number) => Math.max(safeBottom - 8, 16),
};

/** Space taken by the floating tab bar at the bottom, plus a little air. */
export function useTabBarInset() {
  const insets = useSafeAreaInsets();
  return TAB_BAR.offset(insets.bottom) + TAB_BAR.height + 16;
}

/** Bottom padding for a sticky footer: clears the floating tab bar inside tabs, the home indicator elsewhere. */
export function useFooterInset() {
  const insets = useSafeAreaInsets();
  const inTabs = useContext(TabGroupContext) !== null;
  if (inTabs) return TAB_BAR.offset(insets.bottom) + TAB_BAR.height + 12;
  return Math.max(insets.bottom, 16);
}

/** Bottom padding for scroll content so the last row clears the tab bar or home indicator. */
export function useScrollBottom() {
  const insets = useSafeAreaInsets();
  const inTabs = useContext(TabGroupContext) !== null;
  return inTabs ? TAB_BAR.offset(insets.bottom) + TAB_BAR.height + 24 : Math.max(insets.bottom, 16) + 24;
}
