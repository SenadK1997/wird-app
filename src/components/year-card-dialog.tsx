import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AppFonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n';
import { bestStreak, dayTotal, useDhikrStore, type History } from '@/store/dhikr-store';
import { shareProgress } from '@/utils/share-progress';

type Props = {
  /** The year to show, or `null` while the dialog is closed. */
  year: number | null;
  titleOf: (dhikrId: string) => string;
  onClose: () => void;
};

/** A year's numbers: total dhikr, active days, best streak and the most recited dhikr. */
export function yearSummary(history: History, frozenDays: string[], year: number) {
  const prefix = `${year}-`;
  const days: History = {};
  for (const [key, totals] of Object.entries(history)) if (key.startsWith(prefix)) days[key] = totals;
  const byDhikr: Record<string, number> = {};
  let total = 0;
  let active = 0;
  for (const totals of Object.values(days)) {
    const sum = dayTotal(totals);
    total += sum;
    if (sum > 0) active++;
    for (const [id, n] of Object.entries(totals)) byDhikr[id] = (byDhikr[id] ?? 0) + n;
  }
  const top = Object.entries(byDhikr)
    .filter(([, n]) => n > 0)
    .sort(([, a], [, b]) => b - a)[0];
  return {
    total,
    active,
    streak: bestStreak(
      days,
      frozenDays.filter((day) => day.startsWith(prefix))
    ),
    top: top ? { id: top[0], count: top[1] } : null,
  };
}

/** "Your 2026 with Wird": a card of the year to look at and share as a picture. */
export function YearCardDialog({ year, titleOf, onClose }: Props) {
  const theme = useTheme();
  const { t, formatNumber } = useI18n();
  const { history, frozenDays } = useDhikrStore();
  const card = useRef<View>(null);
  const [status, setStatus] = useState<string | null>(null);

  const close = () => {
    setStatus(null);
    onClose();
  };

  const summary = year === null ? null : yearSummary(history, frozenDays, year);

  const handleShare = async () => {
    if (year === null || !summary) return;
    try {
      const result = await shareProgress(
        card,
        t('yearShareText', { year: String(year), count: summary.total, streak: summary.streak })
      );
      if (result === 'copied') setStatus(t('copied'));
      else close();
    } catch {
      setStatus(t('shareFailed'));
    }
  };

  const onCard = { color: theme.onAccent };

  return (
    <Modal visible={year !== null} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t('close')}>
        <Pressable onPress={() => {}}>
          {year !== null && summary ? (
            <ThemedView style={styles.dialog}>
              <ThemedText type="smallBold" style={styles.heading}>
                {t('yearCardHeading', { year: String(year) })}
              </ThemedText>

              {/* collapsable={false} keeps this a real native view so it can be captured as an image. */}
              <View ref={card} collapsable={false} style={[styles.card, { backgroundColor: theme.accent }]}>
                <ThemedText style={[styles.mark, onCard]}>✦</ThemedText>
                <ThemedText type="smallBold" style={[styles.cardTitle, onCard]}>
                  {t('yearCardTitle', { year: String(year) })}
                </ThemedText>
                <ThemedText style={[styles.count, onCard]} numberOfLines={1} adjustsFontSizeToFit>
                  {formatNumber(summary.total)}
                </ThemedText>
                <ThemedText style={onCard}>{t('dhikrCounted')}</ThemedText>

                <View style={[styles.divider, { backgroundColor: theme.onAccent }]} />

                <View style={styles.facts}>
                  <Fact value={formatNumber(summary.streak)} label={t('yearBestStreak')} color={theme.onAccent} />
                  <Fact value={formatNumber(summary.active)} label={t('activeDays')} color={theme.onAccent} />
                </View>
                {summary.top ? (
                  <View style={styles.top}>
                    <ThemedText type="small" style={[onCard, styles.centered]}>
                      {t('mostRecited')}
                    </ThemedText>
                    <ThemedText type="smallBold" style={[onCard, styles.centered]} numberOfLines={2}>
                      {titleOf(summary.top.id)} · {formatNumber(summary.top.count)}
                    </ThemedText>
                  </View>
                ) : null}
                <ThemedText type="small" style={[onCard, styles.brand]}>
                  Wird
                </ThemedText>
              </View>

              {summary.total === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('nothingInPeriod')}
                </ThemedText>
              ) : null}
              {status ? <ThemedText themeColor="textSecondary">{status}</ThemedText> : null}

              <View style={styles.buttons}>
                <Button label={t('close')} onPress={close} style={styles.button} />
                <Button label={t('shareAction')} onPress={handleShare} variant="primary" style={styles.button} />
              </View>
            </ThemedView>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Fact({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.fact}>
      <ThemedText style={[styles.factValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </ThemedText>
      <ThemedText type="small" style={[styles.centered, { color }]} numberOfLines={2}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    minWidth: 280,
    borderRadius: Spacing.four,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  heading: {
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
  },
  card: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.one,
  },
  mark: {
    fontSize: 28,
    lineHeight: 34,
  },
  cardTitle: {
    fontFamily: AppFonts.display,
    fontSize: 22,
    lineHeight: 30,
    textAlign: 'center',
  },
  count: {
    fontSize: 60,
    lineHeight: 68,
    fontFamily: AppFonts.bold,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    alignSelf: 'stretch',
    height: StyleSheet.hairlineWidth,
    opacity: 0.4,
    marginVertical: Spacing.two,
  },
  facts: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: Spacing.two,
  },
  fact: {
    flex: 1,
    alignItems: 'center',
  },
  factValue: {
    fontFamily: AppFonts.bold,
    fontSize: 28,
    lineHeight: 34,
  },
  top: {
    marginTop: Spacing.two,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  brand: {
    marginTop: Spacing.three,
    opacity: 0.8,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  button: {
    flex: 1,
  },
});
