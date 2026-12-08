import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Path, Rect } from 'react-native-svg';

import { ProgressRing } from '@/components/progress-ring';
import { ThemedText } from '@/components/themed-text';
import type { RingStyleId } from '@/constants/ring-styles';
import { useScheme, useTheme } from '@/hooks/use-theme';

type CounterRingProps = {
  ringStyle: RingStyleId;
  size: number;
  /** How much of the round is done, 0 to 1. */
  progress: number;
  /** The water style shows how full it is; left out where a percentage means nothing (no target). */
  showPercent?: boolean;
  children?: ReactNode;
};

/**
 * The counter's ring in the chosen style, always `size` × `size`, so the tap area never changes.
 * Every style draws in the active theme's colours.
 */
export function CounterRing({ ringStyle, size, progress, showPercent, children }: CounterRingProps) {
  const p = Math.min(1, Math.max(0, progress));
  if (ringStyle === 'classic') {
    return (
      <ProgressRing size={size} strokeWidth={Math.max(5, Math.round(size * 0.044))} progress={p}>
        {children}
      </ProgressRing>
    );
  }
  return (
    <View style={{ width: size, height: size }}>
      {ringStyle === 'moon' ? <Moon size={size} progress={p} /> : null}
      {ringStyle === 'heart' ? <Heart size={size} progress={p} /> : null}
      {ringStyle === 'water' ? <Water size={size} progress={p} /> : null}
      <View style={styles.content}>
        {children}
        {ringStyle === 'water' && showPercent ? (
          <ThemedText type="smallBold" themeColor="textSecondary">
            {Math.floor(p * 100)}%
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** How strongly the accent is laid under the count, so the number stays easy to read. */
function useFillOpacity() {
  return useScheme() === 'dark' ? 0.5 : 0.3;
}

/** A crescent that waxes with the round and is a full moon when the round is complete. */
function Moon({ size, progress }: { size: number; progress: number }) {
  const theme = useTheme();
  const opacity = useFillOpacity();
  const c = size / 2;
  const r = c - 4;
  // The terminator is half an ellipse: bulging right while a crescent, left once past half.
  const k = 1 - 2 * progress;
  const rx = Math.abs(k) * r;
  const lit =
    progress <= 0
      ? null
      : progress >= 1
        ? 'full'
        : `M ${c} ${c - r} A ${r} ${r} 0 0 1 ${c} ${c + r} A ${rx} ${r} 0 0 ${k > 0 ? 0 : 1} ${c} ${c - r} Z`;

  return (
    <Svg width={size} height={size}>
      <Circle cx={c} cy={c} r={r} fill={theme.backgroundElement} stroke={theme.backgroundSelected} strokeWidth={3} />
      {lit === 'full' ? (
        <Circle cx={c} cy={c} r={r} fill={theme.accent} fillOpacity={opacity} />
      ) : lit ? (
        <Path d={lit} fill={theme.accent} fillOpacity={opacity} />
      ) : null}
      <Circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke={progress >= 1 ? theme.accent : theme.backgroundSelected}
        strokeWidth={3}
      />
    </Svg>
  );
}

// A heart drawn in a 100 × 100 box; its lowest point is at 90 and its top at 8.
const HEART =
  'M50 90 C22 70 4 52 4 32 C4 17 15 8 29 8 C39 8 46 14 50 22 C54 14 61 8 71 8 C85 8 96 17 96 32 C96 52 78 70 50 90 Z';
const HEART_TOP = 8;
const HEART_BOTTOM = 90;

/** A heart that fills from the bottom with every dhikr. */
function Heart({ size, progress }: { size: number; progress: number }) {
  const theme = useTheme();
  const opacity = useFillOpacity();
  // Ids must be unique on the page: the gallery shows several hearts at once.
  const clipId = `heart-${useId().replace(/:/g, '')}`;
  const level = HEART_BOTTOM - progress * (HEART_BOTTOM - HEART_TOP);

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={HEART} />
        </ClipPath>
      </Defs>
      <Path d={HEART} fill={theme.backgroundElement} />
      <Rect
        x={0}
        y={level}
        width={100}
        height={100 - level}
        fill={theme.accent}
        fillOpacity={opacity}
        clipPath={`url(#${clipId})`}
      />
      <Path
        d={HEART}
        fill="none"
        stroke={progress >= 1 ? theme.accent : theme.backgroundSelected}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Water rising in a round glass, with a soft wave on top. */
function Water({ size, progress }: { size: number; progress: number }) {
  const theme = useTheme();
  const opacity = useFillOpacity();
  const clipId = `water-${useId().replace(/:/g, '')}`;
  const c = size / 2;
  const r = c - 4;
  const level = c + r - progress * 2 * r;
  // The wave flattens out when the glass is empty or full.
  const amplitude = size * 0.025 * Math.sin(Math.PI * progress);
  const segment = size / 4;
  let wave = `M 0 ${level}`;
  for (let i = 0; i < 4; i++) {
    const x = i * segment;
    wave += ` Q ${x + segment / 2} ${level + (i % 2 === 0 ? -amplitude : amplitude)} ${x + segment} ${level}`;
  }
  wave += ` L ${size} ${size} L 0 ${size} Z`;

  return (
    <Svg width={size} height={size}>
      <Defs>
        <ClipPath id={clipId}>
          <Circle cx={c} cy={c} r={r} />
        </ClipPath>
      </Defs>
      <Circle cx={c} cy={c} r={r} fill={theme.backgroundElement} />
      {progress > 0 ? (
        <Path d={wave} fill={theme.accent} fillOpacity={opacity} clipPath={`url(#${clipId})`} />
      ) : null}
      <Circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke={progress >= 1 ? theme.accent : theme.backgroundSelected}
        strokeWidth={6}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  content: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
