export const colors = {
  light: {
    canvas: '#F6F2EC',
    raised: '#FFFFFF',
    glass: 'rgba(255,253,249,0.68)',
    textPrimary: '#1C2420',
    textSecondary: '#5E6358',
    textMuted: '#7D786F',
    border: 'rgba(100,90,70,0.10)',
    graphite: '#1A3C2E',
    cobalt: '#2D7A5F',
    cobaltDeep: '#1E5A42',
    cobaltWash: '#E4F0E8',
    success: '#4E7A66',
    successWash: '#E7F1EC',
    warning: '#C0643A',
    warningWash: '#FAEAE0',
    danger: '#A54D4D',
    dangerWash: '#F9E7E7',
    info: '#5BA88C',
    infoWash: '#E2F3EC',
  },
  dark: {
    canvas: '#141C18',
    raised: '#1C2620',
    glass: 'rgba(28,38,32,0.65)',
    textPrimary: '#F0EDE8',
    textSecondary: '#B5B0A7',
    textMuted: '#8A857C',
    border: 'rgba(255,248,240,0.08)',
    graphite: '#0F2A1F',
    cobalt: '#5BA88C',
    cobaltDeep: '#7DC4A6',
    cobaltWash: 'rgba(91,168,140,0.15)',
    success: '#4E7A66',
    successWash: 'rgba(78,122,102,0.18)',
    warning: '#C0643A',
    warningWash: 'rgba(192,100,58,0.18)',
    danger: '#A54D4D',
    dangerWash: 'rgba(165,77,77,0.18)',
    info: '#5BA88C',
    infoWash: 'rgba(91,168,140,0.15)',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
} as const;

export const radii = {
  sm: 8,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 24,
  pill: 999,
} as const;

export const fontSize = {
  display: 44,
  h1: 32,
  h2: 26,
  h3: 19,
  body: 15,
  bodySecondary: 13,
  label: 11,
} as const;

export const fontWeight = {
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const motion = {
  fast: 240,
  default: 300,
  slow: 380,
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;

/** Shared layout constants for FAB, tab bar clearance, and shadows */
export const layout = {
  fabSize: 56,
  fabBottom: 100,
  fabRight: 20,
  contentBottomPadding: 120,
  shadowColor: '#000000',
} as const;

export type ColorScheme = keyof typeof colors;
