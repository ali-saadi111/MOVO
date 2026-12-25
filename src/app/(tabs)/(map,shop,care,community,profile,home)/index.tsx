import { useMemo, useRef, useState } from 'react';
import { ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePlaces } from '@/data/queries';
import type { PlaceCategory } from '@/data';
import { MapAdapter } from '@/features/map/MapAdapter';
import { MapSheet, type Detent, type MapSheetHandle } from '@/features/map/MapSheet';
import { PlacePinCard } from '@/features/map/PlacePinCard';
import { placeCategoryLabel } from '@/features/labels';
import { useLocalized, useT } from '@/i18n';
import { HERE, distanceKm } from '@/lib/geo';
import { haptic } from '@/lib/haptics';
import { useActivity } from '@/stores/activity';
import { useDev } from '@/stores/dev';
import { mapFilterCount, useFilters } from '@/stores/filters';
import { layout, space, useTheme } from '@/theme';
import { bodyFont } from '@/theme/fonts';
import {
  ActingForBar, ChipRow, EmptyState, ErrorState, Icon, IconButton, OfflinePill, PlaceRow, Pressable, Skeleton, Text,
  go, useMobilityFor, TopShade, useTabBarInset, useTabNav,
} from '@/ui';
import { useCaregiver } from '@/stores/caregiver';

/** Where each area's name takes the map. */
const AREAS = [
  { key: 'area.hamra', en: 'Hamra', lat: 33.8968, lng: 35.4826 },
  { key: 'area.raouche', en: 'Raouché', lat: 33.8905, lng: 35.4725 },
  { key: 'area.downtown', en: 'Downtown Beirut', lat: 33.8965, lng: 35.505 },
  { key: 'area.saida', en: 'Saida', lat: 33.564, lng: 35.373 },
];
const CATS: PlaceCategory[] = ['cafe','restaurant', 'pharmacy', 'clinic', 'bank', 'shop', 'supermarket'];

export default function MapScreen() {
  const t = useTheme();
  const tr = useT();
  const loc = useLocalized();
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const { height } = useWindowDimensions();
  const { push } = useTabNav();
  const q = usePlaces();
  const filters = useFilters((s) => s.map);
  const setMap = useFilters((s) => s.setMap);
  const offline = useDev((s) => s.offline);
  const unread = 6 - useActivity((s) => s.readNotifications.length);
  const switchTo = useCaregiver((s) => s.switchTo);
  const mob = useMobilityFor();
  const sheet = useRef<MapSheetHandle>(null);
  const [detent, setDetent] = useState<Detent>('medium');
  const [selected, setSelected] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState<{ lat: number; lng: number; key: number } | null>(null);
  const [userShown, setUserShown] = useState(true);
  // The list is sorted from here: you, until you search for an area.
  const [origin, setOrigin] = useState<{ lat: number; lng: number }>(HERE);
  const recentIds = useFilters((s) => s.recentPlaces);
  const addRecent = useFilters((s) => s.addRecentPlace);

  const heights = useMemo(() => ({
    small: 90 + tabInset,
    // With a place selected the sheet hugs its card, so more map shows around the pin.
    medium: selected ? 236 + tabInset : Math.round(height * 0.47) + tabInset * 0.4,
    large: height - insets.top - 56,
  }), [height, insets.top, tabInset, selected]);
  const sheetH = heights[detent];

  const places = useMemo(() => {
    const all = q.data ?? [];
    return all
      .filter((p) => filters.category === 'all' || p.category === filters.category)
      .filter((p) => !filters.ratings.length || filters.ratings.includes(p.rating.level))
      .filter((p) => filters.mustHave.every((m) => p.amenities[m]))
      .map((p) => ({ p, d: distanceKm(origin, p), fits: mob ? p.rating.fits[mob] : false }))
      .sort((a, b) => (filters.fitsMe && a.fits !== b.fits ? (a.fits ? -1 : 1) : a.d - b.d))
      .map((x) => x.p);
  }, [q.data, filters, mob, origin]);
  const sel = places.find((p) => p.id === selected) ?? (q.data ?? []).find((p) => p.id === selected) ?? null;

  const select = (id: string | null) => {
    setSelected(id);
    if (id) {
      haptic.selection();
      const p = (q.data ?? []).find((x) => x.id === id);
      if (p) setFocus({ lat: p.lat, lng: p.lng, key: Date.now() });
      if (detent !== 'medium') sheet.current?.snapTo('medium');
    }
  };
  const startSearch = () => { setSearching(true); setSelected(null); sheet.current?.snapTo('large'); };
  const cancelSearch = () => { setSearching(false); setQuery(''); sheet.current?.snapTo('medium'); };

  const results = query.trim()
    ? (q.data ?? []).filter((p) => loc(p.name).toLowerCase().includes(query.toLowerCase()) || p.name.en.toLowerCase().includes(query.toLowerCase()))
    : [];
  const areas = AREAS.map((a) => ({ ...a, name: tr(a.key, a.en) })).filter((a) => !query || a.name.toLowerCase().includes(query.toLowerCase()));
  const recents = recentIds.map((id) => (q.data ?? []).find((p) => p.id === id)).filter((p) => !!p);
  const openResult = (id: string) => { addRecent(id); push(`/place/${id}`); };
  const goToArea = (a: { lat: number; lng: number }) => { haptic.selection(); setOrigin({ lat: a.lat, lng: a.lng }); setFocus((f) => ({ lat: a.lat, lng: a.lng, key: (f?.key ?? 0) + 1 })); cancelSearch(); };

  const fcount = mapFilterCount(filters);
  const header = (
    <View style={{ gap: space.xs, paddingBottom: sel ? 0 : space.sm }}>
      {sel && !searching ? null : <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: layout.margin, gap: space.sm }}>
        <Pressable feedback="none" onPress={searching ? undefined : startSearch} accessibilityRole="search" style={{ flex: 1, height: 50, borderRadius: 25, backgroundColor: t.colors.bgElevated, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, gap: space.xs }}>
          <Icon name="magnifyingglass" size={17} color="textSecondary" />
          {searching ? (
            <TextInput autoFocus value={query} onChangeText={setQuery} placeholder={tr('map.search', 'Search places and areas')} placeholderTextColor={t.colors.textSecondary} style={{ flex: 1, fontSize: 17, fontFamily: bodyFont(t.rtl), color: t.colors.textPrimary, textAlign: t.rtl ? 'right' : 'left', outlineStyle: 'none' } as never} returnKeyType="search" accessibilityLabel={tr('map.search', 'Search places and areas')} />
          ) : (
            <Text variant="body" color="textSecondary" style={{ flex: 1 }} numberOfLines={1}>{tr('map.search', 'Search places and areas')}</Text>
          )}
        </Pressable>
        {searching ? (
          <Animated.View entering={FadeIn.duration(180)}><Pressable onPress={cancelSearch} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="body" color="tint">{tr('common.cancel', 'Cancel')}</Text></Pressable></Animated.View>
        ) : null}
      </View>}
      {!searching && detent !== 'small' && !sel ? (
        <ChipRow field
          leading={
            // Filters is an icon; a small count shows when any are on.
            <Pressable feedback="scale" onPress={() => { haptic.selection(); go.push('/sheets/map-filters'); }} accessibilityRole="button" accessibilityState={{ selected: fcount > 0 }}
              accessibilityLabel={fcount ? tr('map.filtersN', 'Filters · {{n}}', { n: fcount }) : tr('map.filters', 'Filters')}
              style={{ minWidth: 40, height: 40, marginVertical: 4, paddingHorizontal: fcount ? 12 : 0, borderRadius: 20, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: fcount ? t.colors.buttonPrimaryBg : t.colors.bgElevated }}>
              <Icon name="line.3.horizontal.decrease" size={19} color={{ raw: fcount ? t.colors.buttonPrimaryFg : t.colors.textPrimary }} />
              {fcount ? <Text variant="subheadline" weight="700" tabular style={{ color: t.colors.buttonPrimaryFg }}>{fcount}</Text> : null}
            </Pressable>
          }
          // No "All" chip: every category shows until one is picked, and tapping the picked one clears it.
          options={CATS.map((c) => ({ value: c, label: placeCategoryLabel(tr, c) }))} value={filters.category} onChange={(v) => setMap({ category: v === filters.category ? 'all' : v })} />
      ) : null}
    </View>
  );

  let body: React.ReactNode;
  if (searching) {
    body = (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: tabInset + 24 }}>
        {query ? (
          <>
            <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin }}>{tr('map.places', 'Places')}</Text>
            {results.length ? results.slice(0, 8).map((p, i) => <PlaceRow key={p.id} place={p} index={i} onPress={() => openResult(p.id)} />) : <Text variant="body" color="textSecondary" style={{ margin: layout.margin }}>{tr('map.noResults', 'No places match “{{q}}”.', { q: query })}</Text>}
          </>
        ) : null}
        <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin, marginTop: space.md, marginBottom: space.xxs }}>{tr('map.areas', 'Areas')}</Text>
        {areas.map((a) => (
          <Pressable key={a.key} feedback="highlight" onPress={() => goToArea(a)} accessibilityRole="button" style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', minHeight: 48, paddingHorizontal: layout.margin }}>
            <Icon name="building.2" size={18} color="textSecondary" /><Text variant="body">{a.name}</Text>
          </Pressable>
        ))}
        {!query && recents.length ? (
          <>
            <Text variant="title3" weight="800" accessibilityRole="header" style={{ marginHorizontal: layout.margin, marginTop: space.md, marginBottom: space.xxs }}>{tr('map.recent', 'Recent')}</Text>
            {recents.map((r) => (
              <Pressable key={r.id} feedback="highlight" onPress={() => openResult(r.id)} accessibilityRole="button" style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', minHeight: 48, paddingHorizontal: layout.margin }}>
                <Icon name="clock" size={18} color="textSecondary" /><Text variant="body">{loc(r.name)}</Text>
              </Pressable>
            ))}
          </>
        ) : null}
      </ScrollView>
    );
  } else if (q.isLoading) {
    body = (
      <View style={{ paddingTop: space.sm }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: layout.margin, paddingVertical: space.sm }}>
            <Skeleton width={64} height={64} />
            <View style={{ flex: 1, gap: 8, paddingTop: 4 }}><Skeleton shape="text" width="70%" height={17} /><Skeleton shape="text" width="40%" height={13} /><Skeleton shape="text" width="50%" height={18} /></View>
          </View>
        ))}
      </View>
    );
  } else if (q.isError && !q.data) {
    body = <ErrorState offline={offline} onRetry={() => q.refetch()} />;
  } else if (!places.length) {
    body = <EmptyState symbol="map" message={tr('map.empty', 'No rated places here yet.')} actionLabel={tr('map.request', 'Request a place')} onAction={() => go.push('/sheets/request-place')} />;
  } else {
    body = (
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, display: sel ? 'none' : 'flex' }}>
          <ScrollView contentContainerStyle={{ paddingBottom: tabInset + 24 }}>
            {offline ? <OfflinePill /> : null}
            {places.slice(0, 30).map((p, i) => <PlaceRow key={p.id} place={p} index={i} onPress={() => push(`/place/${p.id}`)} />)}
          </ScrollView>
        </View>
        {sel ? <PlacePinCard place={sel} onOpen={() => push(`/place/${sel.id}`)} onClose={() => setSelected(null)} /> : null}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.mapLand }}>
      <MapAdapter places={places} selectedId={selected} onSelect={select} bottomPadding={Math.min(sheetH, heights.medium)} topPadding={insets.top + 56} focus={focus} showUser={userShown} />

      <TopShade height={insets.top + 24} />
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + space.xs, start: layout.margin, end: layout.margin }}>
        <ActingForBar onSwitchBack={() => switchTo(null)} />
        {/* Recentre on my location at the top left, notifications at the top right. */}
        <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'space-between', direction: 'ltr' }}>
          <IconButton floating icon={userShown ? 'location.fill' : 'location'} label={tr('map.myLocation', 'Use my location')} onPress={() => { haptic.light(); setUserShown(true); setOrigin(HERE); setFocus({ ...HERE, key: Date.now() }); }} />
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {/* Mobility lives on the map: a ride is about getting somewhere. */}
            <Pressable feedback="scale" onPress={() => push('/mobility')} accessibilityRole="button" accessibilityLabel={tr('map.ride', 'Book an accessible ride')} hitSlop={4}>
              <View style={{ height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 8, paddingStart: 16, paddingEnd: 20, backgroundColor: t.colors.buttonPrimaryBg, boxShadow: '0 4px 14px rgba(1,52,71,0.22)' }}>
                <Icon name="car.side.fill" size={20} color={{ raw: t.colors.buttonPrimaryFg }} />
                <Text variant="callout" weight="700" style={{ color: t.colors.buttonPrimaryFg }}>{tr('map.rideShort', 'Ride')}</Text>
              </View>
            </Pressable>
            <IconButton floating icon="bell" label={tr('nav.notifications', 'Notifications')} badge={unread > 0} onPress={() => push('/notifications')} />
          </View>
        </View>
      </View>

      <MapSheet ref={sheet} heights={heights} header={header} onDetent={(d) => setDetent(d)}>
        {detent === 'small' && !searching ? null : (
          <Animated.View key={sel ? 'card' : searching ? 'search' : 'list'} entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} style={{ flex: 1 }}>{body}</Animated.View>
        )}
      </MapSheet>
    </View>
  );
}
