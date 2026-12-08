import { NAMES_OF_ALLAH } from './names';
import { SUGGESTED_DHIKR } from './dhikr';
import { REMINDERS } from './reminders';

/**
 * The card of the day: a Name of Allah, a dhikr or a verse. Every word of Arabic is taken from
 * the app's own verified data (names.ts, dhikr.ts, reminders.ts) by reference, never retyped.
 */
export type DailyCard = {
  /** Saved in the collection, so never change how ids are made. */
  id: string;
  kind: 'name' | 'dhikr' | 'verse';
  arabic: string;
  /** Dhikr the card can be counted as (names and dhikr), for the "count it" button. */
  dhikrId?: string;
  /** Verse cards: the reminder whose translations go with the Arabic. */
  reminderId?: string;
  /** Where the words come from, e.g. "Quran 13:28". */
  source?: string;
};

/** Short dhikr only: a long dua does not fit on a card. */
const MAX_DHIKR_ARABIC = 90;
const MAX_VERSE_ARABIC = 150;

const names: DailyCard[] = NAMES_OF_ALLAH.filter((d) => d.arabic).map((d) => ({
  id: `name:${d.id}`,
  kind: 'name',
  arabic: d.arabic!,
  dhikrId: d.id,
  source: d.source,
}));

const dhikr: DailyCard[] = SUGGESTED_DHIKR.filter(
  (d) => d.category !== 'names' && d.arabic && d.arabic.length <= MAX_DHIKR_ARABIC
).map((d) => ({
  id: `dhikr:${d.id}`,
  kind: 'dhikr',
  arabic: d.arabic!,
  dhikrId: d.id,
  source: d.source,
}));

const verses: DailyCard[] = REMINDERS.filter(
  (r) => r.ref.startsWith('Quran') && r.text.ar.length <= MAX_VERSE_ARABIC
).map((r) => ({
  id: `verse:${r.id}`,
  kind: 'verse',
  arabic: r.text.ar,
  reminderId: r.id,
  source: r.ref,
}));

/** A fixed shuffle, the same on every phone, so names, dhikr and verses take turns. */
function shuffled<T>(items: T[]) {
  const out = [...items];
  let seed = 1428;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const DAILY_CARDS: DailyCard[] = shuffled([...names, ...dhikr, ...verses]);

const byId = new Map(DAILY_CARDS.map((card) => [card.id, card]));

export const findDailyCard = (id: string) => byId.get(id);

/** The card of a day (`YYYY-MM-DD`). Each card comes round once before any repeats. */
export function cardForDay(day: string): DailyCard {
  const [y, m, d] = day.split('-').map(Number);
  const days = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return DAILY_CARDS[((days % DAILY_CARDS.length) + DAILY_CARDS.length) % DAILY_CARDS.length];
}
