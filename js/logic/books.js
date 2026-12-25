// The books of the library (Thư viện). A book is a list of pages. The reader (js/core/book.js) opens each page as a small world that
// stands up from the paper.
//
// A page:
//   lines   how many sentences Sỏi reads. The texts are book.<book>.<page>.1, .2, and so on. The number of the page starts at 1.
//   back    the pictures at the back, that stand on the far edge of the paper: [picture, x, more]
//   ground  the ground on the paper: 'grass', 'yard', 'sand', 'water' (between two banks), 'sea', 'coast' (sea and land), or 'moon'
//   things  the people and the things: [picture, x, z, more]. x goes to the right (-5 to 5), and z comes to the child (-2.4 to 2.4).
//           more: { y, s, flip, turn, name, id }. name: the word that Sỏi says at a tap: book.who.<name>. The default is the picture.
//           name: '' is for a thing that does not answer to a tap.
//   on      who speaks in each sentence, by picture. This one moves a little.
//   device  a problem that the child solves with the hands (js/logic/devices.js). The next page opens when it is solved.
//           [device, skin, opts]
//   end     the people and the things after the problem is solved, in the same form as things. The same id moves to its new place.
//
// To add a book: put it in BOOKS, add its id to the games (see "How to add a book" in README.md), and write its texts.

export const BOOKS = Object.freeze({
  // Cây tre trăm đốt: numbers are lengths, equal sides, and tens.
  tretram: [
    { lines: 2, ground: 'grass', back: [['hills', -1.6], ['house-rich', 2.9, { z: -1.2 }]], things: [['rice', -2.7, 0.2, { name: '' }], ['khoai', -1.9, 1.1], ['phuong', 1.7, 1.2, { flip: true }], ['ut', 3.5, 0.9, { flip: true }]], on: ['khoai', 'phuong'] },
    { lines: 2, ground: 'grass', back: [['hills', -1.6], ['house-rich', 2.9, { z: -1.2 }]], things: [['khoai', -1.7, 1.1], ['phuong-talk', 1.4, 1.2, { flip: true, name: 'phuong' }], ['ut', 3.5, 0.9, { flip: true }]], on: ['phuong-talk', 'khoai'] },
    { lines: 3, ground: 'grass', back: [['grove', -2.6], ['grove', 2.7, { flip: true }]], things: [['khoai-sad', -1.3, 1.3, { name: 'khoai' }], ['but', 1.5, 0.6, { flip: true }]], on: ['khoai-sad', 'but', 'but'] },
    { lines: 2, ground: 'grass', back: [['grove', -3.1], ['grove', 3.2, { flip: true }]], things: [['khoai', -3.4, 0.9], ['but', 3.1, 0.6, { flip: true }]], device: ['magic', 'nhap', { way: 1, times: 10, each: 10 }] },
    { lines: 2, ground: 'grass', back: [['grove', -3.1], ['grove', 3.2, { flip: true }]], things: [['khoai-carry', 0, 0.4, { name: 'khoai' }]], device: ['balance', 'ganh'] },
    { lines: 2, ground: 'water', back: [['hills', -1.6], ['hut', 3.4, { z: -1.6 }]], things: [['khoai', -4.3, 0.4, { y: 0.42 }]], device: ['join', 'stream'], end: [['khoai-joy', 4.1, 0.4, { y: 0.42, id: 'khoai', name: 'khoai' }]] },
    { lines: 2, ground: 'grass', back: [['hills', -1.6], ['house-rich', 2.9, { z: -1.2 }]], things: [['pole-100', 0.2, 0.2, { name: 'tre' }], ['khoai', -2.2, 1.1], ['phuong-stuck', 1.0, 0.7, { flip: true, name: 'phuong' }], ['ut', 3.5, 0.9, { flip: true }]], on: ['khoai', 'phuong-stuck'] },
    { lines: 1, ground: 'grass', back: [['hills', -1.6], ['house-rich', 2.9, { z: -1.2 }]], things: [['khoai', -3.3, 0.6], ['phuong-stuck', 0.85, 0.5, { flip: true, name: 'phuong' }]], device: ['magic', 'xuat', { way: -1, times: 5, each: 20 }], end: [['phuong', 2.2, 0.8, { flip: true, id: 'phuong-stuck' }], ['khoai-joy', -3.3, 0.6, { id: 'khoai', name: 'khoai' }]] },
    { lines: 2, ground: 'yard', back: [['hills', -1.6], ['house-rich', 2.9, { z: -1.2 }]], things: [['khoai-joy', -0.85, 1.2, { name: 'khoai' }], ['ut-joy', 0.85, 1.2, { name: 'ut' }], ['phuong', 3.1, 1.0, { flip: true }], ['but', -3.4, 0.4]], on: ['phuong', 'khoai-joy'] },
  ],
  // Sơn Tinh, Thủy Tinh: nine in parts, higher and lower, and why there is a flood each year.
  sontinh: [
    { lines: 3, ground: 'yard', back: [['palace', 0]], things: [['king', -0.9, 0.2], ['minuong', 0.9, 0.3], ['sontinh', -3.3, 1.1], ['thuytinh', 3.3, 1.1, { flip: true }]], on: ['king', 'sontinh', 'thuytinh'] },
    { lines: 2, ground: 'yard', back: [['palace', 0]], things: [['king', 0, 0.4], ['elephant', -3.1, 0.9, { s: 0.62 }], ['rooster', 1.7, 1.6, { s: 0.42 }], ['horse', 3.6, 0.7, { s: 0.6 }]], on: ['king', 'king'] },
    { lines: 1, ground: 'yard', back: [], things: [['sontinh', -3.7, 1.0]], device: ['make', 'gifts'] },
    { lines: 3, ground: 'grass', back: [['mountain', -2.4], ['clouds-dark', 2.6]], things: [['sontinh', -2.9, 1.0], ['minuong', -1.6, 1.0], ['thuytinh-angry', 2.7, 1.1, { flip: true, name: 'thuytinh' }]], on: ['sontinh', 'thuytinh-angry', 'thuytinh-angry'] },
    { lines: 2, ground: 'grass', back: [['clouds-dark', 2.6]], things: [], device: ['stack', 'hill'] },
    { lines: 1, ground: 'grass', back: [['hills', -1.6], ['clouds-dark', 2.6]], things: [['hut', -3.2, 1.7, { s: 0.62, name: '' }], ['hut', 3.3, 1.7, { s: 0.62, name: '', id: 'hut2' }]], device: ['join', 'dike'] },
    { lines: 2, ground: 'grass', back: [['mountain', -2.4], ['hills', 2.4]], things: [['sontinh', -1.5, 1.1], ['thuytinh', 2.5, 1.2, { flip: true }]], on: ['thuytinh', 'thuytinh'] },
    { lines: 1, ground: 'coast', back: [['mountain', 2.7]], things: [], device: ['chain', 'rain'] },
    { lines: 2, ground: 'grass', back: [['mountain', -2.4], ['hut', 3.2, { z: -1.4 }]], things: [['sontinh', -1.4, 1.0], ['minuong', 0, 1.0], ['elephant', 2.6, 1.0, { s: 0.55, flip: true }]], on: ['sontinh', 'minuong'] },
  ],
  // Con quạ và bình nước: what goes under water, how water rises, and the same water in other cups.
  quakhat: [
    { lines: 2, ground: 'sand', back: [['sun-big', 2.6, { y: 2.6 }], ['tree-dry', -2.7]], things: [['crow-tired', 0.3, 1.0, { name: 'crow' }]], on: ['sun-big', 'crow-tired'] },
    { lines: 2, ground: 'sand', back: [['tree-dry', -3]], things: [['jar-low', 1.1, 0.4, { name: 'jar' }], ['crow', -1.6, 1.0]], on: ['jar-low', 'crow'] },
    { lines: 1, ground: 'sand', back: [['tree-dry', -3.4]], things: [['crow-perch', -1.7, 0.3, { name: 'crow' }]], device: ['jar', 'sink'] },
    { lines: 2, ground: 'sand', back: [['tree-dry', -3.4]], things: [['crow-perch', -1.7, 0.3, { name: 'crow' }]], device: ['jar', 'fill'], end: [['crow-drink', -1.25, 0.3, { id: 'crow-perch', name: 'crow' }]] },
    { lines: 2, ground: 'grass', back: [['hills', 0]], things: [['crow', -0.2, 0.4], ['sparrow', -3, 1.2], ['duck', 1.6, 1.3, { flip: true }], ['stork', 3.4, 0.7, { flip: true }]], on: ['crow', 'duck'] },
    { lines: 2, ground: 'grass', back: [['hills', 0]], things: [], device: ['pour', 'birds'] },
    { lines: 2, ground: 'grass', back: [['hills', 0]], things: [['crow-joy', -0.4, 0.6, { name: 'crow' }], ['sparrow', -3, 1.2], ['duck', 1.6, 1.3, { flip: true }], ['stork', 3.4, 0.7, { flip: true }]], on: ['duck', 'crow-joy'] },
  ],
  // Cây khế: what a tree needs, how to measure, equal weights, and too heavy.
  caykhe: [
    { lines: 2, ground: 'grass', back: [['house-rich', 2.9, { z: -1.2 }], ['hut', -3.2, { z: -1.4 }]], things: [['khe-0', -1.4, 0.2, { name: 'khe', s: 0.8 }], ['em', -2.5, 1.3], ['anh', 2.4, 1.2, { flip: true }]], on: ['anh', 'em'] },
    { lines: 1, ground: 'grass', back: [['hut', -3.4, { z: -1.4 }]], things: [['em', -2.7, 1.2]], device: ['chain', 'tree'] },
    { lines: 3, ground: 'grass', back: [['hut', -3.4, { z: -1.4 }]], things: [['khe-3', -0.8, 0, { name: 'khe' }], ['phoenix', 2.2, 0.9, { flip: true }], ['em', -2.8, 1.3]], on: ['phoenix', 'phoenix', 'phoenix'] },
    { lines: 2, ground: 'grass', back: [['hut', -3.4, { z: -1.4 }]], things: [['em', 4.2, -0.3, { flip: true }]], device: ['span', 'bag'] },
    { lines: 2, ground: 'sea', back: [['clouds', -2.4, { y: 2.4 }], ['isle', 3]], things: [['phoenix-fly', -0.9, 0.4, { y: 1.9, name: 'phoenix' }], ['em-ride', -1, 0.5, { y: 2.92, name: 'em' }]], on: ['phoenix-fly', 'em-ride'] },
    { lines: 2, ground: 'sand', back: [['gold-hill', -2.9], ['gold-hill', 3, { flip: true }]], things: [['em', -0.1, 2.0]], device: ['balance', 'bird', { both: true }] },
    { lines: 3, ground: 'grass', back: [['house-rich', 2.9, { z: -1.2 }]], things: [['khe-3', -1.8, 0, { name: 'khe', s: 0.9 }], ['anh-bag', 1.5, 1.2, { flip: true, name: 'anh' }], ['em', -3.7, 1.3]], on: ['em', 'anh-bag', 'anh-bag'] },
    { lines: 1, ground: 'sea', back: [['clouds', -2.6, { y: 3 }], ['isle', 3.4]], things: [], device: ['lift', 'bird'] },
    { lines: 2, ground: 'grass', back: [['hut', -3.4, { z: -1.4 }]], things: [['khe-3', -0.6, 0, { name: 'khe' }], ['em-joy', -2.2, 1.4, { name: 'em' }], ['anh-wet', 1.4, 1.3, { flip: true, name: 'anh' }], ['phoenix', 3.4, 0.7, { flip: true }]], on: ['anh-wet', 'em-joy'] },
  ],
  // ---- For older children (OLDER_BOOKS) ----
  // Trạng Lường: how water lifts a thing, the same weight, multiplication, and division.
  trangluong: [
    { lines: 2, ground: 'grass', back: [['hills', -1.6], ['hut', 3.4, { z: -1.4 }]], things: [['vinh', -1.7, 1.2], ['buoi', 0.2, 1.4, { s: 0.7 }], ['ban', 2, 1.1, { flip: true }]], on: ['vinh', 'ban'] },
    { lines: 1, ground: 'grass', back: [], things: [['vinh', -3.6, 1.0], ['ban', 3.9, 1.0, { flip: true }]], device: ['chain', 'hole'], end: [['vinh-vui', -3.6, 1.0, { id: 'vinh', name: 'vinh' }]] },
    { lines: 3, ground: 'grass', back: [['hills', 0]], things: [['vinh-lon', -2.9, 1.2, { name: 'trang' }], ['elephant', 0.4, 0.3, { s: 0.72 }], ['su', 3.3, 1.2, { flip: true }]], on: ['vinh-lon', 'su', 'vinh-lon'] },
    { lines: 2, ground: 'water', back: [['hills', 0]], things: [], device: ['boat', 'voi'] },
    { lines: 1, ground: 'grass', back: [], things: [], device: ['balance', 'can'] },
    { lines: 2, ground: 'yard', back: [['palace', 0]], things: [['su', 1.9, 1.2, { flip: true }], ['vinh-lon', -1.7, 1.2, { name: 'trang' }]], on: ['su', 'vinh-lon'] },
    { lines: 1, ground: 'yard', back: [], things: [], device: ['share', 'paper'] },
    { lines: 2, ground: 'yard', back: [['palace', 0]], things: [['su-phuc', 2, 1.2, { flip: true, name: 'su' }], ['vinh-lon-vui', -1.6, 1.2, { name: 'trang' }]], on: ['su-phuc', 'vinh-lon-vui'] },
  ],
  // Bánh chưng, bánh giầy: hours, equal rows, a division with a rest, and parts of a whole.
  langlieu: [
    { lines: 2, ground: 'yard', back: [['palace', 0]], things: [['king', -1.4, 0.5], ['lieu', 1.6, 1.2, { flip: true }]], on: ['king', 'lieu'] },
    { lines: 3, ground: 'grass', back: [['hut', -3, { z: -1.4 }], ['rice', 2.6]], things: [['lieu-ngoi', -1, 1.4, { name: 'lieu' }], ['but', 1.5, 0.6, { flip: true, name: 'than' }]], on: ['lieu-ngoi', 'but', 'but'] },
    { lines: 1, ground: 'grass', back: [], things: [], device: ['clock', 'pot'] },
    { lines: 1, ground: 'yard', back: [], things: [], device: ['rows', 'cake'] },
    { lines: 2, ground: 'yard', back: [['palace', 0]], things: [['king', -1.9, 0.5], ['mam', 0.1, 1.2, { s: 0.85 }], ['lieu', 2.1, 1.1, { flip: true }]], on: ['lieu', 'king'] },
    { lines: 1, ground: 'yard', back: [], things: [], device: ['share', 'cake'] },
    { lines: 1, ground: 'yard', back: [], things: [], device: ['cut', 'cake'] },
    { lines: 2, ground: 'yard', back: [['palace', 0]], things: [['king', -2, 0.4], ['lieu-vui', 0.2, 1.0, { name: 'lieu' }], ['mam', 2.5, 1.2, { s: 0.8 }]], on: ['king', 'lieu-vui'] },
  ],
  // Vừa gà vừa chó: groups with a rest, multiples, and the old riddle of the heads and the legs.
  gacho: [
    { lines: 2, ground: 'grass', back: [['hut', -3, { z: -1.4 }], ['hills', 2]], things: [['ba', -1, 1.0], ['ti', 0.9, 1.4, { flip: true }], ['ga', 2.9, 1.7, { s: 0.7 }], ['cho', -3.2, 1.8, { s: 0.75 }]], on: ['ti', 'ba'] },
    { lines: 1, ground: 'grass', back: [], things: [], device: ['coops', 'ga'] },
    { lines: 2, ground: 'grass', back: [['hills', 0]], things: [['ti-nghi', -3, 1.0, { name: 'ti' }], ['cho', -0.6, 1.4], ['gacon', 3.4, -0.6, { flip: true, s: 0.7 }]], on: ['gacon', 'cho'] },
    { lines: 1, ground: 'grass', back: [], things: [], device: ['jump', 'ao'] },
    { lines: 1, ground: 'grass', back: [['hut', -3, { z: -1.4 }], ['moon', 2.6, { y: 4, s: 1.6 }]], things: [['ba', -0.8, 1.0], ['ti-nghi', 1.4, 1.3, { flip: true, name: 'ti' }]], on: ['ba'] },
    { lines: 1, ground: 'grass', back: [], things: [], device: ['legs', 'ganso'] },
    { lines: 3, ground: 'grass', back: [['hut', -3, { z: -1.4 }], ['moon', 2.6, { y: 4, s: 1.6 }]], things: [['ba', -1.4, 1.0], ['ti-vui', 0.2, 1.4, { name: 'ti' }], ['ga', 1.9, 1.7, { s: 0.7 }], ['cho-vui', 3.5, 1.2, { s: 0.75, flip: true, name: 'cho' }]], on: ['ba', 'ba', 'ti-vui'] },
  ],
  // Chú Cuội: how a shadow moves, day and night, and the shapes of the moon.
  cuoi: [
    { lines: 2, ground: 'grass', back: [['hills', -1.6], ['hut', 3.2, { z: -1.4 }]], things: [['da', 0.4, -0.6, { s: 0.8 }], ['cuoi', -2.5, 1.2]], on: ['cuoi', 'da'] },
    { lines: 1, ground: 'grass', back: [], things: [], device: ['shade', 'cay'] },
    { lines: 3, ground: 'grass', back: [['clouds', -2.8, { y: 3.4 }], ['hut', 3.4, { z: -1.4 }]], things: [['da-bay', -1, -0.2, { y: 0.7, s: 0.82 }], ['vo', 2.6, 1.3, { flip: true }]], on: ['da-bay', 'vo', 'da-bay'] },
    { lines: 1, ground: 'moon', back: [], things: [['da', -2.2, -0.6, { s: 0.8 }], ['cuoi-ngoi', 0.4, 1.1, { name: 'cuoi' }], ['dat', 3.2, -1.6, { y: 4, s: 0.6 }]], on: ['cuoi-ngoi'] },
    { lines: 1, ground: 'moon', back: [], things: [], device: ['spin', 'dat'] },
    { lines: 1, ground: 'grass', back: [['hills', -1.4], ['moon', 2.4, { y: 4, s: 1.6 }]], things: [['be-nhin', -0.9, 1.2, { name: 'be' }], ['ti-nghi', 1, 1.4, { name: 'ti' }]], on: ['be-nhin'] },
    { lines: 1, ground: 'moon', back: [], things: [], device: ['moon', 'trang'] },
    { lines: 2, ground: 'yard', back: [['hills', -1.4], ['trang', 2, { y: 4.4, s: 2.2, name: 'moon' }]], things: [['be-den', -1.9, 1.2, { name: 'be' }], ['ti-vui', 0.4, 1.4, { name: 'ti' }], ['ba', 2.4, 0.9, { flip: true }]], on: ['be-den', 'ba'] },
  ],
});
/** These books are for older children, from about 6 years. They have a mark on the shelf. */
export const OLDER_BOOKS = Object.freeze(['trangluong', 'langlieu', 'gacho', 'cuoi']);
export const isOlder = (id) => OLDER_BOOKS.includes(id);
export const BOOK_IDS = Object.freeze(Object.keys(BOOKS));
export const isBook = (id) => Object.hasOwn(BOOKS, id);
/** The number of problems in a book. A child who solves all of them gets a star (see starAfter in progress.js). */
export const problemsIn = (id) => BOOKS[id].filter((p) => p.device).length;

/** The keys of the sentences of a page. */
export const linesOf = (book, n) => Array.from({ length: BOOKS[book][n].lines }, (_, i) => `book.${book}.${n + 1}.${i + 1}`);
/** The key of what happens in a device. */
export const noteKey = ([device, skin], key) => `book.${device}.${skin}.${key}`;
/** The name that Sỏi says when the child taps a picture, or null. */
export const nameOf = ([pic, , , { name = pic } = {}]) => (name ? `book.who.${name}` : null);

// ---- What the app remembers: the page where the child stopped, and how many times the child read the book ----

export const emptyShelf = () => ({});
export function normalizeShelf(raw) {
  const shelf = {};
  for (const id of BOOK_IDS) {
    const { page, read } = raw?.[id] || {};
    const p = Math.floor(Number(page) || 0), r = Math.max(0, Math.floor(Number(read) || 0));
    if (p > 0 || r > 0) shelf[id] = { page: p > 0 && p < BOOKS[id].length ? p : 0, read: r };
  }
  return shelf;
}
export const placeIn = (shelf, id) => shelf[id]?.page || 0;
export const timesRead = (shelf, id) => shelf[id]?.read || 0;
/** The child is at a page now. At the end of the book, the next time starts at the first page again. */
export function readTo(shelf, id, page) {
  const end = page >= BOOKS[id].length;
  return { ...shelf, [id]: { page: end ? 0 : page, read: timesRead(shelf, id) + (end ? 1 : 0) } };
}

// ---- Help ----

/** Sỏi helps when nothing happens for this time (milliseconds), or after this number of moves that did not help. */
export const HELP_MS = 14000;
export const HELP_MISSES = 2;
/**
 * The help comes in steps, and the first try always belongs to the child.
 * 0: nothing. 1: Sỏi says the idea in other words. 2 and more: a hand shows the next move.
 */
export const helpLevel = (asked) => Math.min(2, asked);
/** A good round for the steps of the game: the child did it alone, or almost alone. */
export const goodRound = (asked, misses) => asked < 2 && misses < 4;

// ---- The magic with two hands, in front of the camera ----

/** The hands are together when they are nearer than NEAR, and apart when they are farther than FAR (in body sizes). */
export const NEAR = 0.55;
export const FAR = 1.15;
/**
 * "Khắc nhập": the hands come together. "Khắc xuất": the hands go apart. Between two of these moves the hands must go back.
 * @param {boolean} ready the hands were at the start of the move
 * @param {number|null} gap how far the hands are from each other, or null when the camera does not see both
 * @param {number} way 1: together, -1: apart
 * @returns {{ready: boolean, hit: boolean}}
 */
export function clapStep(ready, gap, way) {
  if (gap === null) return { ready, hit: false };
  const near = gap < NEAR, far = gap > FAR, [first, last] = way > 0 ? [far, near] : [near, far];
  if (ready && last) return { ready: false, hit: true };
  return { ready: ready || first, hit: false };
}
