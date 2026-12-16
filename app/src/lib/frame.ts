import { Platform, useWindowDimensions } from 'react-native';

/** In a desktop browser the whole app sits in a phone-sized column, so it looks and lays out like it does on a phone. */
export const PHONE_WIDTH = 430;
export const isWideWeb = (w: number) => Platform.OS === 'web' && w > PHONE_WIDTH + 40;

/** Like useWindowDimensions, but the width is the app's column, not the browser window. */
export function useFrame() {
  const { width, height } = useWindowDimensions();
  return { width: Platform.OS === 'web' ? Math.min(width, PHONE_WIDTH) : width, height };
}
