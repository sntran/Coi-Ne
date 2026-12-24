// The day of the app. It is the real day, but the calendar at the house (js/core/calendar.js) can take the child to a different day.
//
// The trip ends when the app closes, when the real day changes, or when the child turns the calendar back. The games of the seasons
// then use their second data ("trip"), so that the things of the real year do not change.

import { dayOf } from '../logic/snow.js';

const KEY = 'coine.trip';
const good = (day) => /^\d{4}-\d\d-\d\d$/.test(day);
export const realDay = () => dayOf(new Date());

let trip = null;
try {
  const [to, from] = (sessionStorage.getItem(KEY) || '').split(' ');
  if (good(to) && good(from)) trip = { to, from };
} catch { /* no storage: a new start of the page ends the trip */ }

/** The child is at a different day now. */
export const travels = () => Boolean(trip) && trip.from === realDay() && trip.to !== trip.from;
/** The day of the village and of the games of the seasons: a text such as 2027-01-22. */
export const today = () => (travels() ? trip.to : realDay());

export function travelTo(day) {
  trip = { to: day, from: realDay() };
  try {
    if (travels()) sessionStorage.setItem(KEY, `${trip.to} ${trip.from}`);
    else sessionStorage.removeItem(KEY);
  } catch { /* the trip works also with no storage */ }
}
