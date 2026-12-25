import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ImageRef } from '@/data';
import { layout, useTheme } from '@/theme';
import { ArtImage } from '@/ui';

const SIZE = 84;

/** The product hops from the Add button up into the cart each time `trigger` grows. Lay it over the whole page. */
export function FlyToCart({ image, trigger }: { image?: ImageRef; trigger: number }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [landed, setLanded] = useState(0);
  const p = useSharedValue(0);
  const flying = trigger > landed && !!image && !t.reduceMotion;
  useEffect(() => {
    if (!flying) return;
    p.value = 0;
    p.value = withTiming(1, { duration: 620, easing: Easing.inOut(Easing.quad) }, (done) => { if (done) runOnJS(setLanded)(trigger); });
  }, [flying, trigger, p]);
  // From the middle of the Add button to the middle of the cart button.
  const side = layout.margin + 22;
  const x0 = box.w * (t.rtl ? 0.36 : 0.64), y0 = box.h - 170;
  const x1 = t.rtl ? side : box.w - side, y1 = insets.top + 28;
  const s = useAnimatedStyle(() => {
    const v = p.value;
    const lift = -90 * 4 * v * (1 - v);
    return {
      opacity: v > 0.9 ? (1 - v) * 10 : Math.min(1, v * 12),
      transform: [{ translateX: x0 + (x1 - x0) * v - SIZE / 2 }, { translateY: y0 + (y1 - y0) * v + lift - SIZE / 2 }, { scale: 1 - v * 0.72 }, { rotate: `${v * (t.rtl ? -14 : 14)}deg` }],
    };
  });
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {flying ? (
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: SIZE, height: SIZE, borderRadius: 24, overflow: 'hidden', backgroundColor: '#FFFFFF', shadowColor: '#013447', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }, s]}>
          <ArtImage image={image} aspect={1} tile radius={24} edge={false} />
        </Animated.View>
      ) : null}
    </View>
  );
}
