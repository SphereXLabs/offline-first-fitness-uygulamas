import { getDocumentAsync } from 'expo-document-picker';
import { today } from '@/domain/dates';
import type { Backup } from './backup';

export async function saveBackup(backup: Backup) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
  a.download = `antrenman-defteri-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
export const shareBackup = saveBackup;
export async function pickBackup(): Promise<string | null> {
  const result = await getDocumentAsync({ type: 'application/json' });
  return result.canceled ? null : (result.assets[0].file?.text() ?? null);
}
