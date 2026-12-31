import { t } from '@/i18n';
import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { today } from '@/domain/dates';
import type { Backup } from './backup';

const fileName = () => `antrenman-defteri-${today()}.json`;

export async function shareBackup(backup: Backup) {
  const file = new File(Paths.cache, fileName());
  file.create({ overwrite: true });
  file.writeSync(JSON.stringify(backup));
  await shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: t('Yedeği paylaş') });
}

/** Kullanıcının seçtiği klasöre yazar. Vazgeçilirse false. */
export async function saveBackup(backup: Backup) {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return false; // seçici kapatıldı
  }
  folder.createFile(fileName(), 'application/json').writeSync(JSON.stringify(backup));
  return true;
}

export async function pickBackup(): Promise<string | null> {
  // Bazı dosya yöneticileri .json'u octet-stream bildirir; tür süzme yerine içerik doğrulanır.
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const file = new File(result.assets[0].uri);
  if (file.size > 60_000_000) throw new Error(t('Dosya çok büyük; bir Antrenman Defteri yedeği bu boyutta olamaz.'));
  return file.text();
}
