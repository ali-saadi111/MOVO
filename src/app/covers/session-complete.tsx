import { useLocalSearchParams } from 'expo-router';
import { specialistPhoto } from '@/art/people';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sync } from '@/data';
import { useLang, useT } from '@/i18n';
import { fmtDayTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { useActivity } from '@/stores/activity';
import { continuous, layout, radii, space, useTheme } from '@/theme';
import { Avatar, Button, Enter, PageSheet, PlanProgress, StarRating, SuccessTick, Text, go, showBanner } from '@/ui';

/** Session complete (App Experience): plan progress, a note, a rating and the next session. */
export default function SessionComplete() {
  const { specialist = 'sp_maya' } = useLocalSearchParams<{ specialist?: string }>();
  const t = useTheme();
  const tr = useT();
  const lang = useLang();
  const insets = useSafeAreaInsets();
  const s = sync.specialist(specialist)!;
  const [stars, setStars] = useState(0);
  // Same time next week, the usual rhythm of a plan.
  const [nextSession] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 7); d.setHours(10, 0, 0, 0); return d.toISOString(); });
  const last = useActivity((x) => x.bookings.find((b) => b.specialistId === s.id));
  const addBooking = useActivity((x) => x.addBooking);
  const when = fmtDayTime(nextSession, lang);
  const bookNext = () => {
    haptic.success();
    addBooking({ id: `bk_${nextSession.slice(5, 10).replace('-', '')}${s.years}`, specialistId: s.id, serviceId: last?.serviceId ?? s.services[0].id, startsAt: nextSession, where: last?.where ?? (s.homeVisit ? 'home' : 'clinic'), payment: 'cash', status: 'upcoming' });
    go.back(() => showBanner({ icon: 'calendar', tone: 'mint', title: tr('done.bookingTitle', 'Booking confirmed!'), body: tr('book.movedBody', 'See you on {{when}}.', { when }) }));
  };
  const name = lang === 'ar' ? s.nameAr : s.name;
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.bgPrimary, paddingBottom: Math.max(insets.bottom, space.md) }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ alignItems: 'center', gap: space.md, backgroundColor: t.fields.lilac.bg, paddingTop: insets.top + space.xxl, paddingBottom: space.xxl + radii.sheet, paddingHorizontal: layout.margin }}>
          <SuccessTick size={80} />
          <Animated.View entering={FadeInDown.delay(250).springify()}><Text display align="center" accessibilityRole="header" style={{ fontSize: 34, lineHeight: t.rtl ? 48 : 40, letterSpacing: t.rtl ? 0 : -0.8, color: t.fields.lilac.ink }}>{tr('session.title', 'Session done. Well moved.')}</Text></Animated.View>
        </View>
        <PageSheet over style={{ paddingHorizontal: layout.margin, gap: space.xl }}>
        <Animated.View entering={FadeInDown.delay(350).springify()}><PlanProgress done={5} total={8} /></Animated.View>
        <Animated.View entering={FadeInDown.delay(420).springify()} style={{ borderRadius: radii.card, ...continuous, backgroundColor: t.colors.fill, padding: space.md, gap: space.sm }}>
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <Avatar name={s.name} hue={s.avatarHue} size={40} photo={specialistPhoto(s.id)} />
            <Text variant="headline">{tr('session.noteFrom', 'A note from {{name}}', { name })}</Text>
          </View>
          <Text variant="body">{tr('session.note', 'Great work on the transfers today. Keep doing the shoulder stretches twice a day, and we’ll add standing balance next time.')}</Text>
        </Animated.View>
        <View style={{ gap: space.xs }}>
          <Text variant="headline">{tr('session.rate', 'How was today’s session?')}</Text>
          <StarRating value={stars} onChange={(n) => { setStars(n); haptic.selection(); }} label={tr('session.rate', 'How was today’s session?')} />
          {stars ? <Enter key="thanks" distance={10}><Text variant="subheadline" weight="600" color="accentText">{tr('session.rated', 'Thanks, {{name}} will see your rating.', { name })}</Text></Enter> : null}
        </View>
        </PageSheet>
      </ScrollView>
      <View style={{ paddingHorizontal: layout.margin, gap: space.xs }}>
        <Button label={tr('session.bookNext', 'Book {{when}}', { when })} onPress={bookNext} />
        <Button label={tr('session.another', 'Choose another time')} variant="plain" onPress={() => { go.back(() => go.push(`/(tabs)/(care)/book/${s.id}`)); }} />
      </View>
    </View>
  );
}
