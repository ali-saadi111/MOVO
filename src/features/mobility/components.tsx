import { Image } from 'expo-image';
import { useId, type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useLocalized, useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { edges, ltr } from '@/lib/rtl';
import { formatMoney } from '@/lib/money';
import { brand, continuous, layout, radii, space, useTheme } from '@/theme';
import { Icon, PayLogo, Pressable, Text, type IconName } from '@/ui';

import { VANS, type ChairKind, type Spot, type VanKind } from './data';

/** Fades a photo or map into the page colour below it. */
export function FadeToPage({ height = 120, color }: { height?: number; color: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor={color} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#f${id})`} />
      </Svg>
    </View>
  );
}

/** Pickup dot or drop-off square, joined by a dotted line in RouteCard. */
export function StopMark({ kind }: { kind: 'from' | 'to' }) {
  const t = useTheme();
  return kind === 'from' ? (
    <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 4, borderColor: t.scheme === 'dark' ? brand.mint : brand.navy, backgroundColor: t.colors.bgElevated }} />
  ) : (
    <View style={{ width: 18, height: 18, borderRadius: 5, backgroundColor: brand.mint, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 6, height: 6, borderRadius: 1.5, backgroundColor: brand.navy }} />
    </View>
  );
}

/** "From / To" rows, the way every ride app shows a trip. */
export function RouteCard({ from, to, toNode, onEdit, style }: { from: { title: string; sub?: string }; to?: { title: string; sub?: string } | null; toNode?: ReactNode; onEdit?: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const tr = useT();
  const row = (kind: 'from' | 'to', title: string, sub?: string, node?: ReactNode) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 52 }}>
      <View style={{ width: 22, alignItems: 'center' }}><StopMark kind={kind} /></View>
      {node ?? (
        <View style={{ flex: 1, paddingVertical: 6, paddingEnd: onEdit && kind === 'from' ? 64 : 0 }} accessible accessibilityLabel={`${kind === 'from' ? tr('ride.pickup', 'Pickup') : tr('ride.dropoff', 'Drop-off')}: ${title}${sub ? `, ${sub}` : ''}`}>
          <Text variant="headline" weight="700" numberOfLines={1}>{title}</Text>
          {sub ? <Text variant="footnote" color="textSecondary" numberOfLines={1}>{sub}</Text> : null}
        </View>
      )}
    </View>
  );
  return (
    <View style={[{ marginHorizontal: layout.margin, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radii.card, ...continuous, backgroundColor: t.colors.bgElevated, borderWidth: 1, borderColor: t.colors.separator, boxShadow: t.scheme === 'dark' ? undefined : '0 10px 28px rgba(1,52,71,0.08)' }, style]}>
      {row('from', from.title, from.sub)}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 22, alignItems: 'center' }}>
          <View style={{ width: 0, height: 14, borderStartWidth: 2, borderStyle: 'dotted', borderColor: t.colors.textTertiary }} />
        </View>
        <View style={{ flex: 1, height: 1, backgroundColor: t.colors.separator, marginStart: space.sm }} />
      </View>
      {to || toNode ? row('to', to?.title ?? '', to?.sub, toNode) : null}
      {onEdit ? (
        <Pressable onPress={onEdit} accessibilityRole="button" hitSlop={8} style={{ position: 'absolute', top: 14, ...edges(t.rtl, { end: space.md }) }}>
          <Text variant="subheadline" weight="600" color="accentText">{tr('common.change', 'Change')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const SPOT_ICON: Record<Spot['kind'], IconName> = { home: 'house.fill', clinic: 'cross.case.fill', hospital: 'cross.case.fill', place: 'mappin' };

/** A drop-off suggestion: tinted icon, name, street, and how long the ride takes. */
export function SpotRow({ spot, minutes, onPress, index = 0 }: { spot: Spot; minutes?: number; onPress: () => void; index?: number }) {
  const t = useTheme();
  const tr = useT();
  const loc = useLocalized();
  const c = t.tints.sky;
  return (
    <Animated.View entering={t.reduceMotion ? undefined : FadeInDown.delay(60 + index * 40).springify().damping(20).stiffness(190)}>
      <Pressable feedback="highlight" onPress={onPress} accessibilityRole="button" accessibilityLabel={`${loc(spot.name)}, ${loc(spot.sub)}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: layout.margin, minHeight: 64 }}>
        <View style={{ width: 42, height: 42, borderRadius: 14, ...continuous, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={SPOT_ICON[spot.kind]} size={19} color={{ raw: c.ink }} fill />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="headline" weight="600" numberOfLines={1}>{loc(spot.name)}</Text>
          <Text variant="subheadline" color="textSecondary" numberOfLines={1}>{loc(spot.sub)}</Text>
        </View>
        {minutes ? <Text variant="footnote" weight="600" color="textSecondary" tabular>{tr('ride.minShort', '{{n}} min', { n: minutes })}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

/** One van to choose: photo, name, seats, how far away, and the fare. */
export function VanOption({ kind, selected, fare, onPress, rent }: { kind: VanKind; selected: boolean; fare: number; onPress: () => void; rent?: boolean }) {
  const t = useTheme();
  const tr = useT();
  const loc = useLocalized();
  const v = VANS[kind];
  return (
    <Pressable feedback="scale" onPress={() => { haptic.selection(); onPress(); }} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${loc(v.name)}, ${loc(v.seats)}, ${formatMoney(fare)}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: 10, borderRadius: radii.card, ...continuous, borderWidth: 2, borderColor: selected ? (t.scheme === 'dark' ? brand.mint : brand.navy) : t.colors.separator, backgroundColor: selected ? t.colors.bgSelected : t.colors.bgElevated }}>
      <Image source={v.photo} style={{ width: 96, height: 72, borderRadius: 16 }} contentFit="cover" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="headline" weight="800" numberOfLines={1}>{loc(v.name)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="figure.roll" size={13} color="textSecondary" />
          <Text variant="footnote" color="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>{loc(v.seats)}</Text>
        </View>
        <Text variant="footnote" weight="600" color="accentText">{rent ? tr('ride.driverIncluded', 'Driver included') : tr('ride.away', '{{n}} min away', { n: v.minutesAway })}</Text>
      </View>
      <Text variant="title3" weight="800" tabular>{ltr(formatMoney(fare))}</Text>
    </Pressable>
  );
}

export const chairIcon: Record<ChairKind, IconName> = { manual: 'figure.roll', power: 'figure.roll.runningpace', scooter: 'scooter', transfer: 'chair.fill' };
export const chairLabel = (tr: (k: string, e: string) => string, c: ChairKind) =>
  ({ manual: tr('ride.chair.manual', 'Manual wheelchair'), power: tr('ride.chair.power', 'Power wheelchair'), scooter: tr('ride.chair.scooter', 'Mobility scooter'), transfer: tr('ride.chair.transfer', 'I can move to a seat') })[c];

/** Big tappable choice with an icon, two per row. */
export function ChoiceTile({ icon, label, selected, onPress }: { icon: IconName; label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  const c = t.tints.sky;
  return (
    <Pressable feedback="scale" onPress={() => { haptic.selection(); onPress(); }} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={label}
      style={{ width: '48%', flexGrow: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: space.sm, borderRadius: radii.cell, ...continuous, borderWidth: 2, borderColor: selected ? (t.scheme === 'dark' ? brand.mint : brand.navy) : t.colors.separator, backgroundColor: selected ? t.colors.bgSelected : t.colors.bgElevated }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={18} color={{ raw: c.ink }} fill />
      </View>
      <Text variant="subheadline" weight="700" numberOfLines={2} style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

/** Cash, Whish or card as three pills with their logos. */
export function PayPills({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  const t = useTheme();
  const tr = useT();
  const opts: [string, string][] = [['cash', tr('pay.cash', 'Cash')], ['whish', 'Whish'], ['card', tr('pay.cardShort', 'Card')]];
  return (
    <View style={{ flexDirection: 'row', gap: space.xs, paddingHorizontal: layout.margin }}>
      {opts.map(([m, label]) => {
        const on = value === m;
        return (
          <Pressable key={m} feedback="scale" onPress={() => { haptic.selection(); onChange(m); }} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={label}
            style={{ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 26, borderWidth: 2, borderColor: on ? (t.scheme === 'dark' ? brand.mint : brand.navy) : t.colors.separator, backgroundColor: on ? t.colors.bgSelected : t.colors.bgElevated }}>
            <PayLogo method={m} size={26} />
            <Text variant="subheadline" weight="700">{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Photo card for the "Built for wheelchairs" rail. */
export function FeaturePhoto({ photo, title, body, index = 0 }: { photo: number; title: string; body: string; index?: number }) {
  const t = useTheme();
  return (
    <Animated.View entering={t.reduceMotion ? undefined : FadeInDown.delay(100 + index * 70).springify().damping(18).stiffness(170)}
      style={{ width: 232, borderRadius: radii.tile, ...continuous, overflow: 'hidden', backgroundColor: t.colors.bgElevated, borderWidth: 1, borderColor: t.colors.separator }}>
      <Image source={photo} style={{ width: '100%', aspectRatio: 4 / 3 }} contentFit="cover" accessibilityLabel={title} />
      <View style={{ padding: space.sm + 2, gap: 2 }}>
        <Text variant="headline" weight="800" numberOfLines={1}>{title}</Text>
        <Text variant="footnote" color="textSecondary" numberOfLines={2}>{body}</Text>
      </View>
    </Animated.View>
  );
}

/** A row in the "Your needs" card: icon, label, and a control on the end. */
export function NeedRow({ icon, title, sub, control }: { icon: IconName; title: string; sub?: string; control: ReactNode }) {
  const t = useTheme();
  const c = t.tints.sky;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 64, paddingVertical: 6 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={17} color={{ raw: c.ink }} fill />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="body" weight="600">{title}</Text>
        {sub ? <Text variant="footnote" color="textSecondary">{sub}</Text> : null}
      </View>
      {/* RN Web draws the switch thumb backwards under RTL; keep the control itself left-to-right there. */}
      <View style={Platform.OS === 'web' ? { direction: 'ltr' } : undefined}>{control}</View>
    </View>
  );
}
