/** "Party pop" palette taken from the PhotoDump logo: electric violet, neon lime, hot pink and sky blue.
 * Every text colour passes WCAG AA on the surfaces it sits on. */
export const palettes = {
  dark: {
    bg: '#140A26', surface: '#1E1236', surface2: '#2A1A4A', line: '#3E2A66',
    text: '#F6F1FF', text2: '#D5C8EE', text3: '#A796C8',
    brand: '#A98BFF', brandInk: '#170833', brandSoft: 'rgba(169,139,255,0.18)',
    sun: '#A4F25A', sunInk: '#0E1A00', hot: '#FF5CAE', mint: '#3DDC97', sky: '#5FD4FF',
    danger: '#FF7A7A', overlay: 'rgba(10,4,22,0.74)',
  },
  light: {
    bg: '#F8F5FF', surface: '#FFFFFF', surface2: '#EFE8FF', line: '#DCD0F5',
    text: '#1A0F33', text2: '#4A3B6B', text3: '#6A5B8C',
    brand: '#6D28D9', brandInk: '#FFFFFF', brandSoft: 'rgba(109,40,217,0.10)',
    sun: '#A4F25A', sunInk: '#0E1A00', hot: '#C2187A', mint: '#0F7A4F', sky: '#0B65B8',
    danger: '#B3261E', overlay: 'rgba(26,15,51,0.55)',
  },
};
export type Palette = typeof palettes.dark;

export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 };
/** Minimum tap target. */
export const TAP = 44;
