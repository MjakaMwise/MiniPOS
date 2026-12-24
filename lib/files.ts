import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

import { ShopError } from '@/lib/errors';

// Files, sharing and printing on a phone. For the browser see files.web.ts.

const JSON_TYPE = 'application/json';

/** Android has a picker for folders, for a memory card for example. An iPhone has it in the share menu. */
export const canSaveToFolder = Platform.OS === 'android';

/** Makes the file and opens the share menu: Drive, email, WhatsApp, Files. */
export async function giveFile(name: string, text: string): Promise<void> {
  try {
    const file = new File(Paths.cache, name);
    file.create({ overwrite: true });
    await file.write(text);
    await Sharing.shareAsync(file.uri, { mimeType: JSON_TYPE, UTI: 'public.json', dialogTitle: name });
  } catch (error) {
    console.error(error);
    throw new ShopError('errFile');
  }
}

/** False when no folder was chosen. */
export async function saveToFolder(name: string, text: string): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return false;
  }
  try {
    await folder.createFile(name, JSON_TYPE).write(text);
    return true;
  } catch (error) {
    console.error(error);
    throw new ShopError('errFile');
  }
}

/** The text of the chosen file, or null when none was chosen. */
export async function chooseFile(): Promise<string | null> {
  try {
    // Any type: Android does not know every .json file as one. The content is checked after this
    const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
    return picked.canceled ? null : await picked.result.text();
  } catch (error) {
    console.error(error);
    throw new ShopError('errFile');
  }
}

export async function shareText(text: string): Promise<'shared' | 'copied'> {
  await Share.share({ message: text });
  return 'shared';
}

export async function printPage(html: string): Promise<void> {
  try {
    await Print.printAsync({ html });
  } catch (error) {
    // An iPhone also reports it when the print menu is closed again
    if (/did not complete/i.test(String(error))) return;
    console.error(error);
    throw new ShopError('errPrint');
  }
}
