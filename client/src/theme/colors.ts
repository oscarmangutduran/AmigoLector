// Design tokens for AmigoLector - Dark Luxury & Editorial
export const colors = {
  // Backgrounds
  background: '#0B0E0B',       // Noche profunda
  surface: '#131813',          // Superficie principal
  surfaceElevated: '#1A201A',  // Tarjetas elevadas
  surfaceHover: '#232A23',     // Estado hover / interactivo
  glass: 'rgba(21, 27, 21, 0.85)',
  glassBorder: 'rgba(255, 255, 255, 0.08)',

  // Brand Accents
  primary: '#E5A93B',          // Dorado cálido / ámbar literario
  primaryLight: '#F3C669',     // Dorado claro
  primaryDark: '#B87E1C',      // Dorado profundo
  primaryMuted: 'rgba(229, 169, 59, 0.15)', // Fondo translúcido con tinte dorado

  // Secondary Accents
  forest: '#263325',           // Verde bosque sutil
  sage: '#8AA685',             // Verde salvia elegante
  terracotta: '#D47355',       // Acento cálido tierra

  // Editorial Paper / Creams
  cream: '#F4EFE6',            // Texto principal crema pergamino
  creamSoft: '#E6E0D4',        // Texto secundario crema
  muted: '#8E948A',            // Texto atenuado / placeholders
  darkMuted: '#4F554B',        // Bordes suaves y separadores

  // Reading Status Colors
  status: {
    reading: '#5B9279',        // Salvia vibrante
    readingBg: 'rgba(91, 146, 121, 0.18)',
    completed: '#E5A93B',      // Dorado / ámbar
    completedBg: 'rgba(229, 169, 59, 0.18)',
    wantToRead: '#6A8CA8',     // Azul grisáceo
    wantToReadBg: 'rgba(106, 140, 168, 0.18)',
  },

  // Feedback
  success: '#4E9A68',
  danger: '#D9534F',
  dangerBg: 'rgba(217, 83, 79, 0.15)',
  warning: '#E5A93B',
  info: '#6A8CA8',
  
  white: '#FFFFFF',
  black: '#000000',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: {
    shadowColor: '#E5A93B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  }
};
