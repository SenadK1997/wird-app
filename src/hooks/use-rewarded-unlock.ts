import { useRef, useState } from 'react';

import { useAdsReady } from '@/ads/ads-provider';
import { adsSupported, showRewardedAd } from '@/ads/sdk';

export type UnlockStatus = 'idle' | 'loading' | 'closed' | 'unavailable';

/**
 * Shows one rewarded ad and calls `onEarned` only when it was watched to the end. Used for looks
 * and extras (ring styles, cards of the day), never for anything about worship itself.
 */
export function useRewardedUnlock() {
  const adsReady = useAdsReady();
  const [status, setStatus] = useState<UnlockStatus>('idle');
  // Set at once on the first tap, so a quick second tap cannot start a second ad.
  const busy = useRef(false);

  const unlock = async (onEarned: () => void) => {
    if (busy.current) return;
    // Phones need the ad SDK running (consent settled); the web preview has no ads at all.
    if (adsSupported && !adsReady) return setStatus('unavailable');
    busy.current = true;
    setStatus('loading');
    const result = await showRewardedAd();
    busy.current = false;
    if (result === 'earned') {
      setStatus('idle');
      onEarned();
    } else setStatus(result);
  };

  return { status, unlock, reset: () => setStatus('idle') };
}
