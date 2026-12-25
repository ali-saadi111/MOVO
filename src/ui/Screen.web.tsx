import { router, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { layout, space, useTheme } from '@/theme';
import { GlassSurface } from './GlassSurface';
import { Icon } from './Icon';
import { PageSheet, PageTitle } from './PageHeader';
import { Pressable } from './Pressable';
import type { ScreenProps } from './Screen';
import { go, useScrollBottom } from './nav';
import { Text } from './Text';
import { ToneProvider, useTone } from './tone';

const BAR = 52;

/**
 * Web preview of the native page: the section's colour field with the title on it, a white
 * sheet over it, and a glass bar with the small title once you scroll.
 */
export function Screen({ title, variant = 'detail', tone: toneProp, lead, actions, bigTitle = true, headerRight, refreshing, onRefresh, footer, children, scrollRef, heroHeight = 240, contentBottom = 0, onScrollEvent, overlay }: ScreenProps) {
  const t = useTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const routeTone = useTone();
  const tone = toneProp ?? routeTone;
  const [y, setY] = useState(0);
  const tab = variant === 'canvas';
  const hero = variant === 'hero';
  const bottom = useScrollBottom();
  const nav = useNavigation();
  // Read after mount: the stack isn't settled on first render.
  const [pushed, setPushed] = useState(false);
  useEffect(() => {
    const check = () => setPushed(nav.canGoBack() || router.canGoBack());
    check();
    return nav.addListener('state', check);
  }, [nav]);
  const canBack = !tab && (variant !== 'root' || pushed);
  const collapsed = hero ? y > heroHeight - 100 : y > (bigTitle ? 40 : 200);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => { setY(e.nativeEvent.contentOffset.y); onScrollEvent?.(e.nativeEvent); };
  const field = t.fields[tone].bg;
  const round = { minWidth: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.bgElevated, alignItems: 'center', justifyContent: 'center' } as const;

  return (
    <ToneProvider value={tone}>
      <View style={{ flex: 1, backgroundColor: hero ? t.colors.bgPrimary : field }}>
        <ScrollView
          ref={scrollRef as never}
          onScroll={onScroll}
          scrollEventThrottle={16}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
          contentContainerStyle={{ flexGrow: 1, paddingTop: hero ? 0 : tab ? insets.top + 4 : insets.top + BAR }}
        >
          {hero ? <View style={{ paddingBottom: bottom + contentBottom }}>{children}</View> : (
            <>
              <View style={{ paddingBottom: space.lg, gap: space.md }}>
                {tab ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 52, paddingHorizontal: layout.margin }}>
                    <PageTitle lines={1} style={{ flex: 1 }}>{title}</PageTitle>
                    <View style={{ flexDirection: 'row', gap: space.xs }}>{actions}</View>
                  </View>
                ) : bigTitle ? <PageTitle style={{ paddingHorizontal: layout.margin, paddingTop: 2 }}>{title}</PageTitle> : null}
                {lead}
              </View>
              <PageSheet style={{ paddingBottom: bottom + contentBottom }}>{children}</PageSheet>
            </>
          )}
        </ScrollView>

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
              {collapsed ? <Animated.View entering={FadeIn.duration(160)}><Text variant="headline" weight="700" numberOfLines={1}>{title}</Text></Animated.View> : null}
            </View>
            <View pointerEvents="box-none" style={{ minWidth: 64, flexDirection: 'row', justifyContent: 'flex-end' }}>
              {headerRight ? <View style={[round, { flexDirection: 'row' }, collapsed ? { backgroundColor: 'transparent' } : null]}>{headerRight()}</View> : null}
            </View>
          </View>
        </View>}
        {overlay}
        {tab && y > 40 && !overlay ? <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} pointerEvents="none" style={{ position: 'absolute', top: 0, start: 0, end: 0, height: insets.top }}><GlassSurface style={StyleSheet.absoluteFill} /></Animated.View> : null}
        {footer}
      </View>
    </ToneProvider>
  );
}
