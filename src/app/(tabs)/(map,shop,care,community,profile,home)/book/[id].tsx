import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { specialistPhoto } from '@/art/people';
import { sync } from '@/data';
import { useSlots, useSpecialist } from '@/data/queries';
import { careAddress, dayOf, serviceFor, useSeededCareDraft, whereFor, type Where } from '@/features/care/booking';
import { paymentLabel } from '@/features/labels';
import { useLang, useLocalized, useT } from '@/i18n';
import { fmtDay, fmtTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { ltr } from '@/lib/rtl';
import { useActivity } from '@/stores/activity';
import { useDev } from '@/stores/dev';
import { continuous, layout, radii, space, useTheme } from '@/theme';
import { Avatar, Button, DayStrip, Icon, ListRow, PayLogo, Pressable, RollingText, Screen, Section, Shake, Skeleton, StickyCTA, STICKY_CTA_SPACE, Text, TimeSlotGrid, go, showBanner } from '@/ui';

/** One screen: day, time, then where and how to pay as tap-to-change rows. The bar sums it up above Book. */
export default function BookTime() {
  const p = useLocalSearchParams<{ id: string; where?: Where; at?: string; service?: string; move?: string }>();
  const id = p.id;
  const t = useTheme();
  const tr = useT();
  const lang = useLang();
  const loc = useLocalized();
  const s = useSpecialist(id).data;
  const [d] = useSeededCareDraft({ service: p.service, where: p.where });
  // Rescheduling: pick a new time for a booking that exists, with nothing new to pay.
  const moving = useActivity((x) => (p.move ? x.bookings.find((b) => b.id === p.move) : undefined));
  const moveBooking = useActivity((x) => x.moveBooking);
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(0, 0, 0, 0);
  const [day, setDay] = useState(p.at ? dayOf(p.at) : tomorrow.toISOString());
  const [slot, setSlot] = useState<string | null>(p.at ?? null);
  const [justTaken, setJustTaken] = useState(false);
  const slots = useSlots(id, day);
  const slotTaken = useDev((x) => x.slotTaken);
  if (!s) return <Screen title={tr('book.title', 'Choose a time')}><View style={{ padding: layout.margin, gap: space.md }}><Skeleton height={64} radius={16} /><Skeleton height={84} radius={30} /></View></Screen>;

  const svc = serviceFor(s, d.service);
  const where = whereFor(s, d.where);
  const clinic = s.clinic ? sync.place(s.clinic.placeId) : null;
  const addr = careAddress(d.addr);
  const price = ltr(formatMoney(svc.priceCents));
  const name = lang === 'ar' ? s.nameAr : s.name;
  const list = slots.data ?? [];
  const morning = list.filter((x) => new Date(x.startsAt).getHours() < 12);
  const afternoon = list.filter((x) => new Date(x.startsAt).getHours() >= 12);
  const edit = (kind: string) => go.push(`/sheets/care-edit?kind=${kind}&id=${s.id}`);
  const paySub = { cash: tr('pay.cashSession', 'Pay cash at the session'), whish: tr('pay.whishSub', 'Finish in the Whish app'), omt: tr('pay.omtSub', 'Pay at any OMT branch with a code'), card: tr('pay.cardSub', 'Visa or Mastercard') }[d.pay];

  const confirm = () => {
    if (!slot) return;
    if (slotTaken && !justTaken) { haptic.error(); setJustTaken(true); setSlot(null); return; }
    if (moving) {
      haptic.success();
      moveBooking(moving.id, { startsAt: slot, where, serviceId: svc.id });
      go.back(() => showBanner({ icon: 'calendar', tone: 'mint', title: tr('book.moved', 'Booking moved'), body: tr('book.movedBody', 'See you on {{when}}.', { when: `${fmtDay(slot, lang)}, ${fmtTime(slot, lang)}` }) }));
      return;
    }
    go.push(`/covers/payment?flow=booking&method=${d.pay}&total=${svc.priceCents}&specialist=${id}&service=${svc.id}&at=${encodeURIComponent(slot)}&where=${where}`);
  };
  const label = moving ? tr('book.moveCta', 'Move booking') : d.pay === 'cash' ? tr('book.ctaShort', 'Book') : tr('checkout.payWith', 'Pay {{total}} with {{m}}', { total: price, m: paymentLabel(tr, d.pay) });
  const group = (title: string, items: typeof list, first: boolean) => (items.length ? (
    <View style={{ gap: 6, marginTop: first ? 0 : space.md }}>
      <Text variant="headline" weight="800" style={{ marginHorizontal: layout.margin, marginBottom: 2 }}>{title}</Text>
      <TimeSlotGrid compact slots={items} value={slot} onChange={setSlot} />
    </View>
  ) : null);

  return (
    <Screen title={moving ? tr('book.moveTitle', 'Choose a new time') : tr('book.title', 'Choose a time')} variant="detail" contentBottom={STICKY_CTA_SPACE + 24}
      footer={
        <StickyCTA note={
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 4 }}>
            <RollingText value={slot ? new Date(slot).getTime() : 0} text={`${slot ? `${fmtDay(slot, lang)}, ${fmtTime(slot, lang)}` : tr('care.chooseTime', 'Choose a time')}, ${tr('care.minutes', '{{n}} min', { n: svc.minutes })}`}
              variant="subheadline" weight={slot ? '600' : '400'} color={slot ? 'textPrimary' : 'textSecondary'} numberOfLines={1} boxStyle={{ flex: 1 }} />
            <RollingText value={svc.priceCents} text={price} variant="headline" />
          </View>
        }>
          <Button label={label} disabledReason={slot ? null : tr('care.chooseTime', 'Choose a time')} onPress={confirm} />
        </StickyCTA>
      }
      lead={(
        <Pressable feedback={s.services.length > 1 ? 'scale' : 'none'} disabled={s.services.length < 2} onPress={() => edit('service')} accessibilityRole="button"
          accessibilityLabel={`${name}, ${loc(svc.name)}${s.services.length > 1 ? `. ${tr('common.change', 'Change')}` : ''}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginHorizontal: layout.margin, padding: space.sm, borderRadius: radii.card, ...continuous, backgroundColor: t.colors.bgElevated }}>
          <Avatar name={s.name} size={52} photo={specialistPhoto(s.id)} />
          <View style={{ flex: 1 }}>
            <Text variant="headline" numberOfLines={1}>{name}</Text>
            <Text variant="footnote" color="textSecondary" numberOfLines={1}>{loc(svc.name)}, {tr('care.minutes', '{{n}} min', { n: svc.minutes })}</Text>
          </View>
          {s.services.length > 1 ? <Text variant="subheadline" weight="600" color="accentText">{tr('common.change', 'Change')}</Text> : null}
        </Pressable>
      )}>
      {justTaken ? (
        <Shake trigger={justTaken} style={{ marginHorizontal: layout.margin, marginBottom: space.md, flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radii.card, backgroundColor: t.scheme === 'dark' ? 'rgba(248,113,113,0.14)' : 'rgba(197,48,48,0.07)' }}>
          <Icon name="exclamationmark.triangle" size={18} color="danger" />
          <Text variant="subheadline" style={{ flex: 1 }}>{tr('book.taken', 'That time was just taken. Choose another one.')}</Text>
        </Shake>
      ) : null}

      <View>
        <DayStrip value={day} onChange={(v) => { setDay(v); setSlot(null); }} />
      </View>
      <View style={{ marginTop: space.md, marginBottom: space.lg }}>
        {slots.isLoading ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: layout.margin }}>{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} width="23%" height={44} radius={22} />)}</View>
        ) : (
          <>
            {group(tr('book.morning', 'Morning'), morning, true)}
            {group(tr('book.afternoon', 'Afternoon'), afternoon, !morning.length)}
          </>
        )}
      </View>

      <Section>
        {where === 'home'
          ? <ListRow icon="house.fill" title={tr('care.atHome', 'At your home')} subtitle={addr.sub} subtitleLines={1} onPress={() => edit('where')} />
          : <ListRow icon="building.2" title={clinic ? loc(clinic.name) : tr('care.atClinic', 'At the clinic')} subtitle={clinic ? `${tr('care.atClinic', 'At the clinic')} · ${loc(clinic.street)}` : undefined} subtitleLines={1} onPress={() => edit('where')} />}
        {moving ? null : <ListRow leading={<PayLogo method={d.pay} size={layout.tileIcon} />} title={d.pay === 'cash' ? tr('pay.cash', 'Cash') : paymentLabel(tr, d.pay)} subtitle={paySub} onPress={() => edit('pay')} />}
      </Section>
    </Screen>
  );
}
