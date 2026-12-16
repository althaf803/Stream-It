import { StyleSheet, Text, type TextProps } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';

// Props for themed text component - includes optional color overrides for light/dark modes and predefined text styles
export type ThemedTextProps = TextProps & {
  lightColor?: string; // Optional override color for light mode
  darkColor?: string; // Optional override color for dark mode
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link'; // Text style type
};

// Theme-aware text component that automatically applies correct text color based on system theme preference
export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default', // Default to standard text style
  ...rest
}: ThemedTextProps) {
  // Get theme-appropriate text color (uses override if provided, otherwise uses theme default)
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color }, // Apply theme-aware color
        type === 'default' ? styles.default : undefined, // Standard text size
        type === 'title' ? styles.title : undefined, // Large title text
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined, // Medium weight standard text
        type === 'subtitle' ? styles.subtitle : undefined, // Subtitle size and weight
        type === 'link' ? styles.link : undefined, // Link styling (underlined, brand color)
        style, // Allow custom style overrides
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600', // Use medium font weight without extending to bold
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
    color: '#0a7ea4', // Brand color for links
  },
});
