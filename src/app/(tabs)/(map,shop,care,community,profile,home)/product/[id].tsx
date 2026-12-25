import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { useProduct, useProducts } from '@/data/queries';
import { FlyToCart } from '@/features/shop/FlyToCart';
import { CartButton } from '@/features/shell/HeaderButtons';
import { useLocalized, useT } from '@/i18n';
import { announce } from '@/lib/a11y';
import { haptic } from '@/lib/haptics';
import { formatMoney } from '@/lib/money';
import { ltr } from '@/lib/rtl';
import { openWhatsApp } from '@/lib/whatsapp';
import { cartCount, useCart } from '@/stores/cart';
import { useActivity } from '@/stores/activity';
import { useSession } from '@/stores/session';
import { continuous, durations, layout, space, useTheme } from '@/theme';
import {
  Button, ErrorState, Icon, ImagePager, ListRow, Pop, Pressable, ProductCard, Screen, Section, SectionHeader, Skeleton, StarRating, Stepper, StickyCTA, STICKY_CTA_SPACE, StockLabel, Text, go, showBanner, specValue, useTabNav,
} from '@/ui';

const HERO_ASPECT = 361 / 310;

export default function ProductPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const tr = useT();
  const loc = useLocalized();
  const { push } = useTabNav();
  const { width: win } = useWindowDimensions();
  const q = useProduct(id);
  const p = q.data;
  const similar = useProducts(p ? { category: p.category, subcategory: p.subcategory } : {});
  const add = useCart((s) => s.add);
  const count = useCart((s) => cartCount(s.lines));
  const user = useSession((s) => s.user);
  const [qty, setQty] = useState(1);
  const [flights, setFlights] = useState(0);
  const waiting = useActivity((s) => s.backInStock.includes(id));
  const toggleWaiting = useActivity((s) => s.toggleBackInStock);
  const [phase, setPhase] = useState<'idle' | 'added' | 'settled'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (q.isError) return <Screen title="" variant="detail"><ErrorState onRetry={() => q.refetch()} /></Screen>;
  if (!p) {
    return (
      <Screen title="" bigTitle={false} lead={<Skeleton height={330} radius={28} style={{ marginHorizontal: layout.margin, width: 'auto' }} />}>
        <View style={{ padding: layout.margin, gap: 12 }}><Skeleton shape="text" width="80%" height={28} /><Skeleton shape="text" width="30%" height={22} /></View>
      </Screen>
    );
  }

  /** §2.9 moment 4: label cross-fades to "✓ Added to cart", then settles as "View cart · n items". */
  const onAdd = (n = qty) => {
    if (!user) { go.push(`/auth/gate?action=cart&resume=${encodeURIComponent(`/product/${p.id}`)}`); return; }
    haptic.light();
    add(p.id, n);
    setFlights((x) => x + 1);
    announce(tr('product.addedA11y', 'Added to cart'));
    setPhase('added');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPhase('settled'), durations.settle);
  };
  const out = p.stock.status === 'out';
  const name = loc(p.name);
  const info = (kind: string) => go.push(`/sheets/product-info?id=${p.id}&kind=${kind}`);
  const ask = () => openWhatsApp(`Question about: ${p.name.en}`);
  const onNotify = () => {
    haptic.success();
    toggleWaiting(p.id);
    if (waiting) announce(tr('product.notifyOff', 'We won’t message you about this one'));
    else showBanner({ icon: 'bell.fill', tone: 'mint', title: tr('product.notifyOn', 'We’ll let you know'), body: tr('product.notifyBody', 'You’ll get a message when {{name}} is back.', { name }) });
  };
  const swap = t.reduceMotion ? undefined : FadeInDown.duration(220);
  const specs = p.keySpecs.slice(0, 4);
  const others = (similar.data ?? []).filter((x) => x.id !== p.id).slice(0, 8);

  return (
    <Screen
      title={name}
      variant="detail"
      bigTitle={false}
      lead={(
        // The studio photo keeps its white ground, as a panel on Shop's peach field.
        <View style={{ marginHorizontal: layout.margin, borderRadius: 28, ...continuous, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
          <ImagePager images={p.images} aspect={HERO_ASPECT} width={Math.min(win, 600) - layout.margin * 2} overlayDots={14} onOpen={(i) => go.push(`/covers/photos?product=${p.id}&i=${i}`)} />
        </View>
      )}
      headerRight={() => <CartButton />}
      contentBottom={STICKY_CTA_SPACE}
      overlay={<FlyToCart image={p.images[0]} trigger={flights} />}
      footer={
        <StickyCTA>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Pressable onPress={ask} feedback="scale" accessibilityRole="button" accessibilityLabel={tr('product.ask', 'Ask us on WhatsApp')}
              style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: t.colors.fill, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="message.fill" size={21} color="textPrimary" />
            </Pressable>
            {out ? (
              <Pop trigger={waiting} scale={1.04} style={{ flex: 1 }}><Button label={waiting ? tr('product.notifyDone', 'We’ll message you') : tr('product.notify', 'Notify me when it’s back')} icon={waiting ? 'checkmark' : 'bell'} variant={waiting ? 'secondary' : 'primary'} onPress={onNotify} /></Pop>
            ) : phase === 'idle' ? (
              <>
                <View style={{ backgroundColor: t.colors.fill, borderRadius: 25 }}>
                  <Stepper value={qty} label={tr('cart.qty', 'Quantity')} onChange={setQty} max={Math.min(10, p.stock.quantity || 10)} />
                </View>
                <View style={{ flex: 1 }}><Button label={tr('product.addShort', 'Add · {{price}}', { price: ltr(formatMoney(p.priceCents * qty)) })} onPress={() => onAdd()} /></View>
              </>
            ) : (
              <Animated.View key={phase} entering={swap} style={{ flex: 1, flexDirection: 'row', gap: space.xs }}>
                {phase === 'added' ? (
                  <View style={{ flex: 1 }}><Button label={tr('product.added', '✓ Added to cart')} variant="secondary" onPress={() => push('/cart')} /></View>
                ) : (
                  <>
                    <Pressable onPress={() => onAdd(1)} feedback="scale" accessibilityRole="button" accessibilityLabel={tr('product.addAnother', 'Add another')}
                      style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: t.colors.fill, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="plus" size={20} weight="bold" color="textPrimary" />
                    </Pressable>
                    <View style={{ flex: 1 }}><Button label={(count === 1 ? tr('product.viewCartOne', 'View cart · 1 item') : tr('product.viewCart', 'View cart · {{n}} items', { n: count }))} onPress={() => push('/cart')} /></View>
                  </>
                )}
              </Animated.View>
            )}
          </View>
        </StickyCTA>
      }
    >
      <Animated.View entering={FadeIn.duration(200)} style={{ paddingHorizontal: layout.margin, gap: 2 }}>
        <Text variant="footnote" color="textSecondary">{p.brand}</Text>
        <Text variant="title2" weight="800" style={{ letterSpacing: -0.3 }}>{name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap', marginTop: 6 }}>
          <Text variant="title2" weight="800" tabular>{ltr(formatMoney(p.priceCents))}</Text>
          {p.compareAtCents ? <Text variant="subheadline" color="textSecondary" tabular style={{ textDecorationLine: 'line-through' }}>{ltr(formatMoney(p.compareAtCents))}</Text> : null}
          <View style={{ backgroundColor: out ? t.colors.fill : t.colors.bgSelected, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}><StockLabel stock={p.stock} always small /></View>
          <View style={{ flex: 1 }} />
          {p.rating.count ? (
            <Pressable onPress={() => info('reviews')} hitSlop={8} accessibilityRole="button" accessibilityLabel={tr('product.ratingA11y', 'Rated {{r}} from {{n}} reviews', { r: p.rating.average.toFixed(1), n: p.rating.count })} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <StarRating value={Math.round(p.rating.average)} size={13} label="" />
              <Text variant="footnote" weight="600" tabular>{p.rating.average.toFixed(1)}</Text>
              <Text variant="footnote" color="textSecondary" tabular>({p.rating.count})</Text>
            </Pressable>
          ) : null}
        </View>

        {specs.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -layout.margin, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: layout.margin, gap: space.xs }}>
            {specs.map((s) => (
              <View key={s.key} style={{ minWidth: 80, borderRadius: 18, ...continuous, backgroundColor: t.tints.peach.bg, paddingHorizontal: 14, paddingVertical: 12, gap: 1 }}>
                <Text variant="headline" weight="700" tabular numberOfLines={1}>{ltr(specValue(s, tr))}</Text>
                <Text variant="caption1" color="textSecondary" numberOfLines={1}>{loc(s.label)}</Text>
              </View>
            ))}
          </ScrollView>
        ) : null}
      </Animated.View>

      <Section style={{ marginTop: space.md }}>
        <ListRow icon="doc.text" title={tr('product.about', 'About')} subtitle={loc(p.description)} subtitleLines={1} onPress={() => info('about')} />
        <ListRow icon="shippingbox" title={tr('product.deliveryShort', 'Delivery')} subtitle={tr('product.deliverySub', 'Beirut 1–2 days · $5')} onPress={() => info('delivery')} />
        <ListRow icon="arrow.uturn.backward" title={tr('product.returnsShort', 'Returns')} subtitle={p.returnable ? tr('product.returns', '14 days if unused') : tr('product.noReturnsShort', 'Hygiene item, no returns once opened')} onPress={() => info('delivery')} />
        <ListRow icon="star.fill" title={tr('product.reviewsShort', 'Reviews')} subtitle={p.rating.count ? tr('product.reviews', '{{n}} reviews', { n: p.rating.count }) : tr('product.noReviewsShort', 'No reviews yet')} onPress={() => info('reviews')} />
      </Section>

      {others.length ? (
        <View>
          <SectionHeader title={out ? tr('product.similar', 'See similar products') : tr('product.similarShort', 'Similar')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.margin, gap: space.sm }}>
            {others.map((x, i) => <ProductCard key={x.id} product={x} layout="rail" index={i} onPress={() => push(`/product/${x.id}`)} />)}
          </ScrollView>
        </View>
      ) : null}
    </Screen>
  );
}
