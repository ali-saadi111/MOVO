import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing, Extrapolation, FadeInDown, FadeInUp, FadeOutDown, FadeOutUp, interpolate, interpolateColor, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';

import { brand, durations, springs, useTheme } from '@/theme';
import { Text, type TextProps } from './Text';

/**
 * Movo's motion kit. Motion answers a tap or shows what changed; the only motion that plays
 * by itself is a page arriving. Everything here stands still under Reduce Motion.
 */

/** How far the page has scrolled, for photos and titles that move with it. */
export const ScrollYContext = createContext<SharedValue<number> | null>(null);

/** Plays once when it appears: rises into place, or slides in from the start or end side. */
export function Enter({ children, delay = 0, from = 'below', distance = 28, solid, style }: { children?: ReactNode; delay?: number; from?: 'below' | 'start' | 'end'; distance?: number; /** Moves without fading (a sheet). */ solid?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const still = t.reduceMotion;
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withDelay(delay, withSpring(1, springs.smooth)); }, [p, delay, still]);
  const sign = (t.rtl ? 1 : -1) * (from === 'end' ? -1 : 1);
  const s = useAnimatedStyle(() => {
    const off = (1 - p.value) * distance;
    return { opacity: solid ? 1 : interpolate(p.value, [0, 0.6], [0, 1], Extrapolation.CLAMP), transform: from === 'below' ? [{ translateY: off }] : [{ translateX: sign * off }] };
  });
  return <Animated.View style={[style, s]}>{children}</Animated.View>;
}

/** A small bounce each time `trigger` changes (a badge that counts up, a saved heart). */
export function Pop({ trigger, children, scale = 1.3, style }: { trigger: unknown; children?: ReactNode; scale?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const v = useSharedValue(1);
  const seen = useRef(trigger);
  useEffect(() => {
    if (seen.current === trigger) return;
    seen.current = trigger;
    if (!t.reduceMotion) v.value = withSequence(withTiming(scale, { duration: 110 }), withSpring(1, springs.bouncy));
  }, [trigger, scale, v, t.reduceMotion]);
  const s = useAnimatedStyle(() => ({ transform: [{ scale: v.value }] }));
  return <Animated.View style={[style, s]}>{children}</Animated.View>;
}

/** Shakes its content from side to side each time `trigger` becomes a new, truthy value (an error). */
export function Shake({ trigger, children, style }: { trigger: unknown; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const x = useSharedValue(0);
  useEffect(() => {
    if (!trigger || t.reduceMotion) return;
    x.value = withSequence(withTiming(-9, { duration: 55 }), withTiming(8, { duration: 70 }), withTiming(-6, { duration: 65 }), withTiming(4, { duration: 60 }), withTiming(0, { duration: 60 }));
  }, [trigger, x, t.reduceMotion]);
  const s = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return <Animated.View style={[style, s]}>{children}</Animated.View>;
}

/** Text that rolls when it changes: up when the number grows, down when it shrinks. */
export function RollingText({ value, text, style, boxStyle, ...rest }: { value: number; text?: string; boxStyle?: StyleProp<ViewStyle> } & Omit<TextProps, 'children'>) {
  const t = useTheme();
  const [last, setLast] = useState({ value, up: true, n: 0 });
  if (last.value !== value) setLast({ value, up: value > last.value, n: last.n + 1 });
  const move = !t.reduceMotion;
  return (
    <View style={[{ overflow: 'hidden' }, boxStyle]}>
      <Animated.View key={last.n}
        entering={move && last.n ? (last.up ? FadeInDown : FadeInUp).duration(190) : undefined}
        exiting={move ? (last.up ? FadeOutUp : FadeOutDown).duration(150) : undefined}>
        <Text tabular {...rest} style={style}>{text ?? String(value)}</Text>
      </Animated.View>
    </View>
  );
}

/** 0 → 1 as something becomes selected, for colours that ease instead of snapping. */
export function useOn(on: boolean, duration: number = 180) {
  const t = useTheme();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { p.value = t.reduceMotion ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration }); }, [on, p, duration, t.reduceMotion]);
  return p;
}

/** A background and border that ease between their two states. */
export function useFillStyle(on: boolean, off: string, onColor: string, border: [string, string] = ['transparent', 'transparent']) {
  const p = useOn(on);
  const [b0, b1] = border;
  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], [off, onColor]),
    borderColor: b0 === b1 ? b0 : interpolateColor(p.value, [0, 1], [b0, b1]),
  }));
}

/** A radio button whose ring closes in when it's picked. */
export function RadioDot({ on, size = 24 }: { on: boolean; size?: number }) {
  const t = useTheme();
  const p = useOn(on);
  const { separator, accent } = t.colors;
  const s = useAnimatedStyle(() => ({ borderWidth: 2 + 5 * p.value, borderColor: interpolateColor(p.value, [0, 1], [separator, accent]) }));
  return <Pop trigger={on} scale={on ? 1.15 : 1}><Animated.View style={[{ width: size, height: size, borderRadius: size / 2 }, s]} /></Pop>;
}

/** A choice tile's look: a quiet fill that gains a ring when chosen. Pair with borderWidth 2. */
export function useChoiceStyle(on: boolean) {
  const t = useTheme();
  const ring = t.scheme === 'dark' ? brand.mint : brand.navy;
  return useFillStyle(on, t.colors.fill, t.colors.bgElevated, [`${ring}00`, ring]);
}

/** Opens and closes its content by height instead of making it appear. */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const t = useTheme();
  const [h, setH] = useState(0);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const p = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    p.value = t.reduceMotion ? (open ? 1 : 0) : withTiming(open ? 1 : 0, { duration: 240, easing: Easing.out(Easing.cubic) });
    if (open) return;
    const id = setTimeout(() => setMounted(false), t.reduceMotion ? 0 : 260);
    return () => clearTimeout(id);
  }, [open, p, t.reduceMotion]);
  const s = useAnimatedStyle(() => ({ height: h * p.value, opacity: p.value }));
  return (
    <Animated.View style={[{ overflow: 'hidden' }, s]} pointerEvents={open ? 'auto' : 'none'}>
      <View style={{ position: 'absolute', top: 0, start: 0, end: 0 }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>{mounted ? children : null}</View>
    </Animated.View>
  );
}

/** A photo or map at the top of a page: stretches when you pull down, and trails behind as the sheet covers it. */
export function HeroParallax({ height, children }: { height: number; children: ReactNode }) {
  const t = useTheme();
  const y = useContext(ScrollYContext);
  const s = useAnimatedStyle(() => {
    const v = y?.value ?? 0;
    if (t.reduceMotion) return {};
    return v < 0 ? { transform: [{ translateY: v / 2 }, { scale: 1 - v / height }] } : { transform: [{ translateY: Math.min(v, height) * 0.4 }, { scale: 1 }] };
  });
  return <Animated.View style={s}>{children}</Animated.View>;
}

/** The page dot row's dot: the current one stretches into a pill. */
export function StretchDot({ on, color, off, wide = 18, size = 6 }: { on: boolean; color: string; off: string; wide?: number; size?: number }) {
  const p = useOn(on, 240);
  const s = useAnimatedStyle(() => ({ width: size + (wide - size) * p.value, backgroundColor: interpolateColor(p.value, [0, 1], [off, color]) }));
  return <Animated.View style={[{ height: size, borderRadius: size / 2 }, s]} />;
}

/** Fills a track to `value` (0 to 1), after `delay`. Grows sideways, or upward with `vertical`. */
export function GrowBar({ value, delay = 0, vertical, style }: { value: number; delay?: number; vertical?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const p = useSharedValue(t.reduceMotion ? value : 0);
  useEffect(() => { p.value = t.reduceMotion ? value : withDelay(delay, withSpring(value, springs.smooth)); }, [value, delay, p, t.reduceMotion]);
  const s = useAnimatedStyle(() => {
    const pct = `${Math.max(0, Math.min(1, p.value)) * 100}%` as const;
    return vertical ? { height: pct } : { width: pct };
  });
  return <Animated.View style={[style, s]} />;
}

/** A slow breath for the one thing that is live right now. */
export function Breathe({ children, active = true, style }: { children: ReactNode; active?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = active && !t.reduceMotion ? withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true) : withTiming(0, { duration: durations.fade });
  }, [active, p, t.reduceMotion]);
  const s = useAnimatedStyle(() => ({ transform: [{ scale: 1 + p.value * 0.08 }] }));
  return <Animated.View style={[style, s]}>{children}</Animated.View>;
}

/** Three dots taking turns: waiting on someone else. */
export function WaitDots({ color, size = 9 }: { color: string; size?: number }) {
  return <View style={{ flexDirection: 'row', gap: size * 0.8, height: size * 2, alignItems: 'center' }}>{[0, 1, 2].map((i) => <WaitDot key={i} i={i} color={color} size={size} />)}</View>;
}
function WaitDot({ i, color, size }: { i: number; color: string; size: number }) {
  const t = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    if (!t.reduceMotion) p.value = withDelay(i * 160, withRepeat(withSequence(withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 320, easing: Easing.in(Easing.quad) }), withTiming(0, { duration: 320 })), -1));
  }, [p, i, t.reduceMotion]);
  const s = useAnimatedStyle(() => ({ opacity: 0.45 + p.value * 0.55, transform: [{ translateY: -p.value * size * 0.7 }] }));
  return <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, s]} />;
}
