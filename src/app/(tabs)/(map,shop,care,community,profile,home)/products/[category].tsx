import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View, type NativeScrollEvent } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ProductCategory } from '@/data';
import { useProducts } from '@/data/queries';
import { CartButton } from '@/features/shell/HeaderButtons';
import { useFilteredProducts } from '@/features/shell/useFilteredProducts';
import { productCategoryLabel, subcategoryLabel } from '@/features/labels';
import { useT } from '@/i18n';
import { shopFilterCount, useFilters } from '@/stores/filters';
import { layout, space, useTheme } from '@/theme';
import { bodyFont } from '@/theme/fonts';
import { Chip, EmptyState, ErrorState, GlassSurface, Icon, Pop, Pressable, ProductCard, RollingText, Screen, Skeleton, go, useFillStyle, useTabNav, Text } from '@/ui';

export default function ProductList() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const isSearch = category === 'search';
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const tr = useT();
  const { push } = useTabNav();
  const [search, setSearch] = useState('');
  const q = useProducts(isSearch ? { search: search || undefined } : { category: category as ProductCategory });
  const [sub, setSub] = useState<string | null>(null);
  const items = useFilteredProducts(isSearch && !search ? [] : q.data, sub);
  const f = useFilters((s) => s.shop);
  const clear = useFilters((s) => s.clearShop);
  const subs = [...new Set((q.data ?? []).map((p) => p.subcategory))];
  const count = shopFilterCount(f);
  const sortLabel = { recommended: tr('sort.recommended', 'Recommended'), priceAsc: tr('sort.priceAsc', 'Price low–high'), priceDesc: tr('sort.priceDesc', 'Price high–low'), newest: tr('sort.newest', 'Newest') }[f.sort];
  const title = isSearch ? tr('shop.searchTitle', 'Search') : productCategoryLabel(tr, category as ProductCategory);
  const [rowY, setRowY] = useState(0);
  const [pinned, setPinned] = useState(false);
  const bar = insets.top + 52;
  const onScroll = (e: NativeScrollEvent) => { const p = e.contentOffset.y > 110 + rowY; if (p !== pinned) setPinned(p); };
  const filterFill = useFillStyle(count > 0, t.colors.fill, t.colors.buttonPrimaryBg);
  const controls = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: layout.margin, gap: space.xs, alignItems: 'center' }}>
      <Pressable onPress={() => go.push(`/sheets/shop-filters?category=${category}`)} feedback="scale" accessibilityRole="button" accessibilityLabel={count ? tr('shop.filtersN', 'Filters · {{n}}', { n: count }) : tr('map.filters', 'Filters')}
        style={[{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, filterFill]}>
        <Icon name="line.3.horizontal.decrease" size={17} color={count ? { raw: t.colors.buttonPrimaryFg } : 'textPrimary'} />
        {count ? (
          <Animated.View entering={ZoomIn.springify().damping(14).stiffness(220)} style={{ position: 'absolute', top: -3, end: -3 }}>
            <Pop trigger={count} style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: t.colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text variant="caption2" weight="700" style={{ color: '#013447' }}>{count}</Text></Pop>
          </Animated.View>
        ) : null}
      </Pressable>
      <Chip label={sortLabel} icon={<Icon name="arrow.up.arrow.down" size={14} />} onPress={() => go.push(`/sheets/shop-filters?category=${category}&focus=sort`)} />
      {!isSearch && subs.length > 1 ? (
        <>
          <View style={{ width: StyleSheet.hairlineWidth * 2, height: 22, backgroundColor: t.colors.separator, marginHorizontal: 2 }} />
          {[{ value: '__all', label: tr('map.cat.all', 'All') }, ...subs.map((x) => ({ value: x, label: subcategoryLabel(tr, x) }))].map((o) => (
            <Chip key={o.value} label={o.label} selected={(sub ?? '__all') === o.value} onPress={() => setSub(o.value === '__all' ? null : o.value)} />
          ))}
        </>
      ) : null}
    </ScrollView>
  );
  const rows: (typeof items)[] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));

  return (
    <Screen title={title} variant="root" headerRight={() => <CartButton />} refreshing={q.isRefetching} onRefresh={() => q.refetch()} onScrollEvent={onScroll}
      lead={isSearch ? (
        <View style={{ marginHorizontal: layout.margin, height: 50, borderRadius: 25, backgroundColor: t.colors.bgElevated, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, gap: space.xs }}>
          <Icon name="magnifyingglass" size={17} color="textSecondary" />
          <TextInput autoFocus value={search} onChangeText={setSearch} placeholder={tr('shop.search', 'Search wheelchairs, walkers…')} placeholderTextColor={t.colors.textSecondary} style={{ flex: 1, fontSize: 17, fontFamily: bodyFont(t.rtl), color: t.colors.textPrimary, textAlign: t.rtl ? 'right' : 'left', outlineStyle: 'none' } as never} />
          {search ? (
            <Animated.View entering={ZoomIn.duration(160)} exiting={ZoomOut.duration(120)}>
              <Pressable feedback="scale" hitSlop={12} onPress={() => setSearch('')} accessibilityRole="button" accessibilityLabel={tr('common.clearText', 'Clear text')}><Icon name="xmark.circle.fill" size={20} color="textSecondary" /></Pressable>
            </Animated.View>
          ) : null}
        </View>
      ) : (
        <RollingText value={items.length} text={tr('shop.count', '{{n}} products', { n: items.length })} variant="subheadline" weight="600" boxStyle={{ marginHorizontal: layout.margin, marginTop: -space.xs }} />
      )}
      overlay={pinned ? (
        <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)} style={{ position: 'absolute', top: bar, start: 0, end: 0 }}>
          <GlassSurface style={{ paddingVertical: 4 }}>{controls}</GlassSurface>
        </Animated.View>
      ) : null}>
      <View onLayout={(e) => setRowY(e.nativeEvent.layout.y)} style={{ marginBottom: space.sm }}>{controls}</View>
      {q.isLoading ? (
        <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: layout.margin }}>
          {[0, 1].map((i) => <View key={i} style={{ flex: 1, gap: 8 }}><Skeleton height={170} radius={16} /><Skeleton shape="text" width="80%" /><Skeleton shape="text" width="40%" /></View>)}
        </View>
      ) : q.isError && !q.data ? (
        <ErrorState onRetry={() => q.refetch()} />
      ) : !items.length ? (
        isSearch && !search ? <EmptyState symbol="magnifyingglass" message={tr('shop.searchHint', 'Search by name, like “rollator” or “cushion”.')} /> :
        <EmptyState symbol="line.3.horizontal.decrease" message={tr('shop.noMatch', 'No products match these filters.')} actionLabel={tr('shop.clear', 'Clear filters')} onAction={() => { clear(); setSub(null); }} />
      ) : (
        <View style={{ paddingHorizontal: layout.margin, gap: space.lg }}>
          {rows.map((r, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: layout.gridGutter }}>
              {r.map((p, j) => <ProductCard key={p.id} product={p} index={i * 2 + j} onPress={() => push(`/product/${p.id}`)} />)}
              {r.length === 1 ? <View style={{ flex: 1 }} /> : null}
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
