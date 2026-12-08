import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

const STARS = 16;
const DURATION = 2400;

type Star = { x: number; rise: number; delay: number; size: number; drift: number; glyph: string };

function makeStars(width: number): Star[] {
  return Array.from({ length: STARS }, (_, i) => ({
    x: (width / (STARS + 1)) * (i + 1) + (Math.random() - 0.5) * 24,
    rise: 220 + Math.random() * 260,
    delay: Math.random() * 500,
    size: 14 + Math.random() * 14,
    drift: (Math.random() - 0.5) * 60,
    glyph: i % 3 === 0 ? '✧' : '✦',
  }));
}

/**
 * Soft stars that rise and fade once, the moment today's goal is reached. It sits on top of the
 * counter without catching touches, so counting goes on undisturbed.
 */
export function GoalCelebration({ reached }: { reached: boolean }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [run, setRun] = useState<{ key: number; stars: Star[] } | null>(null);
  const [progress] = useState(() => new Animated.Value(0));
  // Only a change from "not yet" to "reached" celebrates, never opening a screen already past it.
  const was = useRef(reached);

  useEffect(() => {
    const before = was.current;
    was.current = reached;
    if (!reached || before) return;
    setRun({ key: Date.now(), stars: makeStars(width) });
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: DURATION,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setRun(null);
    });
  }, [reached, width, progress]);

  if (!run) return null;

  return (
    <View pointerEvents="none" style={styles.layer} key={run.key}>
      {run.stars.map((star, i) => {
        const start = star.delay / (DURATION + 500);
        const t = progress.interpolate({
          inputRange: [0, start, 1],
          outputRange: [0, 0, 1],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={i}
            style={[
              styles.star,
              {
                left: star.x,
                opacity: t.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
                transform: [
                  { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -star.rise] }) },
                  { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, star.drift] }) },
                  { scale: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1, 0.8] }) },
                ],
              },
            ]}>
            <Text style={{ color: theme.accent, fontSize: star.size }}>{star.glyph}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  star: {
    position: 'absolute',
    bottom: '22%',
  },
});
