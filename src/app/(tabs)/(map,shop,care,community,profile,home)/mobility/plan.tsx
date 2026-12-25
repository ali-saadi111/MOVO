import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChoiceTile, NeedRow, PayPills, RouteCard, VanOption, chairIcon, chairLabel } from '@/features/mobility/components';
import { PICKUP, VANS, fareCents, routeKm, routeMinutes, spotById, type ChairKind, type VanKind } from '@/features/mobility/data';
import { RouteMap } from '@/features/mobility/RouteMap';
import { useLang, useLocalized, useT } from '@/i18n';
import { fmtDay, fmtTime } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { ltr } from '@/lib/rtl';
import { useRides } from '@/stores/rides';
import { layout, space, useTheme } from '@/theme';
import { Button, ChipRow, Collapse, DayStrip, HeroParallax, RollingText, PageSheet, PageTitle, Screen, Segmented, Stepper, StickyCTA, STICKY_CTA_SPACE, Switch, Text, TopShade, go, useMobilityFor } from '@/ui';

const TIMES = ['08:00', '09:00', '10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00'];
const CHAIRS: ChairKind[] = ['manual', 'power', 'scooter', 'transfer'];

/** Trip setup on one screen: route on the map, when, which van, your needs, how to pay. */
export default function RidePlan() {
  const p = useLocalSearchParams<{ mode?: string; to?: string; hours?: string }>();
  const t = useTheme();
  const tr = useT();
  const lang = useLang();
  const loc = useLocalized();
  const insets = useSafeAreaInsets();
  const mob = useMobilityFor();
  const draft = useRides((s) => s.draft);
  const setDraft = useRides((s) => s.setDraft);
  const rent = p.mode === 'rent';
  const hours = Number(p.hours ?? 4);
  const to = rent ? null : spotById(p.to) ?? spotById('aubmc');
  const km = to ? routeKm(to) : 0;
  const mins = routeMinutes(km);
  const [when, setWhen] = useState(0);
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(0, 0, 0, 0);
  const [day, setDay] = useState(tomorrow.toISOString());
  const [time, setTime] = useState<string | null>(null);
  const [van, setVan] = useState<VanKind>('van');
  const chair: ChairKind = draft.chair ?? (mob === 'power' ? 'power' : mob === 'walker-crutches' ? 'transfer' : 'manual');
  const fare = (k: VanKind) => fareCents(rent ? 'rent' : 'ride', k, { km, hours });
  const later = when === 1;
  const at = later && time ? (() => { const d = new Date(day); const [h, m] = time.split(':').map(Number); d.setHours(h, m, 0, 0); return d.toISOString(); })() : null;
  const mapH = 300 + insets.top;

  const confirm = () => {
    const q = new URLSearchParams({ flow: 'ride', mode: rent ? 'rent' : 'ride', to: to?.id ?? '', hours: rent ? String(hours) : '', at: at ?? '', van, chair, companions: String(draft.companions), assist: draft.assist ? '1' : '0', method: draft.pay, total: String(fare(van)) });
    go.push(`/covers/payment?${q.toString()}`);
  };
  const cta = rent
    ? tr('ride.ctaRent', 'Rent {{van}} for {{h}}', { van: loc(VANS[van].name), h: hours >= 24 ? tr('mobility.fullDayLower', 'the day') : tr('mobility.hours', '{{n}} hours', { n: hours }) })
    : later ? tr('ride.ctaLater', 'Schedule {{van}}', { van: loc(VANS[van].name) }) : tr('ride.ctaNow', 'Book {{van}}', { van: loc(VANS[van].name) });

  return (
    <Screen title={rent ? tr('ride.rentTitle', 'Rent a van') : tr('ride.title', 'Your ride')} variant="hero" heroHeight={mapH} contentBottom={STICKY_CTA_SPACE + 24}
      footer={
        <StickyCTA note={
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 4 }}>
            <Text variant="subheadline" color="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
              {later ? (time && at ? `${fmtDay(at, lang)}, ${fmtTime(at, lang)}` : tr('care.chooseTime', 'Choose a time')) : rent ? tr('ride.startsNow', 'Starts in {{n}} min', { n: VANS[van].minutesAway }) : tr('ride.pickupIn', 'Pickup in {{n}} min', { n: VANS[van].minutesAway })}
            </Text>
            <RollingText value={fare(van)} text={ltr(formatMoney(fare(van)))} variant="headline" />
          </View>
        }>
          <Button label={cta} disabledReason={later && !time ? tr('care.chooseTime', 'Choose a time') : null} onPress={confirm} />
        </StickyCTA>
      }>
      <HeroParallax height={mapH}>
        <RouteMap from={PICKUP} to={to} height={mapH} topInset={insets.top + 44} bottomInset={56}>
          <TopShade />
        </RouteMap>
      </HeroParallax>

      <PageSheet over>
      <PageTitle style={{ marginHorizontal: layout.margin }}>{rent ? tr('ride.rentTitle', 'Rent a van') : tr('ride.title', 'Your ride')}</PageTitle>
      <RouteCard style={{ marginTop: space.sm }}
        from={{ title: loc(PICKUP.name), sub: loc(PICKUP.sub) }}
        to={to ? { title: loc(to.name), sub: ltr(`${km.toFixed(1)} km, ${tr('ride.minShort', '{{n}} min', { n: mins })}`) } : null}
        onEdit={go.back} />
      {rent ? (
        <Text variant="footnote" color="textSecondary" style={{ marginHorizontal: layout.margin + 4, marginTop: space.xs }}>{tr('ride.rentInfo', 'Go wherever you like. The driver waits at every stop.')}</Text>
      ) : null}

      <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin, marginTop: space.xl, marginBottom: space.sm }}>{tr('ride.when', 'When')}</Text>
      <Segmented style={{ marginHorizontal: layout.margin }} values={[rent ? tr('ride.startNow', 'Start now') : tr('ride.now', 'Now'), tr('ride.schedule', 'Schedule')]} index={when} onChange={setWhen} />
      <Collapse open={later}>
        <View style={{ paddingTop: space.md, gap: space.sm }}>
          <DayStrip value={day} onChange={setDay} days={14} />
          <ChipRow options={TIMES.map((x) => ({ value: x, label: ltr(x) }))} value={time ?? ''} onChange={(v) => setTime(v)} />
        </View>
      </Collapse>

      <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin, marginTop: space.xl, marginBottom: space.sm }}>{tr('ride.chooseVan', 'Choose your van')}</Text>
      <View style={{ paddingHorizontal: layout.margin, gap: space.sm }}>
        {(['van', 'xl'] as VanKind[]).map((k) => <VanOption key={k} kind={k} rent={rent} selected={van === k} fare={fare(k)} onPress={() => setVan(k)} />)}
      </View>

      <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin, marginTop: space.xl, marginBottom: 4 }}>{tr('ride.needs', 'Your needs')}</Text>
      <Text variant="footnote" color="textSecondary" style={{ marginHorizontal: layout.margin, marginBottom: space.sm }}>{tr('ride.needsSub', 'Your driver sees this before pickup, so the van is ready for you.')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, paddingHorizontal: layout.margin }}>
        {CHAIRS.map((c) => <ChoiceTile key={c} icon={chairIcon[c]} label={chairLabel(tr, c)} selected={chair === c} onPress={() => setDraft({ chair: c })} />)}
      </View>
      <View style={{ marginHorizontal: layout.margin, marginTop: space.sm }}>
        <NeedRow icon="person.2.fill" title={tr('ride.companions', 'Companions')} sub={tr('ride.companionsSub', 'A caregiver or friend riding along')}
          control={<Stepper value={draft.companions} min={0} max={van === 'xl' ? 4 : 3} onChange={(n) => setDraft({ companions: n })} label={tr('ride.companions', 'Companions')} />} />
        <View style={{ height: 1, backgroundColor: t.colors.separator, marginStart: layout.tileIcon + space.sm }} />
        <NeedRow icon="hand.raised.fill" title={tr('ride.assist', 'Help from your door')} sub={tr('ride.assistSub', 'The driver meets you at the door and helps you onto the lift')}
          control={<Switch value={draft.assist} onValueChange={(v) => setDraft({ assist: v })} label={tr('ride.assist', 'Help from your door')} />} />
      </View>

      <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin, marginTop: space.xl, marginBottom: space.sm }}>{tr('pay.header', 'Payment')}</Text>
      <PayPills value={draft.pay} onChange={(m) => setDraft({ pay: m })} />
      <Text variant="caption1" color="textSecondary" style={{ marginHorizontal: layout.margin, marginTop: space.sm, marginBottom: space.lg }}>
        {tr('ride.fareNote', 'Fixed price, no surge. Free cancellation until the driver is on the way.')}
      </Text>
      </PageSheet>
    </Screen>
  );
}
