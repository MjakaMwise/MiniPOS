import { StyleSheet, useColorScheme as useDeviceScheme, type TextStyle } from 'react-native';

import { darkTheme, lightTheme, type Theme } from '@/constants/designSystem';
import { useAppContext } from '@/context/AppContext';

/** Light or dark, as chosen in Admin. "Same as phone" follows the device. */
export function useColorScheme(): 'light' | 'dark' {
  const deviceScheme = useDeviceScheme();
  const { themeMode } = useAppContext().settings;
  if (themeMode !== 'system') return themeMode;
  return deviceScheme === 'dark' ? 'dark' : 'light';
}

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? darkTheme : lightTheme;
}

/** Styles with the colours of the theme: `const useStyles = makeStyles((theme) => ({ ... }))` */
export function makeStyles<T extends Record<string, TextStyle>>(create: (theme: Theme) => T): () => T {
  const light = StyleSheet.create(create(lightTheme));
  const dark = StyleSheet.create(create(darkTheme));
  return function useStyles() {
    return useColorScheme() === 'dark' ? dark : light;
  };
}
