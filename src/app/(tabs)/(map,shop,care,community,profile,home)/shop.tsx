import { productCategoryTint } from '@/art/colorPass';
import type { TintName } from '@/theme/colors';
import { tabRoot } from '@/ui/TabRoot';
import { Image } from 'expo-image';
import { useMemo, useRef, useState } from 'react';
import { ScrollView, View, type NativeScrollEvent } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Product, ProductCategory } from '@/data';
import { useProducts } from '@/data/queries';
import { photoByKey, photoFor } from '@/art/photos';
import { CanvasActions } from '@/features/shell/HeaderButtons';
import { mobilityLabel, productCategoryLabel } from '@/features/labels';
import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { cartCount, useCart } from '@/stores/cart';
import { useCaregiver } from '@/stores/caregiver';
import { useDev } from '@/stores/dev';
import { useFilters } from '@/stores/filters';
import { layout, space, useTheme } from '@/theme';
import {
  ActingForBar, EmptyState, ErrorState, GlassSurface, Icon, OfflinePill, Pop, ProductCard, PromoCarousel, Pressable, RoundButton, Screen, SectionHeader, Segmented, Skeleton, Text, go, useFillStyle, useMobilityFor, useTabNav,
} from '@/ui';

/** Category pills: each filters the grid on this screen. */
const CATS: [ProductCategory, string][] = [
  ['mobility', 'cat:p64-3'], ['braces', 'cat:p04-2'], ['cushions', 'cat:p69-2'], ['home-care', 'cat:p63-1'], ['therapy', 'cat:p60-1'],
  ['health', 'cat:p45-1'], ['breathing', 'cat:p71-4'], ['daily', 'cat:p40-1'], ['first-aid', 'cat:p53-1'],
];

const PAGE = 12;
type Sort = 0 | 1 | 2; // popular, new, deals

const popular = (a: Product, b: Product) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.rating.count - a.rating.count;
const inStockFirst = (a: Product, b: Product) => Number(a.stock.status === 'out') - Number(b.stock.status === 'out');

function ShopHome() {
  const t = useTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const { push } = useTabNav();
  const q = useProducts();
  const mob = useMobilityFor();
  const offline = useDev((s) => s.offline);
  const switchTo = useCaregiver((s) => s.switchTo);
  const count = useCart((s) => cartCount(s.lines));
  const [cat, setCat] = useState<ProductCategory | null>(null);
  const [sort, setSort] = useState<Sort>(0);
  const [pages, setPages] = useState(1);
  const [pinned, setPinned] = useState(false);
  const loading = useRef(false);

  const all = useMemo(() => q.data ?? [], [q.data]);
  const fresh = useMemo(() => [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [all]);
  // Deals only show once some product has a compare-at price.
  const hasDeals = all.some((p) => p.compareAtCents);
  const picksHidden = useFilters((s) => s.picksHidden);
  const skip = useFilters((s) => s.picksSkip);
  const fits = mob && !picksHidden ? all.filter((p) => p.fitsMobility.includes(mob) && p.category === 'mobility' && p.stock.status !== 'out') : [];
  // “Fewer like this” moves on to the next ones that fit.
  const from = fits.length ? skip % fits.length : 0;
  const forYou = [...fits.slice(from), ...fits.slice(0, from)].slice(0, 8);
  const list = useMemo(() => {
    const base = cat ? all.filter((p) => p.category === cat) : all;
    const sorted = sort === 0 ? [...base].sort(popular) : sort === 1 ? [...base].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : base.filter((p) => p.compareAtCents);
    return sorted.sort(inStockFirst);
  }, [all, cat, sort]);
  const shown = list.slice(0, pages * PAGE);
  const rows: Product[][] = [];
  for (let i = 0; i < shown.length; i += 2) rows.push(shown.slice(i, i + 2));

  const pickCat = (c: ProductCategory | null) => { haptic.selection(); setCat(c); setPages(1); };
  const pickSort = (i: number) => { setSort(i as Sort); setPages(1); };
  const onScroll = (e: NativeScrollEvent) => {
    const y = e.contentOffset.y;
    if ((y > 104) !== pinned) setPinned(y > 104);
    const nearEnd = y + e.layoutMeasurement.height > e.contentSize.height - 700;
    if (nearEnd && !loading.current && shown.length < list.length) {
      loading.current = true;
      setPages((n) => n + 1);
      setTimeout(() => { loading.current = false; }, 250);
    }
  };
  const ask = () => import('@/lib/whatsapp').then((m) => m.openWhatsApp('Hi Movo, I need help choosing equipment.'));

  const search = (bg: string) => (
    <Pressable feedback="none" onPress={() => push('/products/search')} accessibilityRole="search" accessibilityLabel={tr('shop.search', 'Search wheelchairs, walkers…')}
      style={{ flex: 1, height: 50, borderRadius: 25, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, gap: space.xs }}>
      <Icon name="magnifyingglass" size={17} color="textSecondary" />
      <Text variant="body" color="textSecondary" numberOfLines={1}>{tr('shop.search', 'Search wheelchairs, walkers…')}</Text>
    </Pressable>
  );

  return (
    <Screen title={tr('tab.shop', 'Shop')} variant="canvas" refreshing={q.isRefetching} onRefresh={() => q.refetch()} onScrollEvent={onScroll}
      actions={<CanvasActions cart />}
      lead={
        <>
          <View style={{ flexDirection: 'row', paddingHorizontal: layout.margin }}>{search(t.colors.bgElevated)}</View>
          {mob && !picksHidden && (q.isLoading || forYou.length) ? (
            <View style={{ marginTop: space.xs }}>
              <SectionHeader title={tr('shop.forYouShort', 'Picked for you')} actionLabel={tr('why.short', 'Why these?')} onAction={() => go.push('/sheets/why-this')} style={{ marginBottom: space.xs }} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.margin, gap: space.sm }} accessibilityLabel={tr('shop.forYouTitle', 'Picked for {{m}} users', { m: mobilityLabel(tr, mob).toLowerCase() })}>
                {q.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} width={148} height={212} radius={24} />) : forYou.map((p, i) => <ProductCard key={p.id} product={p} layout="rail" index={i} onPress={() => push(`/product/${p.id}`)} />)}
              </ScrollView>
            </View>
          ) : null}
        </>
      }
      overlay={pinned ? (
        <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={{ position: 'absolute', top: 0, start: 0, end: 0 }}>
          <GlassSurface style={{ paddingTop: insets.top + 6, paddingBottom: 8, paddingHorizontal: layout.margin, flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            {search(t.colors.fill)}
            <RoundButton icon="cart" label={count === 1 ? tr('nav.cartOne', 'Cart, 1 item') : tr('nav.cart', 'Cart, {{n}} items', { n: count })} count={count || undefined} onPress={() => push('/cart')} />
          </GlassSurface>
        </Animated.View>
      ) : null}>
      <ActingForBar onSwitchBack={() => switchTo(null)} />
      {offline ? <OfflinePill /> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.margin, gap: space.xs, paddingBottom: space.md }} accessibilityRole="tablist">
        <CatPill label={tr('map.cat.all', 'All')} selected={!cat} onPress={() => pickCat(null)} />
        {CATS.map(([c, img]) => <CatPill key={c} label={productCategoryLabel(tr, c)} image={photoByKey(img)} tint={productCategoryTint[c]} selected={cat === c} onPress={() => pickCat(c)} />)}
      </ScrollView>

      {q.isError && !q.data ? <ErrorState offline={offline} onRetry={() => q.refetch()} /> : null}

      <PromoCarousel compact slides={[
        { key: 'ask', tone: 'navy' as const, top: tr('shop.promo.askTop', 'NOT SURE'), bottom: tr('shop.promo.askBottom', 'WHAT FITS?'), caption: tr('shop.promo.askCaption', 'ASK US ON WHATSAPP'), image: photoByKey('cat:p65-4'), label: tr('shop.ask', 'Not sure what fits? Ask us on WhatsApp'), onPress: ask },
        ...(fresh[0] ? [{ key: 'new', tone: 'peach' as const, top: tr('shop.promo.newTop', 'JUST'), bottom: tr('shop.promo.newBottom', 'ARRIVED'), caption: tr('shop.promo.newCaption', 'NEW IN THE MOVO SHOP'), image: fresh[0].images[0] ? photoFor(fresh[0].images[0]) : undefined, label: tr('shop.new', 'New arrivals'), onPress: () => pickSort(1) }] : []),
      ]} />
      {/* No "Shop all" title: the Popular / New / Deals switch leads straight into the grid. */}
      {cat ? <SectionHeader title={productCategoryLabel(tr, cat)} actionLabel={tr('shop.filtersSort', 'Filter and sort')} onAction={() => push(`/products/${cat}`)} /> : null}
      <Segmented values={[tr('shop.popular', 'Popular'), tr('shop.newShort', 'New'), ...(hasDeals ? [tr('shop.deals', 'Deals')] : [])]} index={sort} onChange={pickSort} style={{ marginHorizontal: layout.margin, marginBottom: space.md }} />

      {q.isLoading ? (
        <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: layout.margin }}>
          {[0, 1].map((i) => <View key={i} style={{ flex: 1, gap: 8 }}><Skeleton height={170} radius={16} /><Skeleton shape="text" width="80%" /><Skeleton shape="text" width="40%" /></View>)}
        </View>
      ) : !list.length && !q.isError ? (
        <EmptyState symbol="bag" message={all.length ? tr('shop.noDeals', 'No deals here right now.') : tr('shop.empty', 'Nothing in the shop right now.')} actionLabel={all.length ? tr('shop.showPopular', 'Show popular') : tr('state.retry', 'Try again')} onAction={() => (all.length ? pickSort(0) : q.refetch())} />
      ) : (
        <View style={{ paddingHorizontal: layout.margin, gap: space.lg }}>
          {rows.map((r, i) => (
            <View key={r[0].id} style={{ flexDirection: 'row', gap: layout.gridGutter }}>
              {r.map((p, j) => <ProductCard key={p.id} product={p} index={(i * 2 + j) % PAGE} onPress={() => push(`/product/${p.id}`)} />)}
              {r.length === 1 ? <View style={{ flex: 1 }} /> : null}
            </View>
          ))}
          {shown.length < list.length ? (
            <Pressable onPress={() => setPages((n) => n + 1)} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: space.md }}>
              <Text variant="footnote" color="textSecondary">{tr('shop.loadingMore', 'Loading more…')}</Text>
            </Pressable>
          ) : (
            <Text variant="footnote" color="textTertiary" align="center" style={{ paddingVertical: space.md }}>{tr('shop.countAll', '{{n}} products', { n: list.length })}</Text>
          )}
        </View>
      )}
    </Screen>
  );
}

function CatPill({ label, image, tint, selected, onPress }: { label: string; image?: number | { uri: string }; tint?: TintName; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  const fill = useFillStyle(selected, t.colors.fill, t.colors.buttonPrimaryBg);
  return (
    <Pressable onPress={onPress} feedback="scale" accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={label}
      style={[{ height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 8, paddingStart: image ? 5 : 17, paddingEnd: 17 }, fill]}>
      {image ? (
        <Pop trigger={selected} scale={1.14}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: tint ? t.tints[tint].soft : '#FFFFFF', overflow: 'hidden', padding: 3 }}><Image source={image} style={{ flex: 1, mixBlendMode: 'multiply' } as never} contentFit="contain" /></View>
        </Pop>
      ) : null}
      <Text variant="subheadline" weight="600" style={{ color: selected ? t.colors.buttonPrimaryFg : t.colors.textPrimary }}>{label}</Text>
    </Pressable>
  );
}

export default tabRoot('(shop)', '/(tabs)/(shop)/shop', ShopHome);
