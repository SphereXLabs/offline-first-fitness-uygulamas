import { getDocumentAsync } from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { t } from '@/i18n';
import { pagesToText } from '@/import/layout';
import { readPdf, recognizeText, type Page } from './reader';

export type Source = 'camera' | 'gallery' | 'pdf';

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false };

/** Kamera veya galeriden görüntü adresleri; vazgeçilirse boş dizi. */
export async function pickImages(source: 'camera' | 'gallery', multiple = false): Promise<string[]> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error(t('Kamera izni verilmedi. Telefon ayarlarından izin verebilir veya galeriden seçebilirsin.'));
    const shot = await ImagePicker.launchCameraAsync(OPTIONS);
    return shot.canceled ? [] : shot.assets.map((a) => a.uri);
  }
  const picked = await ImagePicker.launchImageLibraryAsync({ ...OPTIONS, allowsMultipleSelection: multiple, selectionLimit: multiple ? 6 : 1, orderedSelection: true });
  return picked.canceled ? [] : picked.assets.map((a) => a.uri);
}

/** Belgeyi seçtirir ve metnini cihazda okur. Vazgeçilirse null. */
export async function readDocument(source: Source, onReading: () => void): Promise<string | null> {
  try {
    const pages: Page[] = [];
    if (source === 'pdf') {
      const file = await getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
      if (file.canceled) return null;
      onReading();
      pages.push(...(await readPdf(file.assets[0].uri)));
    } else {
      const uris = await pickImages(source, true);
      if (!uris.length) return null;
      onReading();
      for (const uri of uris) pages.push(...(await recognizeText(uri)));
    }
    return pagesToText(pages);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === 'ERR_PASSWORD') throw new Error(t('Bu PDF parolalı. Parolasını kaldırıp yeniden dene veya metnini yapıştır.'));
    const picker = String(e).includes('ActivityNotFoundException');
    // Yerel kütüphanelerin kendi hataları da (bozuk/zararlı belge) teknik metin yerine aynı açıklamayla gösterilir
    if (code && !picker) throw new Error(t('Dosya açılamadı. Başka bir dosya seç veya metnini yapıştır.'));
    if (picker) throw new Error(t('Bu telefonda dosya veya fotoğraf seçici bulunamadı. Metni yapıştırarak ekleyebilirsin.'));
    throw e;
  }
}
