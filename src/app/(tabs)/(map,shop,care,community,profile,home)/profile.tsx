import { MovoObject, type ObjectName } from '@/art/objects';
import type { TintName } from '@/theme/colors';
import { tabRoot } from '@/ui/TabRoot';
import { View } from 'react-native';

import { HeroArt } from '@/art/HeroArt';
import { sync } from '@/data';
import { mobilityLabel } from '@/features/labels';
import { CanvasActions } from '@/features/shell/HeaderButtons';
import { useLang, useLocalized, useT } from '@/i18n';
import { fmtTime, fmtWeekday } from '@/lib/dates';
import { edges } from '@/lib/rtl';
import { useActivity } from '@/stores/activity';
import { useRides } from '@/stores/rides';
import { useCaregiver } from '@/stores/caregiver';
import { useSession } from '@/stores/session';
import { useSettings, type Mobility } from '@/stores/settings';
import { continuous, layout, radii, space, useTheme } from '@/theme';
import { ActingForBar, Avatar, Button, Icon, ListRow, Pressable, Screen, Section, SectionHeader, Text, go, useTabNav } from '@/ui';

/**
 * Profile home: who you are and how you move on the mint field, one activity list
 * with live status on the right, the people you care for with Switch right there,
 * then Settings and support. The developer menu is a small footer line.
 */
function Profile() {
  const t = useTheme();
  const tr = useT();
  const lang = useLang();
  const loc = useLocalized();
  const { push } = useTabNav();
  const user = useSession((s) => s.user);
  const mob = useSettings((s) => s.mobility);
  const a = useActivity();
  const ride = useRides((x) => x.rides[0]);
  const people = useCaregiver((s) => s.people);
  const acting = useCaregiver((s) => s.actingFor);
  const switchTo = useCaregiver((s) => s.switchTo);
  const moves = mob.filter((m) => m !== 'none').map((m) => mobilityLabel(tr, m as Exclude<Mobility, 'none'>)).join(', ') || tr('profile.moveNotSet', 'Not set');
  const moveLabel = (m: Mobility[]) => m.filter((x) => x !== 'none').map((x) => mobilityLabel(tr, x as Exclude<Mobility, 'none'>)).join(', ');

  // live status for each activity row
  const next = a.bookings.filter((b) => b.status === 'upcoming').sort((x, y) => x.startsAt.localeCompare(y.startsAt))[0];
  const nextSp = next ? sync.specialist(next.specialistId) : undefined;
  const nextSvc = nextSp?.services.find((s) => s.id === next?.serviceId);
  const order = a.orders[0];
  const orderItem = order ? sync.product(order.lines[0]?.productId ?? '') : undefined;
  const orderStatus = order ? { confirmed: tr('order.confirmed', 'Confirmed'), packed: tr('order.packed', 'Packed'), onTheWay: tr('order.onTheWay', 'On the way'), delivered: tr('order.delivered', 'Delivered') }[order.status] : '';
  const savedNames = a.saved.map((id) => sync.place(id)).filter((p) => !!p).map((p) => loc(p!.name)).join(', ');
  const joined = a.events.length + a.donations.length;

  const art = <View pointerEvents="none" style={{ position: 'absolute', ...edges(t.rtl, { end: -18 }), bottom: -20, opacity: 0.9 }}><HeroArt name="chair" size={132} /></View>;

  const lead = user ? (
    <View style={{ paddingHorizontal: layout.margin, gap: space.md }}>
      {art}
      <Pressable feedback="scale" onPress={() => push('/account')} accessibilityRole="button" accessibilityLabel={`${user.fullName}, ${user.email}. ${tr('account.title', 'Your account')}`} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', alignSelf: 'flex-start' }}>
        <Avatar name={user.fullName} size={60} />
        <View style={{ flexShrink: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text variant="title3" weight="800" numberOfLines={1}>{user.fullName}</Text>
            <Icon name="chevron.right" size={13} weight="bold" color="textPrimary" mirrorInRTL />
          </View>
          <Text variant="footnote" weight="500" numberOfLines={1}>{user.email}</Text>
        </View>
      </Pressable>
      <Pressable feedback="scale" onPress={() => go.push('/how-you-move')} accessibilityRole="button" accessibilityLabel={`${tr('profile.howIMove', 'How I move')}: ${moves}. ${tr('common.edit', 'Edit')}`} style={{ alignSelf: 'flex-start', maxWidth: '70%', borderRadius: 20, ...continuous, backgroundColor: t.colors.bgElevated, paddingHorizontal: space.md, paddingVertical: 10 }}>
        <Text variant="caption1" weight="500" color="textSecondary">{tr('profile.howIMove', 'How I move')}</Text>
        <Text variant="callout" weight="700" numberOfLines={2}>{moves}</Text>
      </Pressable>
    </View>
  ) : (
    <View style={{ paddingHorizontal: layout.margin, gap: space.sm, paddingBottom: space.xs }}>
      {art}
      <Text variant="title3" weight="800" style={{ maxWidth: '72%' }}>{tr('profile.signInPitch', 'Sign in to book, order and save places')}</Text>
      <Text variant="subheadline" style={{ maxWidth: '72%' }}>{tr('profile.browseFree', 'You can browse everything without an account.')}</Text>
      <View style={{ gap: space.xs, alignItems: 'flex-start', marginTop: space.xs }}>
        <Button label={tr('auth.create', 'Create an account')} fullWidth={false} size="medium" onPress={() => go.push('/auth/sign-up')} />
        <Pressable feedback="scale" onPress={() => go.push('/auth/sign-in')} accessibilityRole="button" style={{ height: 48, paddingHorizontal: space.xl, borderRadius: 24, backgroundColor: t.colors.bgElevated, justifyContent: 'center' }}>
          <Text variant="headline">{tr('auth.login', 'Log in')}</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <Screen title={tr('profile.title', 'Your Movo')} variant="canvas" actions={<CanvasActions />} lead={lead}>
      <ActingForBar onSwitchBack={() => switchTo(null)} />
      {user ? (
        <>
          <Section header={tr('profile.activity', 'Your activity')}>
            <ListRow leading={<ObjTile name="heart" tint="lilac" />} title={tr('profile.bookings', 'My bookings')}
              subtitle={next ? `${(lang === 'ar' ? nextSp?.nameAr : nextSp?.name) ?? ''}${nextSvc ? ', ' + loc(nextSvc.name) : ''}` : tr('profile.noBookings', 'No sessions booked')} subtitleLines={1}
              trailing={next ? { type: 'value', text: `${fmtWeekday(next.startsAt, lang)} ${fmtTime(next.startsAt, lang)}` } : undefined}
              onPress={() => push('/bookings')} />
            <ListRow leading={<ObjTile name="bag" tint="peach" />} title={tr('profile.orders', 'My orders')}
              subtitle={order ? `${order.id}${orderItem ? ', ' + loc(orderItem.name) : ''}` : tr('profile.none', 'None yet')} subtitleLines={1}
              trailing={order ? { type: 'value', text: orderStatus } : undefined}
              onPress={() => push('/orders')} />
            <ListRow leading={<ObjTile name="van" tint="sky" />} title={tr('profile.rides', 'My rides')}
              subtitle={ride ? `${ride.id} · ${ride.status === 'active' ? tr('profile.rideLive', 'On the way') : ride.status === 'scheduled' ? tr('profile.rideBooked', 'Booked') : ride.status === 'done' ? tr('profile.rideDone', 'Completed') : tr('booking.cancelled', 'Cancelled')}` : tr('profile.ridesNone', 'Accessible vans, now or later')} subtitleLines={1}
              trailing={ride ? undefined : { type: 'value', text: tr('profile.bookRide', 'Book one') }}
              onPress={() => push(ride && ride.status !== 'done' && ride.status !== 'cancelled' ? `/mobility/trip/${ride.id}` : '/mobility')} />
            <ListRow leading={<ObjTile name="pin" tint="sky" />} title={tr('profile.saved', 'Saved places')}
              subtitle={savedNames || tr('profile.none', 'None yet')} subtitleLines={1}
              trailing={a.saved.length ? { type: 'value', text: tr('profile.changed', '1 changed') } : undefined}
              onPress={() => push('/saved')} />
            <ListRow leading={<ObjTile name="people" tint="butter" />} title={tr('profile.eventsGifts', 'Events and donations')}
              subtitle={joined ? tr('profile.eventsGiftsSub', '{{e}} joined · {{d}} gifts', { e: a.events.length, d: a.donations.length }) : undefined}
              trailing={joined ? undefined : { type: 'value', text: tr('profile.findOne', 'Find one') }}
              onPress={() => push('/my-events')} />
          </Section>

          <SectionHeader title={tr('profile.caringFor', 'Caring for')} actionLabel={tr('caregiver.add', 'Add a person')} actionIcon="plus" onAction={() => go.push('/sheets/add-person')} style={{ marginBottom: 0 }} />
          <Section>
            {people.length ? people.map((p) => (
              <ListRow key={p.id} leading={<Avatar name={p.firstName} size={42} hue={1} />} title={p.firstName}
                subtitle={[tr(`rel.${p.relationship.toLowerCase()}`, p.relationship), moveLabel(p.mobility)].filter(Boolean).join(' · ')} subtitleLines={1}
                trailing={{ type: 'node', node: <Button label={acting === p.id ? tr('caregiver.acting', 'Acting') : tr('caregiver.switch', 'Switch')} size="medium" variant={acting === p.id ? 'secondary' : 'primary'} fullWidth={false} onPress={() => switchTo(acting === p.id ? null : p.id)} /> }}
                onPress={() => go.push(`/sheets/person?id=${p.id}`)} />
            )) : <ListRow icon="person.badge.plus" title={tr('caregiver.add', 'Add a person')} subtitle={tr('caregiver.addSub', 'Book and order for someone you look after')} onPress={() => go.push('/sheets/add-person')} />}
          </Section>
        </>
      ) : null}
      <Section style={{ marginBottom: space.sm }}>
        <ListRow icon="gearshape" title={tr('profile.settings', 'Settings')} onPress={() => push('/settings')} />
        <ListRow icon="headphones" title={tr('profile.support', 'Get support')} onPress={() => go.push('/sheets/support')} />
      </Section>
      <Pressable onPress={() => go.push('/dev/menu')} accessibilityRole="button" accessibilityLabel={tr('profile.dev', 'Developer menu')} style={{ alignSelf: 'center', paddingVertical: space.xs, paddingHorizontal: space.md, marginBottom: space.md }}>
        <Text variant="caption1" color="textTertiary">{tr('profile.draft', 'Movo 0.1 draft')}  <Text variant="caption1" weight="600" color="textSecondary">{tr('profile.dev', 'Developer menu')}</Text></Text>
      </Pressable>
    </Screen>
  );
}

export default tabRoot('(profile)', '/(tabs)/(profile)/profile', Profile);

/** Small tinted tile with a Movo drawing, for list rows (each row takes its source tab's colour). */
function ObjTile({ name, tint }: { name: ObjectName; tint: TintName }) {
  const t = useTheme();
  const c = t.tints[tint];
  return (
    <View style={{ width: layout.tileIcon, height: layout.tileIcon, borderRadius: radii.iconTile, ...continuous, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <MovoObject name={name} size={28} ink={c.ink} cut={c.bg} />
    </View>
  );
}
