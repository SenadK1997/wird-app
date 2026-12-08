import { useRef, useState, type Ref } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ThemePattern } from '@/components/theme-pattern';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppFonts, Spacing } from '@/constants/theme';
import { cardForDay, findDailyCard, type DailyCard } from '@/data/daily-cards';
import { REMINDERS } from '@/data/reminders';
import { useRewardedUnlock } from '@/hooks/use-rewarded-unlock';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import type { UiKey } from '@/i18n/en';
import { useDhikrStore } from '@/store/dhikr-store';
import { dayKey, formatDay } from '@/utils/date';
import { shareProgress } from '@/utils/share-progress';

const KIND_LABELS: Record<DailyCard['kind'], UiKey> = {
  name: 'cardKindName',
  dhikr: 'cardKindDhikr',
  verse: 'cardKindVerse',
};

/** The words that go with a card, in the app language: its name or dhikr title and its meaning. */
function useCardWords(card: DailyCard) {
  const { code, meaning, dhikrTitle } = useI18n();
  const { findDhikr } = useDhikrStore();
  const dhikr = card.dhikrId ? findDhikr(card.dhikrId) : undefined;
  if (card.kind === 'verse') {
    const reminder = REMINDERS.find((r) => r.id === card.reminderId);
    // Arabic readers read the verse itself; everyone else gets its meaning too.
    return { title: null, meaning: reminder && code !== 'ar' ? reminder.text[code] : null };
  }
  return { title: dhikr ? dhikrTitle(dhikr) : null, meaning: card.dhikrId ? (meaning(card.dhikrId) ?? null) : null };
}

/**
 * On the Dhikr tab: today's card. The words are always free to read; one short rewarded ad
 * unlocks the card's design, keeps it in the collection, and lets it be shared or saved.
 */
export function DailyCardEntry({
  style,
  onCount,
}: {
  style?: StyleProp<ViewStyle>;
  onCount: (dhikrId: string) => void;
}) {
  const theme = useTheme();
  const { t } = useI18n();
  const { cardCollection } = useDhikrStore();
  const [open, setOpen] = useState(false);
  const today = dayKey();
  const card = cardForDay(today);
  const unlocked = cardCollection.some((c) => c.id === card.id);

  return (
    <View style={style}>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('dailyCard')}
        style={({ pressed }) => pressed && styles.pressed}>
        <ThemedView type="backgroundElement" style={[styles.entry, { borderColor: theme.accent }]}>
          <View style={styles.entryText}>
            <ThemedText type="smallBold" style={{ color: theme.accent }}>
              ✦ {t('dailyCard')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t(KIND_LABELS[card.kind])} · {unlocked ? `✓ ${t('cardUnlocked')}` : `▶ ${t('oneAd')}`}
            </ThemedText>
          </View>
          <ThemedText style={styles.entryArabic} numberOfLines={1}>
            {card.arabic}
          </ThemedText>
        </ThemedView>
      </Pressable>
      <DailyCardDialog
        visible={open}
        onClose={() => setOpen(false)}
        onCount={(id) => {
          setOpen(false);
          onCount(id);
        }}
      />
    </View>
  );
}

type Shape = 'card' | 'wallpaper';

function DailyCardDialog({
  visible,
  onClose,
  onCount,
}: {
  visible: boolean;
  onClose: () => void;
  onCount: (dhikrId: string) => void;
}) {
  const { t, locale } = useI18n();
  const { cardCollection, set } = useDhikrStore();
  const { status, unlock, reset } = useRewardedUnlock();
  const today = dayKey();
  // A card picked from the collection, or today's.
  const [viewing, setViewing] = useState<{ id: string; day: string } | null>(null);
  const [showCollection, setShowCollection] = useState(false);
  const [shape, setShape] = useState<Shape>('card');
  const [message, setMessage] = useState<string | null>(null);
  const art = useRef<View>(null);

  const card = (viewing && findDailyCard(viewing.id)) || cardForDay(today);
  const day = viewing?.day ?? today;
  const unlocked = cardCollection.some((c) => c.id === card.id);
  const words = useCardWords(card);

  const close = () => {
    if (status === 'loading') return;
    reset();
    setViewing(null);
    setShowCollection(false);
    setShape('card');
    setMessage(null);
    onClose();
  };

  const handleUnlock = () =>
    unlock(() => {
      if (!cardCollection.some((c) => c.id === card.id)) {
        set({ cardCollection: [...cardCollection, { id: card.id, day }] });
      }
    });

  const handleShare = async () => {
    setMessage(null);
    try {
      const text = [card.arabic, words.meaning, card.source].filter(Boolean).join('\n');
      const result = await shareProgress(art, `${text}\n\n${t('cardShareText')}`);
      if (result === 'copied') setMessage(t('copied'));
      else if (shape === 'wallpaper') setMessage(t('wallpaperHint'));
    } catch {
      setMessage(t('shareFailed'));
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t('close')}>
        <Pressable onPress={() => {}} style={styles.dialogPress}>
          <ThemedView style={styles.dialog}>
            <ScrollView contentContainerStyle={styles.dialogContent}>
              <ThemedText type="smallBold" style={styles.heading}>
                {showCollection
                  ? t('cardCollection', { n: cardCollection.length })
                  : viewing
                    ? formatDay(day, locale)
                    : t('dailyCard')}
              </ThemedText>

              {showCollection ? (
                <Collection
                  onPick={(picked) => {
                    setViewing(picked);
                    setShowCollection(false);
                    setMessage(null);
                  }}
                />
              ) : unlocked ? (
                <>
                  <View style={styles.chips}>
                    <Chip label={t('cardShape')} selected={shape === 'card'} onPress={() => setShape('card')} />
                    <Chip
                      label={t('wallpaper')}
                      selected={shape === 'wallpaper'}
                      onPress={() => setShape('wallpaper')}
                    />
                  </View>
                  <CardArt ref={art} card={card} words={words} shape={shape} />
                </>
              ) : (
                // Locked: the same words, plainly, free to read.
                <ThemedView type="backgroundElement" style={styles.plain}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t(KIND_LABELS[card.kind])}
                  </ThemedText>
                  <ThemedText style={styles.plainArabic}>{card.arabic}</ThemedText>
                  {words.title ? <ThemedText type="smallBold">{words.title}</ThemedText> : null}
                  {words.meaning ? (
                    <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                      {words.meaning}
                    </ThemedText>
                  ) : null}
                  {card.source ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {card.source}
                    </ThemedText>
                  ) : null}
                </ThemedView>
              )}

              {!showCollection && !unlocked ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('dailyCardFree')}
                </ThemedText>
              ) : null}
              {status === 'closed' || status === 'unavailable' ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t(status === 'closed' ? 'adNotFinishedItem' : 'adUnavailable')}
                </ThemedText>
              ) : null}
              {message ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {message}
                </ThemedText>
              ) : null}

              {showCollection ? null : unlocked ? (
                <Button
                  label={shape === 'wallpaper' ? t('saveWallpaper') : t('shareAction')}
                  onPress={handleShare}
                  variant="primary"
                />
              ) : status === 'loading' ? (
                <View style={styles.loading}>
                  <ActivityIndicator />
                </View>
              ) : (
                <Button label={`▶ ${t('dailyCardUnlock')}`} onPress={handleUnlock} variant="primary" />
              )}
              {!showCollection && card.dhikrId ? (
                <Button label={t('cardCount')} onPress={() => onCount(card.dhikrId!)} />
              ) : null}

              <View style={styles.buttons}>
                <Button label={t('close')} onPress={close} style={styles.flex} disabled={status === 'loading'} />
                {showCollection || viewing ? (
                  <Button
                    label={t('dailyCard')}
                    onPress={() => {
                      setViewing(null);
                      setShowCollection(false);
                      setMessage(null);
                    }}
                    style={styles.flex}
                  />
                ) : (
                  <Button
                    label={t('cardCollection', { n: cardCollection.length })}
                    onPress={() => {
                      setShowCollection(true);
                      setMessage(null);
                    }}
                    style={styles.flex}
                  />
                )}
              </View>
            </ScrollView>
          </ThemedView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Every unlocked card, newest first. */
function Collection({ onPick }: { onPick: (card: { id: string; day: string }) => void }) {
  const theme = useTheme();
  const { t, locale } = useI18n();
  const { cardCollection } = useDhikrStore();
  const cards = [...cardCollection].reverse();

  if (cards.length === 0) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {t('collectionEmpty')}
      </ThemedText>
    );
  }
  return (
    <View style={styles.grid}>
      {cards.map((entry) => {
        const card = findDailyCard(entry.id);
        if (!card) return null;
        return (
          <Pressable
            key={entry.id}
            onPress={() => onPick(entry)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.mini, { borderColor: theme.accent }, pressed && styles.pressed]}>
            <ThemedText style={styles.miniArabic} numberOfLines={2}>
              {card.arabic}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {formatDay(entry.day, locale)}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

type CardArtProps = {
  ref: Ref<View>;
  card: DailyCard;
  words: { title: string | null; meaning: string | null };
  shape: Shape;
};

/** The designed card, in the active theme's colours and pattern. This view is what gets shared. */
function CardArt({ ref, card, words, shape }: CardArtProps) {
  const theme = useTheme();
  const { t } = useI18n();
  const { themePack } = useDhikrStore();
  const long = card.arabic.length > 60;

  return (
    // collapsable={false} keeps this a real native view so it can be captured as an image.
    <View
      ref={ref}
      collapsable={false}
      style={[
        styles.art,
        shape === 'wallpaper' && styles.wallpaper,
        { backgroundColor: theme.background, borderColor: theme.border },
      ]}>
      {themePack ? <ThemePattern pack={themePack} /> : null}
      <View style={[styles.frame, { borderColor: theme.accent }]}>
        <ThemedText type="small" style={[styles.kind, { color: theme.accent }]}>
          ✦ {t(KIND_LABELS[card.kind])} ✦
        </ThemedText>
        <ThemedText style={[long ? styles.artArabicLong : styles.artArabic, { color: theme.text }]}>
          {card.arabic}
        </ThemedText>
        {words.title ? (
          <ThemedText type="smallBold" style={[styles.centered, { color: theme.accent }]}>
            {words.title}
          </ThemedText>
        ) : null}
        {words.meaning ? (
          <ThemedText type="small" style={[styles.centered, { color: theme.text }]}>
            {words.meaning}
          </ThemedText>
        ) : null}
        {card.source ? (
          <ThemedText type="small" themeColor="textSecondary">
            {card.source}
          </ThemedText>
        ) : null}
        <ThemedText type="small" style={[styles.brand, { color: theme.textSecondary }]}>
          Wird
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
  entry: {
    borderRadius: Spacing.three,
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  entryText: {
    flex: 1,
    gap: Spacing.half,
  },
  entryArabic: {
    fontFamily: AppFonts.arabic,
    fontSize: 22,
    lineHeight: 40,
    maxWidth: '50%',
    writingDirection: 'rtl',
  },
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.three,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  dialogPress: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '100%',
  },
  dialog: {
    borderRadius: Spacing.four,
    overflow: 'hidden',
  },
  dialogContent: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  heading: {
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
  chips: {
    flexDirection: 'row',
    gap: Spacing.two,
    justifyContent: 'center',
  },
  plain: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    alignItems: 'center',
    gap: Spacing.two,
  },
  plainArabic: {
    fontFamily: AppFonts.arabic,
    fontSize: 28,
    lineHeight: 50,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  centered: {
    textAlign: 'center',
  },
  art: {
    borderRadius: Spacing.three,
    borderWidth: 1,
    overflow: 'hidden',
    padding: Spacing.three,
    minHeight: 300,
  },
  // A phone screen's shape, to save and set as wallpaper.
  wallpaper: {
    aspectRatio: 9 / 19.5,
    paddingVertical: Spacing.six,
  },
  frame: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: Spacing.three,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  kind: {
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  artArabic: {
    fontFamily: AppFonts.arabic,
    fontSize: 40,
    lineHeight: 72,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  artArabicLong: {
    fontFamily: AppFonts.arabic,
    fontSize: 26,
    lineHeight: 48,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  brand: {
    marginTop: Spacing.two,
    letterSpacing: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  mini: {
    width: '48%',
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.two,
    alignItems: 'center',
    gap: Spacing.one,
  },
  miniArabic: {
    fontFamily: AppFonts.arabic,
    fontSize: 20,
    lineHeight: 36,
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  loading: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
});
