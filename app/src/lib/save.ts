import { Linking, Platform } from 'react-native';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

/** Download a (signed) file and open the share sheet, where "Save image" puts it in the gallery. */
export async function saveOrShare(url: string) {
  if (Platform.OS === 'web') { await Linking.openURL(url); return; }
  const file = await File.downloadFileAsync(url, Paths.cache, { idempotent: true });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
}

/** Save text (e.g. the data export) as a file and open the share sheet. */
export async function shareText(name: string, text: string) {
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name; a.click();
    return;
  }
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json' });
}
