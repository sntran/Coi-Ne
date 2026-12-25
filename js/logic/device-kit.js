// Small functions for the devices of the books (js/logic/devices.js and js/logic/devices-older.js). They do not use the DOM.

export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const round = (v) => Math.round(v * 1000) / 1000;
/** How many of a size are in use. */
export const used = (list, n) => list.filter((q) => q === n).length;
/** The things of the tray that are sizes of one thing. pic(n): the picture of a size. */
export const sizeTray = (sizes, put, pic) => sizes.map(({ n, max = Infinity }) => ({ id: String(n), pic: pic(n), n, left: max - used(put, n), dots: Number.isFinite(max) }));

/** A list of sizes with the sum `need`, or null. Large pieces come first. */
export function pieces(sizes, need) {
  if (need === 0) return [];
  for (const { n, max = Infinity } of [...sizes].sort((a, b) => b.n - a.n)) {
    if (n > need || max < 1) continue;
    const rest = pieces(sizes.map((s) => (s.n === n ? { ...s, max: max - 1 } : s)), need - n);
    if (rest) return [n, ...rest];
  }
  return null;
}
