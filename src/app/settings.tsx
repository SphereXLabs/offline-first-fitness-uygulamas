import { LanguagePicker } from '@/components/LanguagePicker';
import { t } from '@/i18n';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';
import { C } from '@/components/theme';
import { Btn, Card, confirm, ListRow, notify, Screen, Section, T } from '@/components/ui';
import { getSetting } from '@/db/repos/settings';
import { accentName } from '@/domain/accents';
import { fmtDay, toDay } from '@/domain/dates';
import { useApp } from '@/hooks/app';
import { useDb, useLive } from '@/hooks/db';
import { adsAvailable, privacyUrl } from '@/services/ads';
import { createBackup, parseBackup, restoreBackup } from '@/services/backup';
import { pickBackup, saveBackup, shareBackup } from '@/services/backupFile';
import { syncLibrary } from '@/services/exerciseLibrary';
import { rescheduleSupplements } from '@/services/notifications';
import { stopRest } from '@/services/restTimer';

export default function SettingsScreen() {
  const db = useDb();
  const app = useApp();
  const [busy, setBusy] = useState<string | null>(null);
  const library = useLive(async (d) => ({ at: await getSetting(d, 'library_synced_at'), count: (await d.get<{ n: number }>('SELECT COUNT(*) n FROM exercise'))!.n }), []);

  const run = (name: string, job: () => Promise<void>) => async () => {
    if (busy) return;
    setBusy(name);
    try {
      await job();
    } catch (e) {
      notify(t('İşlem tamamlanamadı'), e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };
  const restore = async () => {
    const text = await pickBackup();
    if (text == null) return;
    const backup = parseBackup(text);
    const count = backup.tables.workout.length;
    confirm(t('Yedek geri yüklensin mi?'), t('{0} tarihli, {1} antrenman içeren yedek bu cihazdaki tüm verilerin yerine geçer.', fmtDay(toDay(new Date(backup.exportedAt))), count), t('Geri yükle'), run('restore', async () => {
      stopRest();
      await restoreBackup(db, backup);
      await rescheduleSupplements(db).catch(() => {});
      notify(t('Geri yüklendi'), t('Verilerin bu cihazda hazır.'));
    }));
  };

  return (
    <Screen>
      <Section title={t('Dil')}>
        <LanguagePicker />
      </Section>
      <Section title={t('Görünüm')}>
        <Card><ListRow icon="palette-outline" title={t('Uygulama rengi')} sub={accentName(app.accent)} onPress={() => router.push('/colors')} /></Card>
      </Section>
      <Section title={t('Yardım')}>
        <Card style={{ gap: 4 }}>
          <ListRow icon="book-open-variant" title={t('Kullanım kılavuzu')} sub={t('Her ekranın adım adım anlatımı')} onPress={() => router.push('/guide')} />
          <ListRow icon="play-circle-outline" title={t('Tanıtımı yeniden izle')} onPress={() => router.push('/welcome')} />
          {!app.demo && <ListRow icon="flask-outline" title={busy === 'demo' ? t('Örnek kayıtlar hazırlanıyor…') : t('Örnek verilerle gez')} sub={t('Kendi kayıtlarına dokunmaz')} onPress={run('demo', app.startDemo)} />}
        </Card>
      </Section>
      {app.demo ? <Card><T color={C.dim}>{t('Örnek verilerle geziyorsun. Yedek ve geri yükleme, örnekten çıkınca burada görünür.')}</T></Card> : (
      <Section title={t('Yedekleme')}>
        <Card style={{ gap: 12 }}>
          <T color={C.dim}>{t('Verilerin yalnızca bu telefonda durur. Telefonunu değiştirmeden veya uygulamayı silmeden önce yedek al.')}</T>
          <Btn kind="primary" icon="export-variant" label={t('Yedek al ve paylaş')} disabled={!!busy} onPress={run('share', async () => { await shareBackup(await createBackup(db)); })} />
          <Btn icon="content-save-outline" label={t('Telefona kaydet')} disabled={!!busy} onPress={run('save', async () => { if (await saveBackup(await createBackup(db))) notify(t('Kaydedildi'), t('Yedek seçtiğin klasöre yazıldı.')); })} />
          <Btn icon="import" label={t('Yedekten geri yükle')} disabled={!!busy} onPress={run('pick', restore)} />
          <T v="small">{t('Yedek dosyası şifresizdir ve kan testi kayıtlarını da içerir; güvendiğin bir yerde sakla.')}</T>
        </Card>
      </Section>
      )}
      <Section title={t('Belgelerim')}>
        <Card><ListRow icon="file-document-outline" title={t('İçe aktarılan belgeler')} sub={t('Okunan liste ve raporların metni')} onPress={() => router.push('/imports')} /></Card>
      </Section>
      <Section title={t('Hareket kütüphanesi')}>
        <Card style={{ gap: 12 }}>
          <T color={C.dim}>{library ? t('{0} hareket cihazında, internetsiz kullanılabilir. {1}', library.count, library.at ? t('Son güncelleme: {0}', fmtDay(toDay(new Date(library.at)))) : t('Uygulamayla gelen sürüm yüklü.')) : ' '}</T>
          <Btn icon="refresh" label={busy === 'sync' ? t('Güncelleniyor…') : t('Kütüphaneyi güncelle')} disabled={!!busy} onPress={run('sync', async () => {
            const n = await syncLibrary(db).catch(() => { throw new Error(t('Güncel liste alınamadı. İnternet bağlantını kontrol edip yeniden dene; mevcut kütüphanen duruyor.')); });
            notify(t('Kütüphane güncel'), t('{0} hareket hazır.', n));
          })} />
        </Card>
      </Section>
      <Section title={t('Hakkında')}>
        <Card style={{ gap: 4 }}>
          <T color={C.dim}>{t('Antrenman Defteri kişisel takip, planlama ve hatırlatma aracıdır. Sağlık tavsiyesi vermez.')}</T>
          <ListRow title={t('Hareket verisi: free-exercise-db')} sub="The Unlicense (public domain)" onPress={() => Linking.openURL('https://github.com/yuhonas/free-exercise-db')} />
          <ListRow title={t('Kas haritası: react-native-body-highlighter')} sub="MIT · © 2022 ELABBASSI Hicham" onPress={() => Linking.openURL('https://github.com/HichamELBSI/react-native-body-highlighter')} />
          <ListRow title={t('Hareket videoları: wger')} sub={t('CC BY-SA 4.0 · Goulart · küçültüldü')} onPress={() => Linking.openURL('https://wger.de')} />
          <ListRow title={t('Hareket çizimleri: Everkinetic')} sub={t('CC BY-SA 4.0 · renkleri uyarlandı')} onPress={() => Linking.openURL('https://github.com/everkinetic/data')} />
          <ListRow title={t('Besin değerleri: USDA FoodData Central')} sub={t('CC0 · Türk yemekleri tariflerden hesaplandı')} onPress={() => Linking.openURL('https://fdc.nal.usda.gov')} />
          <ListRow title={t('Yemek tanıma: SigLIP 2, ONNX Runtime')} sub={t('Apache-2.0 ve MIT · örnekler: TurkishFoods-25 (Apache-2.0)')} onPress={() => Linking.openURL('https://huggingface.co/google/siglip2-base-patch16-224')} />
          <ListRow title={t('PDF okuma: PdfBox-Android')} sub="Apache-2.0" onPress={() => Linking.openURL('https://github.com/TomRoush/PdfBox-Android')} />
          <ListRow title={t('Yazı okuma: Google ML Kit')} sub={t('Cihazda çalışır')} onPress={() => Linking.openURL('https://developers.google.com/ml-kit/terms')} />
          <ListRow title={t('Anlatım çevirisi: OPUS-MT')} sub="CC BY 4.0 · Helsinki-NLP" onPress={() => Linking.openURL('https://github.com/Helsinki-NLP/Opus-MT')} />
          {adsAvailable && <ListRow title={t('İsteğe bağlı reklam: Google AdMob')} sub={t('Yalnızca renk ekranında, sen istersen')} onPress={() => router.push('/colors')} />}
          {!!privacyUrl && <ListRow title={t('Gizlilik politikası')} onPress={() => Linking.openURL(privacyUrl!)} />}
          <ListRow title={t('Yazı tipi: Barlow Condensed')} sub="SIL Open Font License 1.1" onPress={() => Linking.openURL('https://github.com/jpt/barlow')} />
        </Card>
      </Section>
    </Screen>
  );
}
