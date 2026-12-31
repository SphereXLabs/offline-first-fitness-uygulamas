import { Directory, File, Paths } from 'expo-file-system';

/**
 * Seçilen fotoğraf ve PDF'lerin (tahlil olabilir) ve paylaşılan yedeğin geçici kopyalarını siler.
 * Açılışta çağrılır: paylaşım sırasında dosya hâlâ okunuyor olabileceği için hemen silinmez.
 */
export function clearTempFiles() {
  for (const name of ['DocumentPicker', 'ImagePicker']) {
    const dir = new Directory(Paths.cache, name);
    if (dir.exists) dir.delete();
  }
  for (const f of new Directory(Paths.cache).list()) if (f instanceof File && /^antrenman-defteri-.*\.json$/.test(f.name)) f.delete();
}
