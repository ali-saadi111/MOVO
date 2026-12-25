/**
 * Movo semantic colour tokens. Components read tokens only; raw hex lives here.
 * Brand values come from the Movo brand sheet. Values marked "derived" are not in
 * the sheet and need owner sign-off (see README › Open questions).
 */
export const brand = {
  navy: '#013447',
  mint: '#22D39C',
  mintMist: '#E3F8F0',
  white: '#FFFFFF',
  amber: '#B45309',
  red: '#C53030',
} as const;

export type ColorTokens = {
  bgPrimary: string;
  bgGrouped: string;
  bgElevated: string;
  bgElevated2: string;
  bgBrand: string;
  bgSelected: string;
  fill: string;
  fillStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textOnBrand: string;
  tint: string;
  accent: string;
  accentText: string;
  buttonPrimaryBg: string;
  buttonPrimaryFg: string;
  buttonSecondaryBg: string;
  buttonSecondaryFg: string;
  separator: string;
  ratingAccessible: string;
  ratingAccessibleGlyph: string;
  ratingPartly: string;
  ratingNot: string;
  ratingGlyphOnColor: string;
  danger: string;
  shadow: string;
  scrim: string;
  productOverlay: string;
  mapLand: string;
  mapWater: string;
  mapRoad: string;
  mapRoadMajor: string;
  mapPark: string;
  mapBuilding: string;
  illoBg: string;
  illoInk: string;
  illoAccent: string;
  illoSoft: string;
  illoWarm: string;
  /** Colour blocks for hero cards and stat tiles (derived tints of the brand palette). */
  blockMint: string;
  blockMintInk: string;
  blockMist: string;
  blockMistInk: string;
  blockSand: string;
  blockSandInk: string;
  blockNavy: string;
  blockNavyInk: string;
  tabBar: string;
  tabBarIcon: string;
  tabBarActive: string;
  tabBarActiveIcon: string;
  canvas: string;
};

export const light: ColorTokens = {
  bgPrimary: '#FFFFFF',
  bgGrouped: '#F2F4F5',
  bgElevated: '#FFFFFF',
  bgElevated2: '#FFFFFF',
  bgBrand: brand.navy,
  bgSelected: brand.mintMist,
  fill: 'rgba(1,52,71,0.06)',
  fillStrong: 'rgba(1,52,71,0.10)',
  textPrimary: '#15191B', // near-black, like the Toters reference; navy stays on buttons
  textSecondary: '#5B6367',
  textTertiary: '#7C8488',
  textOnBrand: '#FFFFFF',
  tint: brand.navy,
  accent: brand.mint,
  accentText: '#0E7A58', // derived
  buttonPrimaryBg: brand.navy,
  buttonPrimaryFg: '#FFFFFF',
  buttonSecondaryBg: brand.mintMist,
  buttonSecondaryFg: brand.navy,
  separator: 'rgba(0,0,0,0.08)',
  ratingAccessible: brand.mint,
  ratingAccessibleGlyph: brand.navy,
  ratingPartly: brand.amber,
  ratingNot: brand.red,
  ratingGlyphOnColor: '#FFFFFF',
  danger: brand.red,
  shadow: 'rgba(1,52,71,0.08)',
  scrim: 'rgba(1,20,28,0.36)',
  productOverlay: 'rgba(1,52,71,0.04)',
  mapLand: '#F4F2EC',
  mapWater: '#BFE3EE',
  mapRoad: '#FFFFFF',
  mapRoadMajor: '#FFF4D6',
  mapPark: '#D7EFD9',
  mapBuilding: '#E9E6DE',
  illoBg: brand.mintMist,
  illoInk: brand.navy,
  illoAccent: brand.mint,
  illoSoft: '#C6EEDF',
  illoWarm: '#FFFFFF',
  blockMint: brand.mint,
  blockMintInk: brand.navy,
  blockMist: brand.mintMist,
  blockMistInk: brand.navy,
  blockSand: '#FCE9D2', // derived: brand amber tint
  blockSandInk: '#6B3305', // derived
  blockNavy: brand.navy,
  blockNavyInk: '#FFFFFF',
  tabBar: brand.navy,
  tabBarIcon: 'rgba(255,255,255,0.72)',
  tabBarActive: brand.mint,
  tabBarActiveIcon: brand.navy,
  canvas: '#FFFFFF', // white, like the reference; tiles carry hairline borders
};

/** Dark mode sits on the launch screen's navy (#043345) instead of black; surfaces step up from it. */
export const dark: ColorTokens = {
  bgPrimary: '#043345',
  bgGrouped: '#043345',
  bgElevated: '#0B4257',
  bgElevated2: '#15526A',
  bgBrand: '#022733',
  bgSelected: 'rgba(34,211,156,0.16)',
  fill: 'rgba(255,255,255,0.10)',
  fillStrong: 'rgba(255,255,255,0.16)',
  textPrimary: '#FFFFFF',
  textSecondary: '#A6B8BF',
  textTertiary: '#8399A2',
  textOnBrand: '#FFFFFF',
  tint: brand.mint,
  accent: brand.mint,
  accentText: brand.mint,
  buttonPrimaryBg: brand.mint,
  buttonPrimaryFg: brand.navy,
  buttonSecondaryBg: 'rgba(34,211,156,0.16)',
  buttonSecondaryFg: brand.mint,
  separator: 'rgba(255,255,255,0.15)',
  ratingAccessible: brand.mint,
  ratingAccessibleGlyph: brand.navy,
  ratingPartly: '#E8A33D', // derived
  ratingNot: '#F87171', // derived
  ratingGlyphOnColor: '#0B1215',
  danger: '#F87171',
  shadow: 'transparent',
  scrim: 'rgba(0,0,0,0.5)',
  productOverlay: 'rgba(255,255,255,0.0)',
  mapLand: '#1D2326',
  mapWater: '#0E2C38',
  mapRoad: '#2D3539',
  mapRoadMajor: '#3B4549',
  mapPark: '#1C2E25',
  mapBuilding: '#252C30',
  illoBg: '#0F2A33',
  illoInk: '#E3F8F0',
  illoAccent: brand.mint,
  illoSoft: '#1D4A44',
  illoWarm: '#173640',
  blockMint: brand.mint,
  blockMintInk: brand.navy,
  blockMist: '#0F2E2A',
  blockMistInk: '#E3F8F0',
  blockSand: '#3A2816',
  blockSandInk: '#F9D9B0',
  blockNavy: '#0E4A61',
  blockNavyInk: '#FFFFFF',
  tabBar: '#0B4257',
  tabBarIcon: 'rgba(255,255,255,0.7)',
  tabBarActive: brand.mint,
  tabBarActiveIcon: brand.navy,
  canvas: '#043345',
};

/**
 * Pins are the mood artwork in assets/moods, the same in both modes: happy green (accessible),
 * neutral yellow (partly) and sad red (not). These are that artwork's base colours.
 */
export const pinColors = {
  accessible: '#15C99C',
  partly: '#F7C531',
  not: '#EF5350',
  ring: '#FFFFFF',
  cluster: brand.navy,
} as const;

export function withHighContrast(c: ColorTokens, scheme: 'light' | 'dark'): ColorTokens {
  return {
    ...c,
    textSecondary: c.textPrimary,
    textTertiary: c.textPrimary,
    separator: scheme === 'light' ? 'rgba(1,52,71,0.35)' : 'rgba(255,255,255,0.35)',
  };
}


/**
 * Content palette (the colour pass). Soft tints for tiles and pictures, each with an ink of
 * the same hue for the drawing on it. Brand navy/mint stay for buttons and the tab bar; the
 * map never uses these, so the accessibility rating colours stay unambiguous. In dark mode
 * the warm tints sit on deep navy instead of brown.
 */
export type TintName = 'sky' | 'peach' | 'lilac' | 'butter' | 'rose' | 'mint';
export type Tint = { bg: string; ink: string; /** light pastel used behind photos and avatars, both modes */ soft: string };
export type Tints = Record<TintName, Tint>;

export const lightTints: Tints = {
  sky: { bg: '#DDEBFF', ink: '#1E4FB8', soft: '#DDEBFF' },
  peach: { bg: '#FFE6D5', ink: '#A3401B', soft: '#FFE6D5' },
  lilac: { bg: '#ECE5FF', ink: '#5534C0', soft: '#ECE5FF' },
  butter: { bg: '#FFF0BF', ink: '#7A5200', soft: '#FFF0BF' },
  rose: { bg: '#FFE1EB', ink: '#A3204E', soft: '#FFE1EB' },
  mint: { bg: '#DDF7EC', ink: '#0E7A58', soft: '#DDF7EC' },
};

export const darkTints: Tints = {
  sky: { bg: '#10446F', ink: '#A9CCFF', soft: '#BFD5F7' },
  peach: { bg: '#164A60', ink: '#FFB48A', soft: '#F6CDB2' },
  lilac: { bg: '#37357A', ink: '#CDBEFF', soft: '#D3C7F7' },
  butter: { bg: '#174C5C', ink: '#FFD666', soft: '#F3DC92' },
  rose: { bg: '#4A2C62', ink: '#FF9DBE', soft: '#F4C3D3' },
  mint: { bg: '#0B5A53', ink: '#5BE3B5', soft: '#B9EBD6' },
};

/**
 * Wayfinding fields. Every page opens on a full-width field in its section's colour, the way
 * lines are coloured on a transit map: Map sky, Shop peach, Care lilac, Community butter,
 * Profile mint. In light mode the field is the colour and the lettering stays near-black; in
 * dark mode the field is a lifted navy and the lettering carries the colour.
 */
export type Field = { bg: string; ink: string };
export type Fields = Record<TintName, Field>;
export const lightFields: Fields = {
  sky: { bg: '#C3DBFF', ink: '#15191B' },
  peach: { bg: '#FFCFB3', ink: '#15191B' },
  lilac: { bg: '#D8CBFF', ink: '#15191B' },
  butter: { bg: '#FFE07F', ink: '#15191B' },
  rose: { bg: '#FFC9DB', ink: '#15191B' },
  mint: { bg: '#9FEACD', ink: '#15191B' },
};
export const darkFields: Fields = {
  sky: { bg: '#10446F', ink: '#B4D3FF' },
  peach: { bg: '#164A60', ink: '#FFB994' },
  lilac: { bg: '#37357A', ink: '#D2C5FF' },
  butter: { bg: '#174C5C', ink: '#FFDB75' },
  rose: { bg: '#4A2C62', ink: '#FFB3CC' },
  mint: { bg: '#0B5A53', ink: '#74EBC2' },
};

/** The one mint part every Movo drawing carries, and the highlight on it. */
export const drawingAccent = brand.mint;
