import { View } from 'react-native';

import { useCartTotals } from '@/features/shop/cart';
import { addressLine, useCheckoutDraft } from '@/features/shop/checkout';
import { paymentLabel } from '@/features/labels';
import { useLocalized, useT } from '@/i18n';
import { formatMoney } from '@/lib/money';
import { ltr } from '@/lib/rtl';
import { continuous, layout, radii, space, useTheme } from '@/theme';
import { Button, Divider, ListRow, PayLogo, Pressable, ProductThumb, Screen, Section, StickyCTA, STICKY_CTA_SPACE, SummaryRow, Text, go } from '@/ui';

/** One screen: every choice is a row showing what's picked; tapping it opens a sheet to change it. */
export default function Checkout() {
  const t = useTheme();
  const tr = useT();
  const loc = useLocalized();
  const { items, subtotal, delivery, total } = useCartTotals();
  const [d] = useCheckoutDraft();
  const addr = addressLine(d);
  const price = ltr(formatMoney(total));
  const edit = (kind: string) => go.push(`/sheets/checkout-edit?kind=${kind}`);
  const label = d.pay === 'cash' ? tr('checkout.place', 'Place order · {{total}}', { total: price }) : tr('checkout.payWith', 'Pay {{total}} with {{m}}', { total: price, m: paymentLabel(tr, d.pay) });
  // What's still missing. The button then opens that choice instead of paying.
  const missing = !addr ? { label: tr('checkout.needAddress', 'Add a delivery address'), kind: 'address' } : d.phone.trim().length < 8 ? { label: tr('checkout.needPhone', 'Add a delivery phone'), kind: 'phone' } : null;
  const paySub = { cash: tr('pay.cashDelivery', 'Cash on delivery'), whish: tr('pay.whishSub', 'Finish in the Whish app'), omt: tr('pay.omtSub', 'Pay at any OMT branch with a code'), card: tr('pay.cardSub', 'Visa or Mastercard') }[d.pay];
  const names = items.map((x) => (x.qty > 1 ? `${x.qty}× ${loc(x.p.name)}` : loc(x.p.name))).join(', ');

  return (
    <Screen title={tr('checkout.title', 'Checkout')} variant="detail" contentBottom={STICKY_CTA_SPACE}
      footer={<StickyCTA><Button label={missing?.label ?? label} variant={missing ? 'secondary' : 'primary'} onPress={() => (missing ? edit(missing.kind) : go.push(`/covers/payment?flow=order&method=${d.pay}&total=${total}`))} /></StickyCTA>}
      lead={(
        <Pressable feedback="scale" onPress={() => go.back()} accessibilityRole="button" accessibilityLabel={names}
          style={{ marginHorizontal: layout.margin, padding: space.sm, gap: space.sm, flexDirection: 'row', alignItems: 'center', borderRadius: radii.card, ...continuous, backgroundColor: t.colors.bgElevated }}>
          {items.slice(0, 2).map((x) => <ProductThumb key={x.productId} image={x.p.images[0]} size={60} />)}
          <View style={{ flex: 1, gap: 1 }}>
            <Text variant="headline" weight="800">{items.length === 1 ? tr('checkout.itemsOne', '1 item') : tr('checkout.items', '{{n}} items', { n: items.length })}</Text>
            <Text variant="footnote" color="textSecondary" numberOfLines={2}>{names}</Text>
          </View>
        </Pressable>
      )}>
      <Section header={tr('checkout.delivery', 'Delivery')}>
        <ListRow icon="mappin" title={addr?.title ?? tr('checkout.addAddress', 'Add an address')} subtitle={addr?.sub} subtitleLines={1} onPress={() => edit('address')} />
        <ListRow icon="phone.fill" title={d.phone || tr('checkout.phone', 'Delivery phone')} subtitle={tr('checkout.phoneHelp', 'The driver calls this number when they arrive.')} subtitleLines={1} onPress={() => edit('phone')} />
        <ListRow icon="pencil" title={d.notes ? d.notes : tr('checkout.addNote', 'Add a note for the driver')} subtitle={d.notes ? tr('checkout.noteLabel', 'Note for the driver') : tr('checkout.notesPh', 'For example: ramp at the side entrance')} subtitleLines={1} onPress={() => edit('note')} />
      </Section>
      <Section header={tr('checkout.payWithHeader', 'Pay with')}>
        <ListRow leading={<PayLogo method={d.pay} size={layout.tileIcon} />} title={paymentLabel(tr, d.pay)} subtitle={paySub} onPress={() => edit('pay')} />
      </Section>
      <View style={{ marginHorizontal: layout.margin }}>
        <SummaryRow label={tr('cart.subtotal', 'Subtotal')} value={ltr(formatMoney(subtotal))} />
        <SummaryRow label={tr('cart.delivery', 'Delivery')} value={ltr(formatMoney(delivery))} />
        <Divider style={{ marginVertical: space.xs }} />
        <SummaryRow label={tr('cart.total', 'Total')} value={price} strong />
      </View>
    </Screen>
  );
}
