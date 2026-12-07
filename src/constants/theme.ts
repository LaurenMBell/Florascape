import type { TextStyle } from 'react-native';

export const colors = {
  // Backgrounds
  gradientTop: '#eef4e6',
  gradientBottom: '#9dbf86',
  surface: '#eeefdf',       // big panels, e.g. "Pinned Sightings"
  surfaceRaised: '#f8f8f0', // cards inside panels
  white: '#ffffff',

  // Brand
  primary: '#2e6b3e',       // selected pill, XP bar, avatar outline
  primaryTint: 'rgba(46, 107, 62, 0.15)',
  onPrimary: '#ffffff',     // text on primary
  badge: '#9b30d9',
  error: '#b3261e',

  // Text & icons
  text: '#1f3a24',
  textMuted: '#757575',
  icon: '#1e1e1e',

  primarySoft: 'rgba(46, 107, 58, 0.12)', // pill background
  primaryDark: '#1f3d25',          // species text
  cardBackground: 'rgba(255, 255, 255, 0.55)',
} as const;

export const gradient = [colors.gradientTop, colors.gradientBottom] as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 16, lg: 24, pill: 999 } as const;

export const typography = {
  heading: { fontSize: 15, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', color: colors.text },
  username: { fontSize: 16, fontWeight: '700', color: colors.text },
description: { fontSize: 17, fontWeight: '700', color: colors.text },
caption: { fontSize: 13, color: colors.textMuted },
  label: { fontSize: 11, fontWeight: '700', color: colors.text },
  species: { fontSize: 16, fontWeight: '600', color: colors.primaryDark },
  scientificName: { fontSize: 16, fontStyle: 'italic', color: colors.textMuted },
  body: { fontSize: 15, lineHeight: 21, color: colors.text },
} satisfies Record<string, TextStyle>;