// Fallback for using MaterialIcons on Android and web instead of SF Symbols.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolViewProps, SymbolWeight } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, type StyleProp, type TextStyle } from 'react-native';

// Map SF Symbol names to Material Icon names for cross-platform consistency
type IconMapping = Record<SymbolViewProps['name'], ComponentProps<typeof MaterialIcons>['name']>;
type IconSymbolName = keyof typeof MAPPING;

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING = {
  'house.fill': 'home', // Home icon
  'paperplane.fill': 'send', // Send/paperplane icon
  'chevron.left.forwardslash.chevron.right': 'code', // Code brackets icon
  'chevron.right': 'chevron-right', // Right chevron/arrow
} as IconMapping;

/**
 * Icon component that uses Material Icons on Android and web.
 * On iOS, the native SymbolView is used via icon-symbol.ios.tsx.
 * This ensures predictable icon rendering across platforms,
 * and optimal resource usage (native icons vs imported font files).
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName; // SF Symbol name (mapped to Material Icon)
  size?: number; // Icon size in pixels
  color: string | OpaqueColorValue; // Icon color
  style?: StyleProp<TextStyle>; // Optional custom styles
  weight?: SymbolWeight; // Font weight (ignored on non-iOS)
}) {
  // Render Material Icon with mapped name for this platform
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
