/** "Royal night" palette: royal purple with gold accents. Every text colour passes WCAG AA on the surfaces it sits on. */
export const palettes = {
  dark: {
    bg: '#110C1A', surface: '#1B1427', surface2: '#261C35', line: '#3A2D4D',
    text: '#F7F1FF', text2: '#D6CAE6', text3: '#A898BC',
    brand: '#B27CFF', brandInk: '#14061F', brandSoft: 'rgba(178,124,255,0.18)',
    sun: '#FFC93C', sunInk: '#231700', hot: '#FF5C93', mint: '#3DDC97', sky: '#6EC8FF',
    danger: '#FF7A7A', overlay: 'rgba(8,4,14,0.74)',
  },
  light: {
    bg: '#FBF7FF', surface: '#FFFFFF', surface2: '#F1E9FC', line: '#DDD0EF',
    text: '#1C1228', text2: '#4F4162', text3: '#6D5E82',
    brand: '#6B21D6', brandInk: '#FFFFFF', brandSoft: 'rgba(107,33,214,0.10)',
    sun: '#FFC93C', sunInk: '#231700', hot: '#C2185B', mint: '#0F7A4F', sky: '#1565C0',
    danger: '#B3261E', overlay: 'rgba(28,18,40,0.55)',
  },
};
export type Palette = typeof palettes.dark;

export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 };
/** Minimum tap target. */
export const TAP = 44;
