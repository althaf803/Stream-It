import { SymbolView, SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { StyleProp, ViewStyle } from 'react-native';

/**
 * iOS-specific icon component that uses native SF Symbols for optimal performance.
 * SF Symbols are built into iOS and don't require font files, providing native rendering.
 * This component is used automatically on iOS via the .ios.tsx file extension.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
  weight = 'regular', // Default to regular weight SF Symbol style
}: {
  name: SymbolViewProps['name']; // SF Symbol name (native iOS)
  size?: number; // Icon size in pixels
  color: string; // Icon tint color
  style?: StyleProp<ViewStyle>; // Optional custom styles
  weight?: SymbolWeight; // SF Symbol font weight
}) {
  return (
    <SymbolView
      weight={weight} // Apply SF Symbol weight for consistent rendering
      tintColor={color} // Apply color tint
      resizeMode="scaleAspectFit" // Scale icon while maintaining aspect ratio
      name={name} // Use native SF Symbol name directly
      style={[
        {
          width: size, // Set width to requested size
          height: size, // Set height to requested size
        },
        style, // Apply optional custom styles
      ]}
    />
  );
}
