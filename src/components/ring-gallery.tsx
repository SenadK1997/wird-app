import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CounterRing } from '@/components/counter-ring';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { LOCKED_RING_STYLES, type RingStyleId } from '@/constants/ring-styles';
import { AppFonts, Spacing } from '@/constants/theme';
import { REMINDERS } from '@/data/reminders';
import { useRewardedUnlock } from '@/hooks/use-rewarded-unlock';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import type { UiKey } from '@/i18n/en';
import { useDhikrStore } from '@/store/dhikr-store';

const NAMES: Record<RingStyleId, UiKey> = {
  classic: 'ringClassic',
  moon: 'ringMoon',
  heart: 'ringHeart',
  water: 'ringWater',
};

const BLURBS: Record<Exclude<RingStyleId, 'classic'>, UiKey> = {
  moon: 'ringMoonHint',
  heart: 'ringHeartHint',
  water: 'ringWaterHint',
};

/** Quran 13:28, from the app's own verified reminders, shown with the heart. */
const HEARTS_VERSE = REMINDERS.find((r) => r.id === 'bi-dhikrillah');

/** How full the small pictures in the gallery are drawn. */
const SAMPLE = 0.62;

/**
 * Ring styles in Settings: the free classic ring, and styles unlocked once with a short rewarded
 * ad. A locked style opens a preview first, so nobody watches an ad for something unseen.
 */
export function RingGallery() {
  const theme = useTheme();
  const { t } = useI18n();
  const { ringStyle, unlockedRings, set } = useDhikrStore();
  const [previewing, setPreviewing] = useState<Exclude<RingStyleId, 'classic'> | null>(null);

  return (
    <View style={styles.grid}>
      <Tile
        id="classic"
        label={t(NAMES.classic)}
        selected={ringStyle === 'classic'}
        onPress={() => set({ ringStyle: 'classic' })}
        accent={theme.accent}
        onAccent={theme.onAccent}
      />
      {LOCKED_RING_STYLES.map((id) => {
        const locked = !unlockedRings.includes(id);
        return (
          <Tile
            key={id}
            id={id}
            label={t(NAMES[id])}
            selected={ringStyle === id}
            locked={locked}
            lockLabel={t('oneAd')}
            onPress={() => (locked ? setPreviewing(id) : set({ ringStyle: id }))}
            accent={theme.accent}
            onAccent={theme.onAccent}
          />
        );
      })}
      <UnlockDialog style={previewing} onClose={() => setPreviewing(null)} />
    </View>
  );
}

type TileProps = {
  id: RingStyleId;
  label: string;
  selected: boolean;
  locked?: boolean;
  lockLabel?: string;
  accent: string;
  onAccent: string;
  onPress: () => void;
};

function Tile({ id, label, selected, locked, lockLabel, accent, onAccent, onPress }: TileProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={locked ? `${label}, ${lockLabel}` : label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.tilePress, pressed && styles.pressed]}>
      <View
        style={[
          styles.tile,
          { backgroundColor: theme.background, borderColor: selected ? accent : theme.border },
          selected && styles.tileSelected,
        ]}>
        <CounterRing ringStyle={id} size={56} progress={SAMPLE} />
        {locked ? (
          <View style={[styles.badge, { backgroundColor: accent }]}>
            <Text style={[styles.badgeText, { color: onAccent }]}>▶ {lockLabel}</Text>
          </View>
        ) : selected ? (
          <View style={[styles.badge, { backgroundColor: accent }]}>
            <Text style={[styles.badgeText, { color: onAccent }]}>✓</Text>
          </View>
        ) : null}
      </View>
      <ThemedText type="small" style={styles.tileLabel} numberOfLines={2}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** A large, moving preview of a locked style, and the button that unlocks it with one ad. */
function UnlockDialog({
  style,
  onClose,
}: {
  style: Exclude<RingStyleId, 'classic'> | null;
  onClose: () => void;
}) {
  const { t, code, formatNumber } = useI18n();
  const { unlockedRings, set } = useDhikrStore();
  const { status, unlock, reset } = useRewardedUnlock();
  // The preview counts through a round, so the whole style can be seen before unlocking.
  const [step, setStep] = useState(21);
  const target = 33;

  const close = () => {
    if (status === 'loading') return;
    reset();
    onClose();
  };

  const verse =
    style === 'heart' && HEARTS_VERSE
      ? `${code === 'ar' ? HEARTS_VERSE.text.ar : HEARTS_VERSE.text[code]} (${HEARTS_VERSE.ref})`
      : null;

  return (
    <Modal visible={style !== null} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t('cancel')}>
        <Pressable onPress={() => {}}>
          {style ? (
            <ThemedView style={styles.dialog}>
              <Pressable
                onPress={() => setStep((n) => (n >= target ? 1 : n + 1))}
                accessibilityRole="button"
                accessibilityLabel={t(NAMES[style])}
                style={styles.preview}>
                <CounterRing ringStyle={style} size={190} progress={step / target} showPercent>
                  <ThemedText style={styles.previewCount}>{formatNumber(step)}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('ofTarget', { n: target })}
                  </ThemedText>
                </CounterRing>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('ringTryIt')}
                </ThemedText>
              </Pressable>

              <ThemedText type="smallBold" style={styles.title}>
                {t(NAMES[style])}
              </ThemedText>
              <ThemedText themeColor="textSecondary">{t(BLURBS[style])}</ThemedText>
              {verse ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {verse}
                </ThemedText>
              ) : null}
              <ThemedText type="small" themeColor="textSecondary">
                {t('unlockItemHint')}
              </ThemedText>
              {status === 'closed' || status === 'unavailable' ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t(status === 'closed' ? 'adNotFinishedItem' : 'adUnavailable')}
                </ThemedText>
              ) : null}

              <View style={styles.buttons}>
                <Button label={t('cancel')} onPress={close} style={styles.flex} disabled={status === 'loading'} />
                {status === 'loading' ? (
                  <View style={[styles.flex, styles.loading]}>
                    <ActivityIndicator />
                  </View>
                ) : (
                  <Button
                    label={`▶ ${t('unlockTheme')}`}
                    onPress={() =>
                      unlock(() => {
                        set({ unlockedRings: [...new Set([...unlockedRings, style])], ringStyle: style });
                        onClose();
                      })
                    }
                    variant="primary"
                    style={styles.flex}
                  />
                )}
              </View>
            </ThemedView>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const TILE = 92;

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  tilePress: {
    width: TILE,
    alignItems: 'center',
    gap: Spacing.one,
  },
  tile: {
    width: TILE,
    height: TILE + Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    paddingTop: Spacing.three,
  },
  tileSelected: {
    borderWidth: 2.5,
  },
  tileLabel: {
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: Spacing.one,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
  },
  badgeText: {
    fontFamily: AppFonts.bold,
    fontSize: 11,
  },
  pressed: {
    opacity: 0.7,
  },
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    minWidth: 280,
    borderRadius: Spacing.four,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  preview: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  previewCount: {
    fontFamily: AppFonts.bold,
    fontSize: 48,
    lineHeight: 56,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
