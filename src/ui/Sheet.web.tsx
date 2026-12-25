import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { layout, space, springs, useTheme } from '@/theme';
import { Button } from './Button';
import { Icon } from './Icon';
import { Pressable } from './Pressable';
import { go, registerCloser } from './nav';
import type { SheetProps } from './Sheet';
import { Text } from './Text';

const CLOSE_MS = 220;

/** Web preview of a native form sheet: springs up, follows a drag on its top edge, and slides away before it closes. */
export function Sheet({ title, dismissLabel = 'close', onDismiss, children, footer, detent = 0.92, scroll = true }: SheetProps) {
  const t = useTheme();
  const tr = useT();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const label = { close: tr('common.close', 'Close'), done: tr('common.done', 'Done'), cancel: tr('common.cancel', 'Cancel') }[dismissLabel];
  const Body = scroll ? ScrollView : View;
  const h = Math.round(height * detent);
  const still = t.reduceMotion;
  const y = useSharedValue(still ? 0 : h);
  const dismiss = onDismiss ?? go.back;
  useEffect(() => { if (!still) y.value = withSpring(0, springs.smooth); }, [y, still]);
  useFocusEffect(useCallback(() => {
    if (still) return;
    return registerCloser((done) => {
      y.value = withTiming(h, { duration: CLOSE_MS, easing: Easing.in(Easing.quad) });
      setTimeout(done, CLOSE_MS);
    });
  }, [h, still, y]));
  const pan = Gesture.Pan().activeOffsetY(8)
    .onUpdate((e) => { y.set(Math.max(0, e.translationY)); })
    .onEnd((e) => { if (e.translationY > h * 0.28 || e.velocityY > 900) runOnJS(dismiss)(); else y.set(withSpring(0, springs.snappy)); });
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, y.value / h) }));
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end', overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, backgroundColor: t.colors.scrim }, scrim]}>
        <Pressable feedback="none" style={{ flex: 1 }} onPress={() => dismiss()} accessibilityLabel={label} />
      </Animated.View>
      <Animated.View style={[{ height: h, backgroundColor: t.colors.bgElevated, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' }, body]}>
        <GestureDetector gesture={pan}>
          <View>
            <View style={{ alignItems: 'center', paddingTop: 6 }}><View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: t.colors.fillStrong }} /></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingStart: layout.margin, paddingEnd: layout.margin, paddingTop: space.sm, paddingBottom: space.xs, gap: space.sm }}>
              <Text display accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.3} style={{ flex: 1, fontSize: 24, lineHeight: t.rtl ? 36 : 29, letterSpacing: t.rtl ? 0 : -0.5 }}>{title}</Text>
              {dismissLabel === 'done' ? <Button label={label} variant="secondary" size="medium" fullWidth={false} onPress={() => dismiss()} /> : (
                <Pressable feedback="scale" onPress={() => dismiss()} accessibilityRole="button" accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.fill, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="xmark" size={16} weight="bold" color="textPrimary" />
                </Pressable>
              )}
            </View>
          </View>
        </GestureDetector>
        <Body style={{ flex: 1 }} contentContainerStyle={scroll ? { paddingBottom: 24 } : undefined}>{children}</Body>
        {footer ? <View style={{ paddingHorizontal: layout.margin, paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.md), gap: space.xs }}>{footer}</View> : null}
      </Animated.View>
    </View>
  );
}
