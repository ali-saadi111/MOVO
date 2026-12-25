import { PayLogo } from '@/ui/flows';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { commitFlow } from '@/features/shell/commit';
import { paymentLabel } from '@/features/labels';
import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { ltr } from '@/lib/rtl';
import { useDev } from '@/stores/dev';
import { layout, space, useTheme } from '@/theme';
import { Breathe, Button, Icon, PulseRings, Shake, Text, WaitDots, go } from '@/ui';

/** 9.4 hand-off: "Finish paying in Whish" → success or "Payment didn’t go through". */
export default function PaymentHandoff() {
  const p = useLocalSearchParams<Record<string, string>>();
  const t = useTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const outcome = useDev((s) => s.paymentOutcome);
  const [state, setState] = useState<'waiting' | 'failed'>('waiting');
  const method = p.method ?? 'cash';
  // The page keeps the colour of whatever is being paid for.
  const field = t.fields[p.flow === 'order' ? 'peach' : p.flow === 'booking' ? 'lilac' : p.flow === 'ride' ? 'sky' : 'butter'];
  const titleStyle = { fontSize: 32, lineHeight: t.rtl ? 46 : 38, letterSpacing: t.rtl ? 0 : -0.8, color: field.ink };
  const total = ltr(formatMoney(Number(p.total ?? 0)));

  const succeed = (m = method) => {
    const id = commitFlow({ ...p, method: m });
    if (p.flow === 'ride') { go.replace(`/covers/success?${new URLSearchParams({ ...p, id, method: m }).toString()}`); return; }
    go.replace(`/covers/success?flow=${p.flow}&id=${id}&method=${m}&total=${p.total ?? ''}&at=${p.at ?? ''}&specialist=${p.specialist ?? ''}&service=${p.service ?? ''}&where=${p.where ?? ''}&event=${p.event ?? ''}&campaign=${p.campaign ?? ''}`);
  };

  useEffect(() => {
    if (method === 'cash') { succeed('cash'); return; }
    const id = setTimeout(() => {
      if (outcome === 'failed') { haptic.error(); setState('failed'); } else succeed();
    }, outcome === 'slow' ? 4500 : 2200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <View style={{ flex: 1, backgroundColor: field.bg, paddingTop: insets.top + space.xxxl, paddingBottom: Math.max(insets.bottom, space.md), paddingHorizontal: layout.margin }}>
      {state === 'waiting' ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg }}>
          <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
            <PulseRings size={104} color={field.ink} rings={3} endless />
            <Breathe><PayLogo method={method} size={88} /></Breathe>
          </View>
          <Text display align="center" accessibilityRole="header" style={titleStyle}>{tr('pay.finishIn', 'Finish paying in {{m}}', { m: paymentLabel(tr, method) })}</Text>
          <Text variant="body" align="center">{tr('pay.waiting', 'We’ll bring you back here when {{total}} is paid.', { total })}</Text>
          <View accessibilityRole="progressbar" accessibilityLabel={tr('pay.waitingA11y', 'Waiting for payment')}><WaitDots color={field.ink} /></View>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeInDown.springify().damping(26).stiffness(170)} style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.lg }}>
          <Shake trigger={state}><Icon name="exclamationmark.triangle" size={56} color="danger" rendering="hierarchical" /></Shake>
          <Text display align="center" accessibilityRole="header" style={titleStyle}>{tr('pay.failed', 'Payment didn’t go through')}</Text>
          <Text variant="body" align="center">{tr('pay.failedBody', 'Nothing was charged. You can try again or choose another way to pay.')}</Text>
        </Animated.View>
      )}
      <View style={{ gap: space.xs }}>
        {state === 'failed' ? (
          <>
            <Button label={tr('pay.tryAgain', 'Try again')} onPress={() => setState('waiting')} />
            {p.flow === 'order' || p.flow === 'booking' || p.flow === 'ride' ? <Button variant="plain" label={p.flow === 'order' ? tr('pay.cashInstead', 'Pay cash on delivery instead') : p.flow === 'ride' ? tr('pay.cashDriverInstead', 'Pay the driver in cash instead') : tr('pay.cashSessionInstead', 'Pay cash at the session instead')} onPress={() => succeed('cash')} /> : <Button variant="plain" label={tr('pay.otherWay', 'Choose another way to pay')} onPress={() => go.back(() => go.push(p.flow === 'donation' ? `/sheets/donate?campaign=${p.campaign}` : `/sheets/join?event=${p.event}`))} />}
          </>
        ) : (
          <Button variant="plain" label={tr('common.cancel', 'Cancel')} onPress={() => go.back()} />
        )}
      </View>
    </View>
  );
}
