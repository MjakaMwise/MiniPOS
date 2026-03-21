// Color Palette - Minimalist Design

export const colors = {
  // Neutrals
  white: '#FFFFFF',
  black: '#000000',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Accent
  accent: '#3B82F6', // Blue
  accentLight: '#DBEAFE',
  accentDark: '#1E40AF',

  // Semantic
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // Backgrounds & Borders
  background: '#FFFFFF',
  backgroundAlt: '#F9FAFB',
  border: '#E5E7EB',
  shadow: 'rgba(0, 0, 0, 0.1)',

  // Text
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
};

export const lightTheme = {
  ...colors,
  background: colors.white,
  backgroundAlt: colors.gray50,
  textPrimary: colors.gray900,
  textSecondary: colors.gray600,
};

export const darkTheme = {
  ...colors,
  background: colors.gray900,
  backgroundAlt: colors.gray800,
  textPrimary: colors.white,
  textSecondary: colors.gray300,
};

export const shadows = {
  sm: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 4,
  },
};
