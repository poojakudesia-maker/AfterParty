/** "Golden hour" palette from the prototype. Every text colour passes WCAG AA on the surfaces it sits on. */
export const palettes = {
  dark: {
    bg: '#14100D', surface: '#1F1915', surface2: '#2A221C', line: '#3A2F27',
    text: '#FFF3EA', text2: '#D9C6B8', text3: '#A8968A',
    brand: '#FF6B3D', brandInk: '#1A0B05', brandSoft: 'rgba(255,107,61,0.16)',
    sun: '#FFC93C', sunInk: '#231700', hot: '#FF5C93', mint: '#3DDC97', sky: '#6EC8FF',
    danger: '#FF7A7A', overlay: 'rgba(10,7,5,0.72)',
  },
  light: {
    bg: '#FFF7F0', surface: '#FFFFFF', surface2: '#FBEDE2', line: '#EBD9CB',
    text: '#22160F', text2: '#5A473B', text3: '#7A6658',
    brand: '#B83C0B', brandInk: '#FFFFFF', brandSoft: 'rgba(184,60,11,0.10)',
    sun: '#FFC93C', sunInk: '#231700', hot: '#C2185B', mint: '#0F7A4F', sky: '#1565C0',
    danger: '#B3261E', overlay: 'rgba(34,22,15,0.55)',
  },
};
export type Palette = typeof palettes.dark;

export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 };
/** Minimum tap target. */
export const TAP = 44;
