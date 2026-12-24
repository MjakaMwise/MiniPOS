// The colours of the app, once for light and once for dark. Screens never name a
// colour themselves: they take it from the theme, see hooks/useTheme.ts.

export const lightTheme = {
  accent: '#2563EB',
  onAccent: '#FFFFFF',
  accentSoft: '#EFF6FF',

  background: '#FFFFFF',
  surface: '#F9FAFB',
  border: '#E5E7EB',
  divider: '#F3F4F6',

  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',

  positive: '#065F46',
  positiveSoft: '#D1FAE5',
  warning: '#92400E',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  highlight: '#3D6B00',
  highlightSoft: '#EEF7D0',

  thumbs: [
    { background: '#DBEAFE', text: '#1D4ED8' },
    { background: '#D1FAE5', text: '#065F46' },
    { background: '#FEF3C7', text: '#92400E' },
    { background: '#FCE7F3', text: '#9D174D' },
    { background: '#EDE9FE', text: '#5B21B6' },
    { background: '#FFE4E6', text: '#9F1239' },
  ],
};

export type Theme = typeof lightTheme;

export const darkTheme: Theme = {
  accent: '#60A5FA',
  onAccent: '#0B1220',
  accentSoft: '#1E3A5F',

  background: '#111827',
  surface: '#1F2937',
  border: '#374151',
  divider: '#1F2937',

  text: '#F9FAFB',
  textSecondary: '#D1D5DB',
  textMuted: '#9CA3AF',

  positive: '#A7F3D0',
  positiveSoft: '#064E3B',
  warning: '#FDE68A',
  warningSoft: '#573608',
  danger: '#FCA5A5',
  dangerSoft: '#5F1D1D',
  highlight: '#D9F99D',
  highlightSoft: '#2F4310',

  thumbs: [
    { background: '#1E3A5F', text: '#BFDBFE' },
    { background: '#064E3B', text: '#A7F3D0' },
    { background: '#573608', text: '#FDE68A' },
    { background: '#5F1A40', text: '#FBCFE8' },
    { background: '#3B2A6B', text: '#DDD6FE' },
    { background: '#5F1D2B', text: '#FECDD3' },
  ],
};

export const shadows = {
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
};
