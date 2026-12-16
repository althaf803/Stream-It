import { View, type ViewProps } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';

// Props for themed view - includes optional color overrides for light/dark modes
export type ThemedViewProps = ViewProps & {
  lightColor?: string; // Optional override background color for light mode
  darkColor?: string; // Optional override background color for dark mode
};

// Theme-aware container component that automatically applies correct background color based on system theme
export function ThemedView({ style, lightColor, darkColor, ...otherProps }: ThemedViewProps) {
  // Get theme-appropriate background color (uses override if provided, otherwise uses theme default)
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  // Return view with theme-aware background and optional custom styles
  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}
