import { router, useFocusEffect, useNavigation, useRoute } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View, useWindowDimensions, type NativeScrollEvent } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, FadeOutDown, runOnJS, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { GlassSurface } from './GlassSurface';
import { Icon } from './Icon';
import { ScrollYContext } from './motion';
import { FieldHeader, PageSheet } from './PageHeader';
import { Pressable } from './Pressable';
import type { ScreenProps } from './Screen';
import { go, registerCloser, useScrollBottom } from './nav';
import { Text } from './Text';
import { ToneProvider, useTone } from './tone';

const BAR = 52;
const PUSH_MS = 340;
const POP_MS = 240;

/**
 * The browser has no native push, so a pushed page slides in over the page before it and slides
 * back out. The page underneath only stays rendered while something is moving over it.
 */
function usePush(tab: boolean) {
  const t = useTheme();
  const nav = useNavigation();
  const { width } = useWindowDimensions();
  const route = useRoute();
  const [pushed] = useState(() => !tab && nav.getState()?.routes[0]?.key !== route.key);
  const [moves] = useState(pushed && !t.reduceMotion);
  const away = useSharedValue(moves ? 1 : 0);
  useEffect(() => {
    if (!pushed) return;
    away.value = withTiming(0, { duration: moves ? PUSH_MS : 0, easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
    const id = setTimeout(() => nav.setOptions({ presentation: 'card' } as never), moves ? PUSH_MS + 40 : 0);
    return () => clearTimeout(id);
  }, [away, moves, nav, pushed]);
  const still = t.reduceMotion;
  useFocusEffect(useCallback(() => {
    if (!pushed || still) return;
    return registerCloser((done) => {
      nav.setOptions({ presentation: 'transparentModal' } as never);
      away.value = withTiming(1, { duration: POP_MS, easing: Easing.bezier(0.4, 0, 0.7, 0.4) });
      setTimeout(done, POP_MS);
    });
  }, [away, nav, pushed, still]));
  const sign = t.rtl ? -1 : 1;
  const page = useAnimatedStyle(() => ({ transform: [{ translateX: sign * away.value * width }] }));
  const shade = useAnimatedStyle(() => ({ opacity: 1 - away.value }));
  return { page, shade: pushed ? shade : null };
}

/**
 * Web preview of the native page: the section's colour field with the title on it, a white
 * sheet over it, and a glass bar with the small title once you scroll.
 */
export function Screen({ title, variant = 'detail', tone: toneProp, lead, actions, bigTitle = true, headerRight, refreshing, onRefresh, footer, children, heroHeight = 240, contentBottom = 0, onScrollEvent, overlay }: ScreenProps) {
  const t = useTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const routeTone = useTone();
  const tone = toneProp ?? routeTone;
  const tab = variant === 'canvas';
  const hero = variant === 'hero';
  const bottom = useScrollBottom();
  const nav = useNavigation();
  const { page, shade } = usePush(tab);
  const y = useSharedValue(0);
  // Only the moment the bar changes re-renders the page, not every scroll frame.
  const [collapsed, setCollapsed] = useState(false);
  // Read after mount: the stack isn't settled on first render.
  const [pushed, setPushed] = useState(false);
  useEffect(() => {
    const check = () => setPushed(nav.canGoBack() || router.canGoBack());
    check();
    return nav.addListener('state', check);
  }, [nav]);
  const canBack = !tab && (variant !== 'root' || pushed);
  const after = tab ? 40 : hero ? heroHeight - 100 : bigTitle ? 40 : 200;
  const onJS = (e: NativeScrollEvent) => { setCollapsed(e.contentOffset.y > after); onScrollEvent?.(e); };
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; runOnJS(onJS)(e as NativeScrollEvent); });
  const field = t.fields[tone].bg;
  const round = { minWidth: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.bgElevated, alignItems: 'center', justifyContent: 'center' } as const;

  return (
    <ToneProvider value={tone}>
      <ScrollYContext.Provider value={y}>
      {shade ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(1,30,41,0.18)' }, shade]} /> : null}
      <Animated.View style={[{ flex: 1, backgroundColor: hero ? t.colors.bgPrimary : field, overflow: 'hidden' }, page]}>
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
          contentContainerStyle={{ flexGrow: 1, paddingTop: hero ? 0 : tab ? insets.top + 4 : insets.top + BAR }}
        >
          {hero ? <View style={{ paddingBottom: bottom + contentBottom }}>{children}</View> : (
            <>
              <FieldHeader title={title} tab={tab} bigTitle={bigTitle} actions={actions} lead={lead} />
              <PageSheet style={{ paddingBottom: bottom + contentBottom }}>{children}</PageSheet>
            </>
          )}
        </Animated.ScrollView>

        {tab ? null : <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, start: 0, end: 0 }}>
          {collapsed ? (
            <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={StyleSheet.absoluteFill}>
              <GlassSurface style={StyleSheet.absoluteFill} />
            </Animated.View>
          ) : null}
          <View style={{ height: insets.top }} />
          <View pointerEvents="box-none" style={{ height: BAR, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm, gap: space.xs }}>
            <View pointerEvents="box-none" style={{ minWidth: 64, flexDirection: 'row' }}>
              {canBack ? (
                <Pressable feedback="scale" onPress={go.back} accessibilityRole="button" accessibilityLabel={tr('nav.back', 'Back')} style={[round, collapsed ? { backgroundColor: 'transparent' } : null]}>
                  <Icon name="chevron.left" size={20} weight="bold" color="textPrimary" mirrorInRTL />
                </Pressable>
              ) : null}
            </View>
            <View pointerEvents="none" style={{ flex: 1, alignItems: 'center' }}>
              {collapsed ? <Animated.View entering={FadeInDown.duration(180)} exiting={FadeOutDown.duration(120)}><Text variant="headline" weight="700" numberOfLines={1}>{title}</Text></Animated.View> : null}
            </View>
            <View pointerEvents="box-none" style={{ minWidth: 64, flexDirection: 'row', justifyContent: 'flex-end' }}>
              {headerRight ? <View style={[round, { flexDirection: 'row' }, collapsed ? { backgroundColor: 'transparent' } : null]}>{headerRight()}</View> : null}
            </View>
          </View>
        </View>}
        {overlay}
        {tab && collapsed && !overlay ? <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} pointerEvents="none" style={{ position: 'absolute', top: 0, start: 0, end: 0, height: insets.top }}><GlassSurface style={StyleSheet.absoluteFill} /></Animated.View> : null}
        {footer}
      </Animated.View>
      </ScrollYContext.Provider>
    </ToneProvider>
  );
}
