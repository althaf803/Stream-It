/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

// Define brand colors for light mode UI
const tintColorLight = '#0a7ea4';
// Define brand colors for dark mode UI
const tintColorDark = '#fff';

// Export color palette organized by theme (light and dark) for theme-aware styling
export const Colors = {
  light: {
    text: '#11181C', // Dark text color for light backgrounds
    background: '#fff', // White background for light theme
    tint: tintColorLight, // Primary accent color (light mode)
    icon: '#687076', // Icon color (light mode)
    tabIconDefault: '#687076', // Inactive tab icon color
    tabIconSelected: tintColorLight, // Active tab icon color
  },
  dark: {
    text: '#ECEDEE', // Light text color for dark backgrounds
    background: '#151718', // Dark background for dark theme
    tint: tintColorDark, // Primary accent color (dark mode)
    icon: '#9BA1A6', // Icon color (dark mode)
    tabIconDefault: '#9BA1A6', // Inactive tab icon color
    tabIconSelected: tintColorDark, // Active tab icon color
  },
};

// Define platform-specific font families to ensure native font rendering on each platform
export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui', // System sans-serif font
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif', // System serif font
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded', // System rounded font
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace', // System monospace font
  },
  default: {
    // Android defaults to standard font families
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    // Web uses system font stack with fallbacks for cross-browser compatibility
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
