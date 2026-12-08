import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, Spacing } from '@/constants/theme';

/**
 * Space to leave under the last item of a scrolling tab screen. On iOS the screen runs on under
 * the tab bar and the home indicator below it, so both need room; Android ends screens above the
 * tab bar already.
 */
export function useBottomSpace() {
  const insets = useSafeAreaInsets();
  return BottomTabInset + (Platform.OS === 'ios' ? insets.bottom : 0) + Spacing.four;
}
