// The games, their groups, and the pictures of their buttons.

import { BOOK_IDS } from '../logic/books.js';

/** The picture of a game: a small 3D toy (see tools/world/icons.js). */
export const gamePicture = (id) => `pictures/world/game-${id}.webp`;

// Apps in their own folder (see APPS in tools/site.js). The home screen opens the folder, and
// ?home=../ gives the app a Home button that comes back here. ?lang= gives the language of Coi Nè.
export const APP_LINKS = { flock: 'flock-ahead/', smash: 'smashterpiece/' };

export const LEARNING_GAMES = ['coloring', 'numbers', 'share', 'patterns', 'shapes', 'sorting', 'letters', 'tones', 'trace', 'dots', 'memory', 'where', 'spot', 'seek', 'feelings', 'lessons'];
// The books of the library (js/logic/books.js).
export const BOOK_GAMES = [...BOOK_IDS];
export const FOLK_GAMES = ['oanquan', 'taptamvong', 'oantuti', 'choichuyen', 'chichi', 'nuna', 'loco', 'bitmat', 'rongran'];
export const EXPLORE_GAMES = ['market', 'music', 'festival'];
export const EXPLORE_APPS = ['flock', 'smash'];
export const THINKING_GAMES = ['go', 'chess', 'cards', 'fish'];
// Games with the whole body, in front of the camera (Trò chơi vận động).
export const MOVE_GAMES = ['body', 'bubbles', 'freeze', 'stork', 'rope', 'train', 'drum', 'fruit', 'kite', 'cau', 'band', 'snow', 'tet', 'tao', 'hoa', 'giaothua', 'lan'];
// Games that build the village of the child. The houses and the farm stay from day to day (see js/logic/village.js).
export const VILLAGE_GAMES = ['build', 'farm'];
export const ALL_GAMES = [...VILLAGE_GAMES, ...BOOK_GAMES, ...LEARNING_GAMES, ...MOVE_GAMES, ...FOLK_GAMES, ...THINKING_GAMES, ...EXPLORE_GAMES];
