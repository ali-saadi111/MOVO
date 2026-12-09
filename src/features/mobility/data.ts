import { sync } from '@/data';
import { HERE, distanceKm } from '@/lib/geo';

/**
 * Movo Mobility: wheelchair-accessible vans, booked like a ride app or rented by the hour.
 * Front-end draft: fares, vans, drivers and trips are mock data.
 */

export type L = { en: string; ar: string | null };
export type Spot = { id: string; name: L; sub: L; lat: number; lng: number; kind: 'home' | 'clinic' | 'place' | 'hospital' };
export type VanKind = 'van' | 'xl';
export type ChairKind = 'manual' | 'power' | 'scooter' | 'transfer';
export type RideMode = 'ride' | 'rent';

export const VAN_PHOTOS = {
  front: require('../../../assets/mobility/van-front.jpg'),
  ramp: require('../../../assets/mobility/van-ramp.jpg'),
  inside: require('../../../assets/mobility/van-inside.jpg'),
} as const;

/** Where you are now: the same spot the map's blue dot uses. */
export const PICKUP: Spot = { id: 'here', name: { en: 'Current location', ar: 'موقعك الحالي' }, sub: { en: 'Makdessi Street, Hamra', ar: 'شارع المقدسي، الحمرا' }, lat: HERE.lat, lng: HERE.lng, kind: 'home' };

const fromPlace = (id: string, kind: Spot['kind']): Spot | null => {
  const p = sync.place(id);
  return p ? { id: p.id, name: p.name, sub: p.street, lat: p.lat, lng: p.lng, kind } : null;
};

/** Suggested drop-offs: your usual places first, then rated places nearby. */
export function suggestions(): Spot[] {
  const list: (Spot | null)[] = [
    { id: 'aubmc', name: { en: 'AUBMC', ar: 'مستشفى الجامعة الأميركية' }, sub: { en: 'Main entrance, Cairo Street', ar: 'المدخل الرئيسي، شارع القاهرة' }, lat: 33.8976, lng: 35.4862, kind: 'hospital' },
    fromPlace('plc_clinic_cedars', 'clinic'),
    fromPlace('plc_zaitunay', 'place'),
    fromPlace('plc_spinneys_hamra', 'place'),
    fromPlace('plc_cafe_rami', 'place'),
  ];
  return list.filter((s): s is Spot => !!s);
}

export function spotById(id?: string | null): Spot | null {
  if (!id) return null;
  return suggestions().find((s) => s.id === id) ?? fromPlace(id, 'place');
}

export const VANS: Record<VanKind, { name: L; seats: L; minutesAway: number; multiplier: number; photo: number }> = {
  van: { name: { en: 'Movo Van', ar: 'فان موفو' }, seats: { en: '1 wheelchair + 3 seats', ar: 'كرسي متحرك + 3 مقاعد' }, minutesAway: 4, multiplier: 1, photo: VAN_PHOTOS.front },
  xl: { name: { en: 'Movo Van XL', ar: 'فان موفو XL' }, seats: { en: '2 wheelchairs + 4 seats', ar: 'كرسيان متحركان + 4 مقاعد' }, minutesAway: 9, multiplier: 1.45, photo: VAN_PHOTOS.ramp },
};

export const RENT_OPTIONS = [2, 4, 8, 24] as const;

/** Rough road distance: straight line plus city detours. */
export const routeKm = (to: { lat: number; lng: number }) => Math.max(0.8, distanceKm(PICKUP, to) * 1.35);
export const routeMinutes = (km: number) => Math.max(5, Math.round(km * 3.2 + 3));

/** Ride: $4 base + $1.60 a km, rounded to 50 cents. Rental: $15 an hour or $95 a day, driver included. */
export function fareCents(mode: RideMode, van: VanKind, opts: { km?: number; hours?: number }) {
  const m = VANS[van].multiplier;
  if (mode === 'rent') {
    const h = opts.hours ?? 2;
    return Math.round(((h >= 24 ? 9500 : h * 1500) * m) / 100) * 100;
  }
  const raw = (400 + (opts.km ?? 2) * 160) * m;
  return Math.round(raw / 50) * 50;
}

export const DRIVER = {
  name: { en: 'Rami Khoury', ar: 'رامي خوري' },
  photo: 'sp_ride',
  rating: 4.9,
  trips: 1240,
  years: 6,
  plate: 'B 482117',
  phone: '+96170000002',
};

/** Trip stages for the live screen. */
export type Stage = 'assigned' | 'coming' | 'arrived' | 'onTrip' | 'done';
export const STAGES: Stage[] = ['assigned', 'coming', 'arrived', 'onTrip', 'done'];
