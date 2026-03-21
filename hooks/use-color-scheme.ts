import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * Returns the effective color scheme based on the user's theme preference.
 * When set to 'system', falls back to the device's scheme.
 */
export function useColorScheme() {
  const systemScheme = useRNColorScheme();

  // Import is lazy to avoid circular deps — AppContext may not be ready at module load
  try {
    const { useAppContext } = require('@/context/AppContext');
    const { themeMode } = useAppContext();

    if (themeMode === 'system') {
      return systemScheme ?? 'light';
    }
    return themeMode;
  } catch {
    return systemScheme ?? 'light';
  }
}
