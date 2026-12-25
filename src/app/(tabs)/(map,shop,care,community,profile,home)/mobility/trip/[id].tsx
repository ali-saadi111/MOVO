import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Share, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { specialistPhoto } from '@/art/people';
import { RouteCard, chairLabel } from '@/features/mobility/components';
import { DRIVER, PICKUP, STAGES, VANS, spotById, type Stage } from '@/features/mobility/data';
import { RouteMap, along } from '@/features/mobility/RouteMap';
import { useLang, useLocalized, useT } from '@/i18n';
import { fmtDayTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { ltr } from '@/lib/rtl';
import { call, openWhatsApp } from '@/lib/whatsapp';
import { useRides } from '@/stores/rides';
import { brand, continuous, layout, radii, space, useTheme } from '@/theme';
import { Avatar, Button, EmptyState, GrowBar, HeroParallax, Icon, PageSheet, PageTitle, Pressable, Screen, StarRating, Text, TopShade, go, showBanner, type IconName } from '@/ui';

/** Where the van starts before it heads to you: a few blocks north-east. */
const START = { lat: PICKUP.lat + 0.0042, lng: PICKUP.lng + 0.0068 };
/** Draft timing: the trip plays out in about a minute so the whole flow can be seen. */
const AT = { coming: 3, arrived: 21, onTrip: 31, done: 58 };

function stageAt(sec: number): Stage {
  if (sec < AT.coming) return 'assigned';
  if (sec < AT.arrived) return 'coming';
  if (sec < AT.onTrip) return 'arrived';
  if (sec < AT.done) return 'onTrip';
  return 'done';
}

function Action({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  const t = useTheme();
  return (
    <Pressable feedback="scale" onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: danger ? (t.scheme === 'dark' ? 'rgba(248,113,113,0.16)' : 'rgba(197,48,48,0.08)') : t.colors.fill, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={danger ? 'danger' : 'textPrimary'} fill />
      </View>
      <Text variant="caption1" weight="600" numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export default function Trip() {
  const p = useLocalSearchParams<{ id: string; stage?: Stage }>();
  const t = useTheme();
  const tr = useT();
  const lang = useLang();
  const loc = useLocalized();
  const insets = useSafeAreaInsets();
  const ride = useRides((s) => s.rides.find((r) => r.id === p.id));
  const finishRide = useRides((s) => s.finishRide);
  const [now, setNow] = useState(() => Date.now());
  const [stars, setStars] = useState(0);
  const announced = useRef<Stage | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const sec = ride ? (now - new Date(ride.createdAt).getTime()) / 1000 : 0;
  const scheduled = ride?.status === 'scheduled';
  const stage: Stage = p.stage ?? (ride?.status === 'done' ? 'done' : scheduled ? 'assigned' : stageAt(sec));

  useEffect(() => {
    if (!ride || p.stage || scheduled || announced.current === stage) return;
    const first = announced.current === null;
    announced.current = stage;
    if (first) return;
    if (stage === 'arrived') {
      haptic.success();
      showBanner({ icon: 'car.side.fill', tone: 'mint', title: tr('trip.bannerHere', 'Your van is here'), body: tr('trip.bannerHereBody', '{{name}} is lowering the lift on Makdessi Street.', { name: loc(DRIVER.name).split(' ')[0] }) });
    }
    if (stage === 'done') { haptic.success(); finishRide(ride.id); }
  }, [stage, ride, p.stage, scheduled, tr, loc, finishRide]);

  if (!ride) return <Screen title={tr('trip.title', 'Your ride')}><EmptyState symbol="car.side.fill" message={tr('trip.missing', 'We couldn’t find this ride.')} actionLabel={tr('mobility.bookOne', 'Book a ride')} onAction={() => go.replace('/(tabs)/(map)/mobility')} /></Screen>;

  const van = VANS[ride.van];
  const to = spotById(ride.toId);
  const rent = ride.mode === 'rent';
  const first = loc(DRIVER.name).split(' ')[0];
  const cancelled = ride.status === 'cancelled';
  const step = STAGES.indexOf(stage);
  // Van position and minutes left for each stage.
  const comingT = Math.min(1, Math.max(0, (sec - AT.coming) / (AT.arrived - AT.coming)));
  const tripT = Math.min(1, Math.max(0, (sec - AT.onTrip) / (AT.done - AT.onTrip)));
  const shownComing = p.stage === 'coming' ? 0.45 : comingT;
  const shownTrip = p.stage === 'onTrip' ? 0.5 : tripT;
  const vanPos = cancelled || scheduled ? null
    : stage === 'assigned' ? START
    : stage === 'coming' ? along(START, PICKUP, shownComing)
    : stage === 'arrived' ? PICKUP
    : stage === 'onTrip' ? (to ? along(PICKUP, to, shownTrip) : PICKUP)
    : to ?? PICKUP;
  const minsAway = Math.max(1, Math.round(van.minutesAway * (1 - shownComing)));
  const minsLeft = Math.max(1, Math.round(12 * (1 - shownTrip)));
  const mapH = 380 + insets.top;

  const headline = cancelled ? tr('trip.cancelled', 'Ride cancelled')
    : scheduled ? tr('trip.scheduled', 'Booked for {{when}}', { when: fmtDayTime(ride.at!, lang) })
    : { assigned: tr('trip.assigned', '{{name}} is getting the van ready', { name: first }),
        coming: tr('trip.coming', '{{name}} is {{n}} min away', { name: first, n: minsAway }),
        arrived: tr('trip.arrived', 'Your van is here'),
        onTrip: rent ? tr('trip.onRent', 'Enjoy your day out') : tr('trip.onTrip', '{{n}} min to {{place}}', { n: minsLeft, place: to ? loc(to.name) : '' }),
        done: rent ? tr('trip.rentDone', 'Hope it was a good day') : tr('trip.done', 'You’ve arrived') }[stage];
  const subline = cancelled ? tr('trip.cancelledSub', 'You weren’t charged.')
    : scheduled ? tr('trip.scheduledSub', 'We’ll send you {{name}}’s details the evening before.', { name: tr('trip.driver', 'your driver') })
    : { assigned: tr('trip.assignedSub', 'Checking the lift and tie-downs for your {{chair}}.', { chair: chairLabel(tr, ride.chair).toLowerCase() }),
        coming: ride.assist ? tr('trip.comingAssist', 'They’ll come to your door to help you onto the lift.') : tr('trip.comingSub', 'Meet the van on Makdessi Street.'),
        arrived: tr('trip.arrivedSub', 'The lift is down and the driver is waiting. Take your time.'),
        onTrip: tr('trip.onTripSub', 'Your chair is secured with four tie-downs.'),
        done: tr('trip.doneSub', 'How was your ride with {{name}}?', { name: first }) }[stage];
  const steps = [tr('trip.s1', 'Ready'), tr('trip.s2', 'On the way'), tr('trip.s3', 'Here'), rent ? tr('trip.s4rent', 'Out') : tr('trip.s4', 'Riding')];

  const finish = () => {
    go.dismissTo('/(tabs)/(map)');
    if (stars) showBanner({ icon: 'star.fill', tone: 'mint', title: tr('trip.ratedTitle', 'Thanks for rating your ride'), body: tr('trip.ratedBody', 'You gave {{name}} {{n}} of 5 stars.', { name: first, n: stars }) });
  };
  const share = () => Share.share({ message: tr('trip.shareMsg', 'I’m in a Movo van with {{name}} ({{plate}}). Ride {{id}}.', { name: loc(DRIVER.name), plate: DRIVER.plate, id: ride.id }) }).catch(() => {});

  return (
    <Screen title={tr('trip.title', 'Your ride')} variant="hero" heroHeight={mapH}>
      <HeroParallax height={mapH}>
      <RouteMap from={PICKUP} to={rent ? null : to} van={vanPos} height={mapH} topInset={insets.top + 44} bottomInset={60} focus={stage === 'coming' || stage === 'assigned' ? 'van' : 'route'}>
        <TopShade />
      </RouteMap>
      </HeroParallax>

      <PageSheet over>
      <View style={{ marginHorizontal: layout.margin, gap: space.md }}>
        <Animated.View key={stage + String(cancelled)} entering={t.reduceMotion ? undefined : FadeInDown.duration(280)} style={{ gap: 4 }} accessibilityLiveRegion="polite">
          <PageTitle>{headline}</PageTitle>
          <Text variant="subheadline" color="textSecondary">{subline}</Text>
        </Animated.View>
        {!cancelled && !scheduled ? (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {steps.map((s, i) => (
                <View key={s} style={{ flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: t.colors.fill }}>
                  {/* The step you are on fills as the van moves. */}
                  <GrowBar delay={i * 90} value={stage === 'done' || i < step ? 1 : i > step ? 0 : stage === 'coming' ? 0.12 + shownComing * 0.88 : stage === 'onTrip' ? 0.12 + shownTrip * 0.88 : 1}
                    style={{ height: 6, borderRadius: 3, backgroundColor: stage === 'done' || i < step ? (t.scheme === 'dark' ? brand.mint : brand.navy) : t.colors.accent }} />
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row' }}>
              {steps.map((s, i) => <Text key={s} variant="caption2" weight={i === Math.min(step, 3) ? '700' : '500'} color={i === Math.min(step, 3) ? 'textPrimary' : 'textTertiary'} style={{ flex: 1 }} numberOfLines={1}>{s}</Text>)}
            </View>
          </View>
        ) : null}

        {stage === 'done' && !cancelled ? (
          <Animated.View entering={FadeInDown.springify().damping(20)} style={{ alignItems: 'center', gap: space.sm, paddingTop: space.xs }}>
            <StarRating value={stars} onChange={setStars} size={36} label={tr('trip.rate', 'Rate your ride')} />
            <Button label={stars ? tr('trip.thanks', 'Send and finish') : tr('common.done', 'Done')} onPress={finish} />
          </Animated.View>
        ) : null}
      </View>

      {!cancelled ? (
        <>
          {/* Driver and van */}
          <View style={{ marginHorizontal: layout.margin, marginTop: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radii.card, ...continuous, backgroundColor: t.tints.sky.bg }}>
            <Avatar name={loc(DRIVER.name)} size={56} photo={specialistPhoto(DRIVER.photo)} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="headline" weight="800" numberOfLines={1}>{scheduled ? tr('trip.driverSoon', 'Driver confirmed the evening before') : loc(DRIVER.name)}</Text>
              {!scheduled ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon name="star.fill" size={13} color={{ raw: '#F4B740' }} />
                  <Text variant="footnote" weight="600" tabular>{ltr(String(DRIVER.rating))}</Text>
                  <Text variant="footnote" color="textSecondary" numberOfLines={1}>{`${tr('trip.trips', '{{n}} trips', { n: ltr(DRIVER.trips.toLocaleString('en-US')) })}`}</Text>
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <View style={{ paddingHorizontal: 8, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: t.colors.textPrimary, justifyContent: 'center' }}>
                  <Text variant="caption1" weight="800" tabular style={{ letterSpacing: 1 }}>{ltr(DRIVER.plate)}</Text>
                </View>
                <Text variant="footnote" color="textSecondary" numberOfLines={1}>{loc(van.name)}</Text>
              </View>
            </View>
            <Image source={van.photo} style={{ width: 84, height: 64, borderRadius: 14 }} contentFit="cover" />
          </View>

          {stage !== 'done' ? (
            <View style={{ flexDirection: 'row', paddingHorizontal: layout.margin, marginTop: space.md }}>
              <Action icon="phone.fill" label={tr('booking.callShort', 'Call')} onPress={() => call(DRIVER.phone)} />
              <Action icon="message.fill" label={tr('booking.message', 'Message')} onPress={() => openWhatsApp(`About my Movo ride ${ride.id}`)} />
              <Action icon="square.and.arrow.up.fill" label={tr('trip.share', 'Share trip')} onPress={share} />
              {step < 3 ? <Action icon="xmark.circle.fill" danger label={tr('common.cancel', 'Cancel')} onPress={() => go.push(`/sheets/confirm?kind=cancelRide&id=${ride.id}`)} /> : null}
            </View>
          ) : null}
        </>
      ) : null}

      <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin, marginTop: space.xl, marginBottom: space.sm }}>{tr('trip.details', 'Trip details')}</Text>
      <RouteCard from={{ title: loc(PICKUP.name), sub: loc(PICKUP.sub) }} to={rent ? { title: ride.hours && ride.hours >= 24 ? tr('mobility.fullDay', 'Full day') : tr('mobility.hours', '{{n}} hours', { n: ride.hours ?? 2 }), sub: tr('ride.driverIncluded', 'Driver included') } : to ? { title: loc(to.name), sub: loc(to.sub) } : null} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginHorizontal: layout.margin, marginTop: space.sm }}>
        {[chairLabel(tr, ride.chair),
          ride.companions ? tr('done.rideCompanions', '+{{n}} companion', { n: ride.companions }) : tr('done.rideSolo', 'Just you'),
          ...(ride.assist ? [tr('ride.assist', 'Help from your door')] : []),
        ].map((label) => (
          <View key={label} style={{ justifyContent: 'center', height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: t.tints.sky.bg }}>
            <Text variant="footnote" weight="600" style={{ color: t.tints.sky.ink }}>{label}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: layout.margin, marginTop: space.md, marginBottom: space.xl }}>
        <Text variant="body" color="textSecondary">{ride.payment === 'cash' ? tr('pay.cashDriver', 'Cash to driver') : tr('done.paid', 'Paid')}</Text>
        <Text variant="headline" tabular>{ltr(formatMoney(ride.fareCents))}</Text>
      </View>
      </PageSheet>
    </Screen>
  );
}
