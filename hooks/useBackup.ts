import { useAppContext } from '@/context/AppContext';
import { withTrialDatabase } from '@/database';
import {
  backupFileName,
  checkBackup,
  countRecords,
  eraseRecords,
  loadBackup,
  makeBackup,
  type CheckedBackup,
} from '@/database/backup';
import { requireOwner, signIn } from '@/database/staff';
import { ShopError } from '@/lib/errors';
import { chooseFile, giveFile, saveToFolder } from '@/lib/files';
import { useLiveQuery } from './useLiveQuery';

export function useBackup() {
  const { shop, settings, user, ownerExists, updateSettings, recordsReplaced } = useAppContext();
  const onDevice = useLiveQuery(countRecords);

  /** Before there is an owner everybody may load a file: the shop is still empty. */
  const onlyOwner = async () => {
    if (!ownerExists) return;
    if (!user) throw new ShopError('errOwnerOnly');
    await shop.read((db) => requireOwner(db, user.id));
  };

  return {
    onDevice,

    /** Gives the name of the file, or null when no folder was chosen. */
    async make(where: 'share' | 'folder'): Promise<string | null> {
      await onlyOwner();
      const now = new Date();
      const name = backupFileName(now);
      const text = await shop.read((db) => makeBackup(db, settings.shopName, now.getTime()));
      if (where === 'share') await giveFile(name, text);
      else if (!(await saveToFolder(name, text))) return null;
      await updateSettings({ lastBackupAt: now.getTime() });
      return name;
    },

    /** Lets a file be chosen and checks it. Null when none was chosen. */
    async choose(): Promise<CheckedBackup | null> {
      const text = await chooseFile();
      return text === null ? null : withTrialDatabase((trial) => checkBackup(text, trial));
    },

    async load(backup: CheckedBackup): Promise<void> {
      await onlyOwner();
      await loadBackup(shop, backup);
      await recordsReplaced();
    },

    /** Asks for the PIN again: nothing brings these records back. */
    async erase(pin: string): Promise<void> {
      if (!user) throw new ShopError('errOwnerOnly');
      await signIn(shop, user.id, pin);
      await onlyOwner();
      await eraseRecords(shop);
      await recordsReplaced();
    },
  };
}
