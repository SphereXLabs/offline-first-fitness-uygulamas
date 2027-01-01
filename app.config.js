// app.json + release.config.json. Reklam kimliği yoksa veya derleme mağaza için değilse Google'ın TEST reklamları kullanılır:
// gerçek kimlikle deneme yapmak AdMob hesabının kapatılmasına yol açabilir.
const release = require('./release.config.json');

const TEST = { appId: 'ca-app-pub-3940256099942544~3347511713', unit: 'ca-app-pub-3940256099942544/5224354917' };

module.exports = ({ config }) => {
  const store = process.env.ANTRENMAN_STORE === '1';
  // Siteden indirilen sürüm: reklam hiç gösterilmez, bütün renkler açıktır
  const adFree = process.env.ANTRENMAN_REKLAMSIZ === '1';
  const real = !adFree && store && release.admobAppId && release.rewardedAdUnitId;
  return {
    ...config,
    plugins: [
      ...config.plugins,
      ['react-native-google-mobile-ads', { androidAppId: real ? release.admobAppId : TEST.appId, delayAppMeasurementInit: true }],
    ],
    extra: {
      ...config.extra,
      // Mağaza derlemesinde kimlik yoksa özellik hiç gösterilmez. Boş değer '' olmalı: Expo null değeri {} yapar
      rewardedUnit: real ? release.rewardedAdUnitId : store || adFree ? '' : TEST.unit,
      testAds: !real,
      privacyUrl: release.privacyPolicyUrl || '',
    },
  };
};
