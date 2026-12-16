/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Hook to retrieve theme-appropriate colors based on user's system preference
export function useThemeColor(
  props: { light?: string; dark?: string }, // Optional override colors for light/dark modes
  colorName: keyof typeof Colors.light & keyof typeof Colors.dark // Color variable from theme constants
) {
  const theme = useColorScheme() ?? 'light'; // Get current theme (default to light if not available)
  const colorFromProps = props[theme]; // Check if override color exists for current theme

  // Return override color if provided, otherwise use theme defaults
  if (colorFromProps) {
    return colorFromProps;
  } else {
    return Colors[theme][colorName];
  }
}
