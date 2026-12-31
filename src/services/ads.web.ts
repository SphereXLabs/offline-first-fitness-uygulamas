export type AdResult = 'earned' | 'closed' | 'empty' | 'consent';
// Web yalnızca geliştirme önizlemesidir: reklam yok, ödül akışı denenebilir (?ad=empty ile hata durumu)
export const adsAvailable = true;
export const testAds = true;
export const privacyUrl: string | null = null;
export const watchRewarded = async (): Promise<AdResult> => {
  await new Promise((r) => setTimeout(r, 400));
  return (new URLSearchParams(window.location.search).get('ad') as AdResult) ?? 'earned';
};
export const changeConsent = async () => false;
