import Constants from 'expo-constants';

/**
 * İsteğe bağlı ödüllü reklam. Uygulamada başka reklam yoktur.
 *
 * - Reklam kütüphanesi, kullanıcı "Reklamı izle"ye basana dek yüklenmez; o ana kadar reklam isteği yapılmaz.
 * - Reklam ağına kullanıcı kaydı (antrenman, beslenme, tahlil, dil seçimi…) VERİLMEZ: anahtar kelime, içerik adresi, kimlik yok.
 * - Yalnızca kişiselleştirilmemiş reklam istenir; reklam kimliği (AD_ID) izni manifestten çıkarılmıştır.
 * - Onay (UMP) her zaman başlatmadan önce alınır.
 */
export type AdResult = 'earned' | 'closed' | 'empty' | 'consent';

const extra = Constants.expoConfig?.extra as { rewardedUnit: string | null; testAds: boolean; privacyUrl: string | null } | undefined;
export const adsAvailable = !!extra?.rewardedUnit;
export const testAds = !!extra?.testAds;
export const privacyUrl = extra?.privacyUrl ?? null;

const LOAD_TIMEOUT = 25_000;
type Lib = typeof import('react-native-google-mobile-ads');
const load = (): Lib => require('react-native-google-mobile-ads');
let ready = false;

/** null: karar öğrenilemedi (internet yok). Avrupa'da Google'ın onay formunu gösterir; başka yerlerde sessizce geçer. */
async function consent({ AdsConsent }: Lib): Promise<boolean | null> {
  try {
    return (await AdsConsent.gatherConsent()).canRequestAds;
  } catch {
    // Form alınamadıysa (internet yok, form tanımlı değil) son bilinen karar geçerlidir
    return (await AdsConsent.getConsentInfo()).canRequestAds || null;
  }
}

/** Reklamı yükler ve gösterir. Hiçbir durumda hata fırlatmaz: reklam yoksa uygulama aynen çalışır. */
export async function watchRewarded(): Promise<AdResult> {
  try {
    const lib = load();
    const allowed = await consent(lib);
    if (!allowed) return allowed === null ? 'empty' : 'consent';
    if (!ready) {
      await lib.default().setRequestConfiguration({ maxAdContentRating: lib.MaxAdContentRating.PG });
      await lib.default().initialize();
      ready = true;
    }
    return await new Promise<AdResult>((resolve) => {
      const ad = lib.RewardedAd.createForAdRequest(extra!.rewardedUnit!, { requestNonPersonalizedAdsOnly: true });
      let earned = false;
      const finish = (r: AdResult) => {
        clearTimeout(timer);
        ad.removeAllListeners();
        resolve(r);
      };
      const timer = setTimeout(() => finish('empty'), LOAD_TIMEOUT);
      ad.addAdEventListener(lib.RewardedAdEventType.LOADED, () => {
        clearTimeout(timer);
        ad.show().catch(() => finish(earned ? 'earned' : 'empty'));
      });
      ad.addAdEventListener(lib.RewardedAdEventType.EARNED_REWARD, () => { earned = true; });
      ad.addAdEventListener(lib.AdEventType.CLOSED, () => finish(earned ? 'earned' : 'closed'));
      ad.addAdEventListener(lib.AdEventType.ERROR, () => finish(earned ? 'earned' : 'empty'));
      ad.load();
    });
  } catch {
    return 'empty';
  }
}

/** Verilen reklam onayını değiştirme formu. Gerekmeyen ülkelerde false. */
export async function changeConsent(): Promise<boolean> {
  try {
    const { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus: S } = load();
    const info = await AdsConsent.requestInfoUpdate();
    if (info.privacyOptionsRequirementStatus !== S.REQUIRED) return false;
    await AdsConsent.showPrivacyOptionsForm();
    return true;
  } catch {
    return false;
  }
}
