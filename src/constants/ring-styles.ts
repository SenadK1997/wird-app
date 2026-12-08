/**
 * How the counter's ring can be drawn. Classic is free; each other style is unlocked with one
 * rewarded ad and stays unlocked. Ids are saved on the phone, so never rename one.
 */
export const RING_STYLE_IDS = ['classic', 'moon', 'heart', 'water'] as const;

export type RingStyleId = (typeof RING_STYLE_IDS)[number];

/** The styles that need unlocking, in the order the gallery shows them. */
export const LOCKED_RING_STYLES: Exclude<RingStyleId, 'classic'>[] = ['moon', 'heart', 'water'];
