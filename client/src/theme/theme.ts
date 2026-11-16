import { Platform } from 'react-native';

export const colors = {
  background: '#FAF7F2',       // Papel alabastro cálido
  surface: '#FFFFFF',          // Tarjetas blancas
  surfaceSecondary: '#F2ECE1', // Pergamino suave
  border: '#E8E0D5',           // Borde cálido
  primary: '#C85A32',          // Terracota quemado
  primarySoft: 'rgba(200, 90, 50, 0.12)',
  ink: '#1E293B',              // Tinta azul marino profundo
  inkSoft: '#334155',
  muted: '#64748B',
  placeholder: '#94A3B8',
  sage: '#5C7A67',             // Verde salvia (En vivo / Leyendo)
  sageSoft: 'rgba(92, 122, 103, 0.14)',
  danger: '#C94A4A',
  dangerSoft: 'rgba(201, 74, 74, 0.12)',
  white: '#FFFFFF',
};

export const fonts = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, "Times New Roman", serif',
    default: 'serif',
  }),
};

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
};
