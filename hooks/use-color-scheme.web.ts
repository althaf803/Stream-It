import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * Web-specific color scheme hook - hydrates on client to fix SSR mismatch
 * Static rendering can't access browser preferences, so we default to 'light' on server
 * and sync to actual user preference after hydration on client
 */
export function useColorScheme() {
  const [hasHydrated, setHasHydrated] = useState(false); // Track if component has mounted on client

  useEffect(() => {
    // Mark component as hydrated after first render (indicates client-side rendering)
    setHasHydrated(true);
  }, []);

  const colorScheme = useRNColorScheme();

  // Return actual color scheme only after client hydration to prevent SSR mismatches
  if (hasHydrated) {
    return colorScheme;
  }

  // Return default theme during server-side rendering and initial hydration
  return 'light';
}
