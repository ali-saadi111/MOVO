import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDecay, withSpring, withTiming } from 'react-native-reanimated';

import { radii, springs, useTheme } from '@/theme';
import { Icon } from '@/ui';

const IMG = require('../../../assets/map/hamra-static.jpg');
const SIZE = 1280;

/** A small map you drag under a fixed pin. The pin lifts while the map moves and drops when you let go. */
export function PinDropMap({ height = 190, label }: { height?: number; label: string }) {
  const t = useTheme();
  const [w, setW] = useState(340);
  const x = useSharedValue(0), y = useSharedValue(0);
  const x0 = useSharedValue(0), y0 = useSharedValue(0);
  const lift = useSharedValue(0);
  const mx = (SIZE - w) / 2, my = (SIZE - height) / 2;
  const still = t.reduceMotion;
  const pan = Gesture.Pan()
    .onBegin(() => { x0.set(x.get()); y0.set(y.get()); })
    .onStart(() => { lift.set(withTiming(1, { duration: still ? 0 : 140 })); })
    .onUpdate((e) => {
      x.set(Math.max(-mx, Math.min(mx, x0.get() + e.translationX)));
      y.set(Math.max(-my, Math.min(my, y0.get() + e.translationY)));
    })
    .onEnd((e) => {
      if (still) return;
      x.set(withDecay({ velocity: e.velocityX, clamp: [-mx, mx], deceleration: 0.994 }));
      y.set(withDecay({ velocity: e.velocityY, clamp: [-my, my], deceleration: 0.994 }));
    })
    .onFinalize(() => { lift.set(still ? withTiming(0, { duration: 0 }) : withSpring(0, springs.bouncy)); });
  const map = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  const pin = useAnimatedStyle(() => ({ transform: [{ translateY: -14 * lift.value }] }));
  const shadow = useAnimatedStyle(() => ({ opacity: 0.35 - lift.value * 0.15, transform: [{ scale: 1 + lift.value * 0.6 }] }));
  return (
    <GestureDetector gesture={pan}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={label}
        style={{ height, borderRadius: radii.card, overflow: 'hidden', backgroundColor: t.colors.mapLand, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: SIZE, height: SIZE, left: (w - SIZE) / 2, top: (height - SIZE) / 2 }, map]}>
          <Image source={IMG} style={{ width: SIZE, height: SIZE }} contentFit="cover" />
        </Animated.View>
        <View pointerEvents="none" style={{ alignItems: 'center', marginTop: -44 }}>
          <Animated.View style={pin}>
            <View style={{ width: 44, height: 44, borderRadius: 22, borderBottomEndRadius: 4, transform: [{ rotate: '45deg' }], backgroundColor: '#013447', alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ transform: [{ rotate: '-45deg' }] }}><Icon name="mappin" size={20} color={{ raw: '#22D39C' }} /></View>
            </View>
          </Animated.View>
          <Animated.View style={[{ width: 14, height: 5, borderRadius: 3, marginTop: 7, backgroundColor: '#013447' }, shadow]} />
        </View>
      </View>
    </GestureDetector>
  );
}
