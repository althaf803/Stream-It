import type { PropsWithChildren, ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
    interpolate,
    useAnimatedRef,
    useAnimatedStyle,
    useScrollOffset,
} from 'react-native-reanimated';

import { ThemedView } from '@/components/themed-view';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';

const HEADER_HEIGHT = 250; // Fixed header height for parallax calculations

type Props = PropsWithChildren<{
  headerImage: ReactElement; // Image/content to display in parallax header
  headerBackgroundColor: { dark: string; light: string }; // Theme-aware header background color
}>;

// Scroll view with parallax header effect - header compresses and translation as user scrolls
export default function ParallaxScrollView({
  children,
  headerImage,
  headerBackgroundColor,
}: Props) {
  const backgroundColor = useThemeColor({}, 'background'); // Theme-aware background color
  const colorScheme = useColorScheme() ?? 'light'; // Get current theme
  const scrollRef = useAnimatedRef<Animated.ScrollView>(); // Reference to animated scroll view
  const scrollOffset = useScrollOffset(scrollRef); // Track current scroll position

  // Calculate header animation based on scroll position for parallax effect
  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          // Move header up as user scrolls down (slower than actual scroll = parallax effect)
          translateY: interpolate(
            scrollOffset.value,
            [-HEADER_HEIGHT, 0, HEADER_HEIGHT], // Input range: pull-down, start, scroll-down
            [-HEADER_HEIGHT / 2, 0, HEADER_HEIGHT * 0.75] // Output: half height pulldown, no movement, 75% translation
          ),
        },
        {
          // Scale header up when user pulls down (rubber band effect)
          scale: interpolate(scrollOffset.value, [-HEADER_HEIGHT, 0, HEADER_HEIGHT], [2, 1, 1]),
        },
      ],
    };
  });

  return (
    <Animated.ScrollView
      ref={scrollRef}
      style={{ backgroundColor, flex: 1 }}
      scrollEventThrottle={16} // Update animation 60fps
    >
      <Animated.View
        style={[
          styles.header,
          { backgroundColor: headerBackgroundColor[colorScheme] }, // Apply theme-aware header background
          headerAnimatedStyle, // Apply parallax animation
        ]}>
        {headerImage}
      </Animated.View>
      {/* Content area with theme-aware background below header */}
      <ThemedView style={styles.content}>{children}</ThemedView>
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: HEADER_HEIGHT,
    overflow: 'hidden', // Clip header during animations
  },
  content: {
    flex: 1,
    padding: 32,
    gap: 16,
    overflow: 'hidden',
  },
});
