import { Platform } from 'react-native';
import * as Sharing from 'expo-sharing';

/**
 * Turns the invite card on screen into a PNG and shares it (WhatsApp, Instagram…) or downloads it.
 * Browser: html-to-image draws the card's DOM; phones: react-native-view-shot.
 */
export async function shareCardImage(node: unknown, fileName: string, text: string): Promise<'shared' | 'downloaded'> {
  if (Platform.OS === 'web') {
    const { toPng } = await import('html-to-image');
    const url = await toPng(node as HTMLElement, { pixelRatio: 3, cacheBust: true });
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], fileName + '.png', { type: 'image/png' });
    // Phone browsers can hand the image straight to WhatsApp; desktops download it.
    const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) { await nav.share({ files: [file], text }); return 'shared'; }
    const a = document.createElement('a'); a.href = url; a.download = fileName + '.png'; document.body.appendChild(a); a.click(); a.remove();
    return 'downloaded';
  }
  const { captureRef } = await import('react-native-view-shot');
  const uri = await captureRef(node as number, { format: 'png', quality: 1, result: 'tmpfile', width: 1080 });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your invite', UTI: 'public.png' });
  return 'shared';
}
