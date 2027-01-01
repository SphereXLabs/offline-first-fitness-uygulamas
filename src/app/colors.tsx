import { Stack } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { C, TOUCH } from '@/components/theme';
import { Btn, Card, Icon, notify, Screen, T, Wrap } from '@/components/ui';
import { getSetting, setSetting } from '@/db/repos/settings';
import { accentName, ACCENTS, daysLeft, extend, isOpen, REWARD_DAYS, type Accent } from '@/domain/accents';
import { useApp } from '@/hooks/app';
import { t } from '@/i18n';
import { adsAvailable, changeConsent, privacyUrl, testAds, watchRewarded } from '@/services/ads';

/**
 * İsteğe bağlı ödüllü reklam. AdMob kuralı: ne yapılacağı ve karşılığı reklamdan ÖNCE açıkça yazılır,
 * izlemeye teşvik eden/yalvaran ifade ("bize destek ol" gibi) kullanılmaz, vazgeçmek hiçbir şeyi engellemez.
 */
export default function Colors() {
  const { accent, colorsUntil, mainDb, applyAccent } = useApp();
  const [busy, setBusy] = useState(false);
  const now = Date.now();
  // Reklamsız derlemede bütün renkler açıktır ve reklamdan hiç söz edilmez
  const open = !adsAvailable || isOpen(colorsUntil, now);

  const choose = async (a: Accent) => {
    if (a !== 'yellow' && !open) return notify(t('Bu renk kapalı'), t('Aşağıdaki reklamı izlersen tüm renkler {0} gün açılır.', REWARD_DAYS));
    await setSetting(mainDb, 'accent', a);
    await applyAccent();
  };
  const watch = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await watchRewarded();
      if (result === 'earned') {
        await setSetting(mainDb, 'colors_until', extend(await getSetting(mainDb, 'colors_until'), Date.now()));
        await applyAccent();
        notify(t('Renkler açıldı'), t('Yukarıdan istediğin rengi seç.'));
      } else if (result === 'closed') notify(t('Reklam yarıda kapatıldı'), t('Renkler açılmadı. İstersen yeniden deneyebilirsin.'));
      else if (result === 'consent') notify(t('Reklam gösterilemedi'), t('Reklam onayı verilmediği için reklam istenmedi. Uygulama aynen çalışmaya devam eder.'));
      else notify(t('Şu an reklam yok'), t('İnternet bağlantını kontrol edip daha sonra yeniden dene. Uygulama aynen çalışmaya devam eder.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: t('Uygulama rengi') }} />
      <Card>
        {adsAvailable && <T color={C.dim}>{open ? t('Tüm renkler açık. Kalan süre: {0} gün.', daysLeft(colorsUntil, now)) : t('Sarı her zaman açık. Diğer renkler isteğe bağlı bir reklamla açılır.')}</T>}
        <Wrap>
          {(Object.keys(ACCENTS) as Accent[]).map((a) => {
            const locked = a !== 'yellow' && !open;
            return (
              <Pressable key={a} onPress={() => void choose(a)} accessibilityRole="radio" accessibilityState={{ checked: a === accent }} accessibilityLabel={locked ? t('{0}, kapalı', accentName(a)) : accentName(a)} style={{ alignItems: 'center', gap: 4, width: 84, paddingVertical: 6 }}>
                <View style={{ width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, backgroundColor: ACCENTS[a], opacity: locked ? 0.45 : 1, alignItems: 'center', justifyContent: 'center' }}>
                  {(locked || a === accent) && <Icon name={locked ? 'lock-outline' : 'check-bold'} color={C.onAccent} />}
                </View>
                <T v="small" color={a === accent ? C.text : C.dim}>{accentName(a)}</T>
              </Pressable>
            );
          })}
        </Wrap>
      </Card>
      {adsAvailable && (
        <Card style={{ gap: 12 }}>
          <T v="title">{t('Reklam izle, renkleri aç')}</T>
          <T>{t('Tam ekran kısa bir reklam açılır. Sonuna kadar izlersen dört renk {0} gün açık kalır. Yarıda kapatırsan renkler açılmaz, başka hiçbir şey değişmez.', REWARD_DAYS)}</T>
          <T v="small">{t('Bu düğmeye basana kadar reklam istenmez. Basınca Google, reklamı göstermek için IP adresini ve cihaz bilgilerini işler. Antrenman, beslenme ve tahlil kayıtların Google ile paylaşılmaz; reklamlar kişiselleştirilmez.')}</T>
          <Btn kind="primary" icon="play-circle-outline" label={busy ? t('Reklam yükleniyor…') : t('Reklamı izle')} disabled={busy} onPress={() => void watch()} />
          <Btn label={t('Reklam onayımı değiştir')} disabled={busy} onPress={async () => { if (!(await changeConsent())) notify(t('Reklam onayı'), t('Bulunduğun ülkede ayrı bir onay seçimi istenmiyor. Reklamlar zaten kişiselleştirilmeden gösterilir.')); }} />
          {!!privacyUrl && <Btn label={t('Gizlilik politikası')} onPress={() => void Linking.openURL(privacyUrl!)} />}
          {testAds && <T v="small">{t('Deneme sürümü: Google\'ın test reklamı gösterilir.')}</T>}
        </Card>
      )}
      {adsAvailable && <T v="small">{t('Uygulamanın bütün özellikleri reklamsız ve ücretsizdir. Bu ekran dışında hiçbir yerde reklam çıkmaz.')}</T>}
    </Screen>
  );
}
