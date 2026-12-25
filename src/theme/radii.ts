/** Corner radii. Always pair with borderCurve: 'continuous'. */
export const radii = {
  iconTile: 14,
  cell: 16,
  input: 16,
  thumb: 16,
  card: 24,
  tile: 22,
  hero: 32,
  /** The white sheet that rises over a page's colour field. */
  sheet: 30,
  capsule: 999,
} as const;

export const continuous = { borderCurve: 'continuous' as const };
