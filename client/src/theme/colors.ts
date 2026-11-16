import { Platform } from 'react-native';

// Design tokens for AmigoLector - Papel Cálido & Terracota Editorial
export const colors = {
  // Backgrounds
  background: '#FAF7F2',       // Papel alabastro cálido
  surface: '#FFFFFF',          // Superficie principal blanca
  surfaceElevated: '#FFFFFF',  // Tarjetas elevadas
  surfaceHover: '#F2ECE1',     // Pergamino suave / inputs / hover
  glass: 'rgba(255, 255, 255, 0.92)',
  glassBorder: '#E8E0D5',      // Borde cálido sutil

  // Brand Accents
  primary: '#C85A32',          // Terracota quemado
  primaryLight: '#DF7A54',     // Terracota claro
  primaryDark: '#A34523',      // Terracota profundo
  primaryMuted: 'rgba(200, 90, 50, 0.12)', // Fondo translúcido terracota

  // Secondary Accents
  forest: '#EAE3D5',           // Pergamino cálido secundario
  sage: '#5C7A67',             // Verde salvia editorial
  terracotta: '#C85A32',       // Acento terracota

  // Ink / Typography
  cream: '#1E293B',            // Tinta principal azul marino profundo
  creamSoft: '#334155',        // Tinta secundaria
  muted: '#64748B',            // Texto atenuado
  darkMuted: '#94A3B8',        // Placeholders y separadores suaves

  // Reading Status Colors
  status: {
    reading: '#5C7A67',        // Salvia editorial
    readingBg: 'rgba(92, 122, 103, 0.14)',
    completed: '#C85A32',      // Terracota
    completedBg: 'rgba(200, 90, 50, 0.14)',
    wantToRead: '#475569',     // Pizarra
    wantToReadBg: 'rgba(71, 85, 105, 0.12)',
  },

  // Feedback
  success: '#4E8C62',
  danger: '#C94A4A',
  dangerBg: 'rgba(201, 74, 74, 0.12)',
  warning: '#D97706',
  info: '#475569',

  white: '#FFFFFF',
  black: '#000000',
};

export const fonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, "Times New Roman", serif',
    default: 'serif',
  }),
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
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
  glow: {
    shadowColor: '#C85A32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  }
};
