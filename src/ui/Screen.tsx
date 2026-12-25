import { Stack, useNavigation } from 'expo-router';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { RefreshControl, View, type NativeScrollEvent } from 'react-native';
import Animated, { runOnJS, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space, useTheme } from '@/theme';
import { useScrollBottom } from './nav';
import { ScrollYContext } from './motion';
import { FieldHeader, PageSheet } from './PageHeader';
import { ToneProvider, useTone, type SectionTone } from './tone';

export type ScreenProps = {
  title: string;
  /**
   * canvas: a tab's own page (title and round actions, no navigation bar).
   * root, detail: a pushed page with the title on its colour field.
   * hero: a full-width photo or map on top; the screen draws its own PageSheet.
   */
  variant?: 'root' | 'detail' | 'hero' | 'canvas';
  /** Section colour; by default it follows the route (see ui/tone.tsx). */
  tone?: SectionTone;
  /** The page's most important thing, placed on the colour field under the title. */
  lead?: ReactNode;
  /** Round buttons beside a tab's title. */
  actions?: ReactNode;
  /** Off for pages whose lead already says what they are (a product photo). */
  bigTitle?: boolean;
  headerRight?: () => ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: ReactNode;
  children?: ReactNode;
  /** Hero screens show the title inline once the scroll passes this offset. */
  heroHeight?: number;
  contentBottom?: number;
  /** Every scroll frame (for pinned bars that appear on scroll, or load-more). */
  onScrollEvent?: (e: NativeScrollEvent) => void;
  /** Drawn above the scroll view, e.g. a pinned search bar. */
  overlay?: ReactNode;
};

/** How far the field reaches under the sheet, so its colour fills the round corners and the gap while the sheet rises. */
const TUCK = 52;

/**
 * Every page in Movo: a field in the section's colour with the title in campaign lettering,
 * then a white sheet with the content. Native keeps the real UINavigationBar for Back and the
 * small title (Liquid Glass on iOS 26), transparent over the field.
 */
export function Screen({ title, variant = 'detail', tone: toneProp, lead, actions, bigTitle = true, headerRight, refreshing, onRefresh, footer, children, heroHeight = 240, contentBottom = 0, onScrollEvent, overlay }: ScreenProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = useScrollBottom();
  const routeTone = useTone();
  const tone = toneProp ?? routeTone;
  const tab = variant === 'canvas';
  const hero = variant === 'hero';
  const nav = useNavigation();
  // The big title is in the page, so the bar's small one only shows after it has scrolled away.
  const [small, setSmall] = useState(false);
  useLayoutEffect(() => {
    nav.setOptions({ title: small ? title : '' });
  }, [nav, title, small]);
  const after = hero ? heroHeight - 100 : bigTitle ? 40 : 200;
  const y = useSharedValue(0);
  const past = useSharedValue(false);
  const listen = !!onScrollEvent;
  const onJS = (e: NativeScrollEvent) => onScrollEvent?.(e);
  // The page moves with the scroll on the UI thread; React only hears about the bar changing.
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    const s = e.contentOffset.y > after;
    if (s !== past.value) { past.value = s; runOnJS(setSmall)(s); }
    if (listen) runOnJS(onJS)(e as NativeScrollEvent);
  });
  return (
    <ToneProvider value={tone}>
      <ScrollYContext.Provider value={y}>
      <View style={{ flex: 1, backgroundColor: hero ? t.colors.bgPrimary : t.fields[tone].bg }}>
        <Stack.Screen
          options={tab ? { headerShown: false } : {
            headerTransparent: true,
            headerBlurEffect: small ? 'systemChromeMaterial' : undefined,
            headerShadowVisible: false,
            headerRight,
            headerTintColor: t.colors.textPrimary,
            headerTitleStyle: { color: t.colors.textPrimary },
          }}
        />
        {/* Pulling past the end shows more sheet, not the field. */}
        {hero ? null : <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, height: '45%', backgroundColor: t.colors.bgPrimary }} />}
        <Animated.ScrollView
          contentInsetAdjustmentBehavior="never"
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={t.colors.textSecondary} /> : undefined}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {hero ? <View style={{ paddingBottom: bottom + contentBottom }}>{children}</View> : (
            <>
              <FieldHeader title={title} tab={tab} bigTitle={bigTitle} actions={actions} lead={lead}
                style={{ paddingTop: tab ? insets.top + 4 : insets.top + 48, paddingBottom: space.lg + TUCK, marginBottom: -TUCK, backgroundColor: t.fields[tone].bg }} />
              <PageSheet style={{ paddingBottom: bottom + contentBottom }}>{children}</PageSheet>
            </>
          )}
        </Animated.ScrollView>
        {overlay}
        {footer}
      </View>
      </ScrollYContext.Provider>
    </ToneProvider>
  );
}
