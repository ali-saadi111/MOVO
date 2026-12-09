import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DRIVER, PICKUP, RENT_OPTIONS, VAN_PHOTOS, fareCents, routeKm, routeMinutes, spotById, suggestions } from '@/features/mobility/data';
import { FadeToPage, FeaturePhoto, RouteCard, SpotRow } from '@/features/mobility/components';
import { useLang, useLocalized, useT } from '@/i18n';
import { fmtDayTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { ltr } from '@/lib/rtl';
import { useRides } from '@/stores/rides';
import { brand, continuous, layout, radii, space, useTheme } from '@/theme';
import { bodyFont } from '@/theme/fonts';
import { ArrowDot, Button, Icon, PillToggle, Pressable, Screen, SectionHeader, Text, useTabNav } from '@/ui';

/**
 * Mobility: book a wheelchair-accessible Movo van now or later, or rent one with a driver
 * by the hour. Reached from the Map (Ride button, place cards), Care (Transport) and Profile.
 */
export default function MobilityHome() {
  const t = useTheme();
  const tr = useT();
  const lang = useLang();
  const loc = useLocalized();
  const insets = useSafeAreaInsets();
  const { push } = useTabNav();
  const rides = useRides((s) => s.rides);
  const [mode, setMode] = useState(0);
  const [query, setQuery] = useState('');
  const [hours, setHours] = useState<number>(4);
  const live = rides.find((r) => r.status === 'active') ?? rides.find((r) => r.status === 'scheduled');
  const q = query.trim().toLowerCase();
  const spots = suggestions().filter((s) => !q || s.name.en.toLowerCase().includes(q) || !!s.name.ar?.includes(query.trim()) || s.sub.en.toLowerCase().includes(q));
  const heroH = 300 + insets.top;
  const bg = t.colors.bgPrimary;

  return (
    <Screen title={tr('mobility.title', 'Mobility')} variant="hero" heroHeight={heroH}>
      {/* The van itself, rear lift down: the clearest way to say what this is. */}
      <View style={{ height: heroH }}>
        <Image source={VAN_PHOTOS.front} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' } as never} contentFit="cover" contentPosition="center" accessibilityLabel={tr('mobility.photoAlt', 'A navy Movo van with its rear wheelchair lift lowered')} />
        <FadeToPage color={bg} height={110} />
      </View>

      <View style={{ paddingHorizontal: layout.margin, marginTop: -28, gap: 4 }}>
        <Text variant="largeTitle" accessibilityRole="header" style={{ fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5 }}>{tr('mobility.title', 'Mobility')}</Text>
        <Text variant="body" color="textSecondary">{tr('mobility.sub', 'Wheelchair-accessible vans with a lift. Ride now, book ahead, or rent one with a driver.')}</Text>
      </View>

      <View style={{ paddingHorizontal: layout.margin, marginTop: space.lg }}>
        <PillToggle values={[tr('mobility.ride', 'Ride'), tr('mobility.rent', 'Rent by the hour')]} index={mode} onChange={setMode} />
      </View>

      {live ? (
        <Animated.View entering={FadeIn.duration(220)}>
          <Pressable onPress={() => push(`/mobility/trip/${live.id}`)} accessibilityRole="button"
            style={{ marginHorizontal: layout.margin, marginTop: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, paddingEnd: space.md, borderRadius: radii.card, ...continuous, backgroundColor: t.tints.sky.bg }}>
            <Image source={VAN_PHOTOS.ramp} style={{ width: 64, height: 64, borderRadius: 18 }} contentFit="cover" />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="caption1" weight="700" style={{ color: t.tints.sky.ink }}>{live.status === 'active' ? tr('mobility.liveEyebrow', 'YOUR RIDE') : tr('mobility.nextEyebrow', 'BOOKED')}</Text>
              <Text variant="headline" weight="800" numberOfLines={1}>
                {live.status === 'active' ? tr('mobility.onWay', '{{name}} is on the way', { name: loc(DRIVER.name).split(' ')[0] }) : fmtDayTime(live.at ?? live.createdAt, lang)}
              </Text>
              <Text variant="footnote" color="textSecondary" numberOfLines={1}>
                {live.mode === 'rent' ? tr('mobility.rentFor', '{{n}} hours with a driver', { n: live.hours ?? 2 }) : `${tr('mobility.to', 'To')} ${loc(spotById(live.toId)?.name ?? PICKUP.name)}`}
              </Text>
            </View>
            <ArrowDot tone="navy" size={40} />
          </Pressable>
        </Animated.View>
      ) : null}

      {mode === 0 ? (
        <>
          <RouteCard style={{ marginTop: space.md }} from={{ title: loc(PICKUP.name), sub: loc(PICKUP.sub) }}
            toNode={
              <TextInput value={query} onChangeText={setQuery} placeholder={tr('mobility.whereTo', 'Where to?')} placeholderTextColor={t.colors.textSecondary}
                accessibilityLabel={tr('mobility.whereTo', 'Where to?')} returnKeyType="search"
                style={{ flex: 1, height: 48, fontSize: 20, fontWeight: '700', fontFamily: bodyFont(t.rtl), color: t.colors.textPrimary, textAlign: t.rtl ? 'right' : 'left', outlineStyle: 'none' } as never} />
            } />
          <View style={{ marginTop: space.sm }}>
            {spots.length ? spots.map((s, i) => (
              <SpotRow key={s.id} spot={s} index={i} minutes={routeMinutes(routeKm(s))} onPress={() => { haptic.selection(); push(`/mobility/plan?mode=ride&to=${s.id}`); }} />
            )) : (
              <Text variant="body" color="textSecondary" style={{ marginHorizontal: layout.margin, marginVertical: space.md }}>{tr('mobility.noMatch', 'No saved place matches “{{q}}”. Try a street or area.', { q: query })}</Text>
            )}
          </View>
        </>
      ) : (
        <Animated.View entering={FadeIn.duration(200)} style={{ marginTop: space.md, gap: space.md }}>
          <RouteCard from={{ title: loc(PICKUP.name), sub: loc(PICKUP.sub) }} />
          <View style={{ paddingHorizontal: layout.margin, gap: space.xs }}>
            <Text variant="footnote" weight="600" color="textSecondary">{tr('mobility.howLong', 'How long do you need it?')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {RENT_OPTIONS.map((h) => {
                const on = hours === h;
                return (
                  <Pressable key={h} feedback="scale" onPress={() => { haptic.selection(); setHours(h); }} accessibilityRole="radio" accessibilityState={{ selected: on }}
                    style={{ width: '48%', flexGrow: 1, height: 84, borderRadius: radii.cell, ...continuous, padding: space.sm, justifyContent: 'space-between', borderWidth: 2, borderColor: on ? (t.scheme === 'dark' ? brand.mint : brand.navy) : t.colors.separator, backgroundColor: on ? t.colors.bgSelected : t.colors.bgElevated }}>
                    <Text variant="title3" weight="800">{h >= 24 ? tr('mobility.fullDay', 'Full day') : tr('mobility.hours', '{{n}} hours', { n: h })}</Text>
                    <Text variant="subheadline" color="textSecondary" tabular>{ltr(formatMoney(fareCents('rent', 'van', { hours: h })))}{h >= 24 ? '' : ` · ${ltr('$15')}${tr('mobility.perHour', '/hour')}`}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 }}>
              <Icon name="checkmark.shield.fill" size={15} color="accentText" />
              <Text variant="footnote" color="textSecondary" style={{ flex: 1 }}>{tr('mobility.rentNote', 'A trained driver comes with the van and waits wherever you stop.')}</Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: layout.margin }}>
            <Button label={tr('mobility.continue', 'Continue')} onPress={() => push(`/mobility/plan?mode=rent&hours=${hours}`)} />
          </View>
        </Animated.View>
      )}

      <SectionHeader title={tr('mobility.built', 'Built for wheelchairs')} style={{ marginTop: space.xl }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.margin, gap: space.sm, paddingBottom: space.lg }}>
        <FeaturePhoto index={0} photo={VAN_PHOTOS.ramp} title={tr('mobility.f1', 'Rear lift, up to 350 kg')} body={tr('mobility.f1b', 'Roll on at street level. Power chairs welcome.')} />
        <FeaturePhoto index={1} photo={VAN_PHOTOS.inside} title={tr('mobility.f2', 'Stay in your chair')} body={tr('mobility.f2b', 'Four-point tie-downs and a lap belt for every ride.')} />
        <FeaturePhoto index={2} photo={VAN_PHOTOS.front} title={tr('mobility.f3', 'Drivers trained in care')} body={tr('mobility.f3b', 'Every driver is trained in lifts and safe transfers.')} />
      </ScrollView>
    </Screen>
  );
}
