import { useFonts } from 'expo-font';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display/400Regular_Italic';
import { GreatVibes_400Regular } from '@expo-google-fonts/great-vibes/400Regular';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { Pacifico_400Regular } from '@expo-google-fonts/pacifico/400Regular';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_800ExtraBold } from '@expo-google-fonts/poppins/800ExtraBold';
import { Cinzel_700Bold } from '@expo-google-fonts/cinzel/700Bold';
import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { Monoton_400Regular } from '@expo-google-fonts/monoton/400Regular';

/** Fonts used by the invite designs. Only these weights are bundled. The app's own UI keeps the system font. */
export function useInviteFonts() {
  return useFonts({
    PlayfairDisplay_700Bold, PlayfairDisplay_400Regular_Italic, GreatVibes_400Regular, BebasNeue_400Regular, Pacifico_400Regular,
    Poppins_400Regular, Poppins_600SemiBold, Poppins_800ExtraBold, Cinzel_700Bold, Caveat_700Bold, Monoton_400Regular,
  });
}
