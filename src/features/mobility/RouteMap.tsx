import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { Text as RNText, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { brand, useTheme } from '@/theme';
import { Icon } from '@/ui';

/**
 * A small route map for Mobility: the same Mapbox snapshot of Hamra the web map uses,
 * framed on the trip, with the route drawn as a soft curve, pickup and drop-off pins,
 * and the van wherever the trip says it is. Works the same on every platform.
 */
const IMG = require('../../../assets/map/hamra-static.jpg');
const CENTER = { lng: 35.484, lat: 33.8962 };
const ZOOM = 15;
const SIZE = 1280;
const WORLD = 512 * 2 ** ZOOM;
const mx = (lng: number) => ((lng + 180) / 360) * WORLD;
const my = (lat: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * WORLD;
};
const ix = (lng: number) => mx(lng) - mx(CENTER.lng) + SIZE / 2;
const iy = (lat: number) => my(lat) - my(CENTER.lat) + SIZE / 2;

type Pt = { lat: number; lng: number };
type XY = { x: number; y: number };

/** The route's control point: the curve bows to one side, like a road bending round blocks. */
function control(a: XY, b: XY): XY {
  const mxp = (a.x + b.x) / 2;
  const myp = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { x: mxp - dy * 0.28, y: myp + dx * 0.28 };
}
const bez = (a: XY, c: XY, b: XY, t: number): XY => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

/** A point some way along the route from `from` to `to` (0 = start, 1 = end). */
export function along(from: Pt, to: Pt, t: number): Pt {
  const a = { x: ix(from.lng), y: iy(from.lat) };
  const b = { x: ix(to.lng), y: iy(to.lat) };
  const p = bez(a, control(a, b), b, Math.max(0, Math.min(1, t)));
  // Back from image points to lat/lng (small area, linear is close enough).
  const k = 1e-4;
  const dLng = (ix(CENTER.lng + k) - ix(CENTER.lng)) / k;
  const dLat = (iy(CENTER.lat + k) - iy(CENTER.lat)) / k;
  return { lng: CENTER.lng + (p.x - SIZE / 2) / dLng, lat: CENTER.lat + (p.y - SIZE / 2) / dLat };
}

export function RouteMap({ from, to, van, height, focus = 'route', topInset = 0, bottomInset = 0, style, children }: {
  from: Pt;
  to?: Pt | null;
  /** Where the van is now, if it should show. */
  van?: Pt | null;
  height: number;
  /** Frame the whole route, or follow the van. */
  focus?: 'route' | 'van';
  topInset?: number;
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const t = useTheme();
  const dark = t.scheme === 'dark';
  const [w, setW] = useState(0);
  const a = { x: ix(from.lng), y: iy(from.lat) };
  const b = to ? { x: ix(to.lng), y: iy(to.lat) } : null;
  const c = b ? control(a, b) : null;
  const v = van ? { x: ix(van.lng), y: iy(van.lat) } : null;
  // Frame: middle of the route (or the van), in the visible band between the insets.
  const target = focus === 'van' && v ? v : b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
  const band = height - topInset - bottomInset;
  const off = { x: w / 2 - target.x, y: topInset + band / 2 - target.y };
  const ink = dark ? brand.mint : brand.navy;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[{ height, overflow: 'hidden', backgroundColor: t.colors.mapLand }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {w ? (
        <View style={{ position: 'absolute', left: off.x, top: off.y, width: SIZE, height: SIZE }}>
          <Image source={IMG} style={{ width: SIZE, height: SIZE, opacity: dark ? 0.5 : 1 }} contentFit="cover" />
          {b && c ? (
            <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', left: 0, top: 0 }}>
              <Path d={`M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`} stroke={dark ? '#022733' : '#FFFFFF'} strokeWidth={11} strokeLinecap="round" fill="none" />
              <Path d={`M${a.x} ${a.y} Q${c.x} ${c.y} ${b.x} ${b.y}`} stroke={ink} strokeWidth={6} strokeLinecap="round" fill="none" />
            </Svg>
          ) : null}
          {/* Pickup: a ring with a dot. */}
          <View style={{ position: 'absolute', left: a.x - 13, top: a.y - 13, width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(1,52,71,0.35)' }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: brand.navy }} />
          </View>
          {/* Drop-off: a mint square pin. */}
          {b ? (
            <View style={{ position: 'absolute', left: b.x - 17, top: b.y - 40, alignItems: 'center' }}>
              <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: brand.mint, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 10px rgba(1,52,71,0.35)' }}>
                <Icon name="flag.fill" size={15} color={{ raw: brand.navy }} />
              </View>
              <View style={{ width: 3, height: 8, backgroundColor: '#FFFFFF' }} />
            </View>
          ) : null}
          {v ? (
            <View style={{ position: 'absolute', left: v.x - 60, top: v.y - 60, width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
              <VanPulse />
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: brand.navy, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(1,52,71,0.4)' }}>
                <Icon name="car.side.fill" size={22} color={{ raw: brand.mint }} />
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
      <RNText style={{ position: 'absolute', left: 10, bottom: bottomInset + 4, fontSize: 9, color: dark ? '#7f9aa4' : '#4a5a60' }}>© Mapbox © OpenStreetMap</RNText>
      {children}
    </View>
  );
}

/** A mint ring that keeps rippling out from the van while the trip is live. */
function VanPulse() {
  const t = useTheme();
  const p = useSharedValue(0);
  useEffect(() => {
    if (!t.reduceMotion) p.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false);
  }, [p, t.reduceMotion]);
  const style = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - p.value), transform: [{ scale: 0.5 + p.value * 0.7 }] }));
  if (t.reduceMotion) return null;
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(34,211,156,0.35)', borderWidth: 2, borderColor: brand.mint }, style]} />;
}
