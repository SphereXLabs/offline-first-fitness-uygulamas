# Play Store'a çıkış rehberi

Kodla ilgili kısım hazır. Aşağıdakiler hesap sahibi olarak senin yapman gerekenlerdir, sırasıyla.

## 0. Önce siteden APK

Play'i beklemeden reklamsız APK dağıtmak için:

1. Windows'ta Başlat → **PowerShell** aç, şunu yapıştır:

       irm https://raw.githubusercontent.com/SphereXLabs/offline-first-fitness-uygulamas/main/scripts/anahtar.ps1 | iex

   Betik anahtarı `%USERPROFILE%\.antrenman-defteri` içinde oluşturur ve GitHub'a eklenecek iki gizli değeri sırayla panoya koyar. Bu klasörü USB belleğe yedekle; kaybolursa güncelleme çıkaramazsın.
2. GitHub → Actions → **Site APK** → Run workflow. Bitince Releases altında **taslak** sürüm oluşur.
3. Taslaktaki APK'yı kendi telefonunda dene (7. bölümdeki liste, reklam maddesi hariç), sonra yayınla.

Play'e geçerken **aynı anahtarı** kullan: Play Console → Uygulama bütünlüğü → uygulama imzalama anahtarı olarak kendi anahtarını yükle. Google yeni anahtar üretirse siteden kuranlar Play sürümünü üstüne kuramaz. Bu yüzden `npm run release:key` ile ikinci bir anahtar oluşturma ve Yol A yerine Yol B'yi seç; `npm run release` aynı klasördeki anahtarı bulur.

## 1. Hesaplar

1. **Play Console**: https://play.google.com/console. Tek seferlik ücret ve kimlik doğrulaması istenir.
2. **AdMob**: https://admob.google.com. Uygulama ekle → Android → "mağazada yayında değil". Sana bir **uygulama kimliği** verir (`ca-app-pub-…~…`).
3. AdMob'da uygulamaya bir **ödüllü (rewarded)** reklam birimi ekle. Ödül miktarı `7`, ödül adı `gün renk` olsun. **Reklam birimi kimliğini** al (`ca-app-pub-…/…`).
4. AdMob → Gizlilik ve mesajlaşma → **Avrupa düzenlemeleri** mesajını oluşturup yayınla. Oluşturmazsan Avrupa'daki kullanıcılara reklam gösterilmez.

## 2. Paket adına karar ver

Şu anki ad `com.antrenmandefteri.app` (`app.json`). İlk yüklemeden sonra **bir daha değiştirilemez**. Sana ait bir alan adı varsa ona göre değiştir.

## 3. Gizlilik sayfası

1. `release.config.json` içine `developerName`, `contactEmail` ve `admobAppId` yaz. Bu e-posta herkese görünür; kişisel adresin yerine ayrı bir adres kullanabilirsin.
2. `npm run release:site` → `yayin/cikti/site` içinde `index.html` ve `app-ads.txt` oluşur.
3. Bu iki dosyayı bir web sitesinin **kök dizinine** koy. Ücretsiz yol: GitHub'da `kullaniciadin.github.io` adlı bir depo aç, iki dosyayı yükle.
4. Adresi (`https://kullaniciadin.github.io/`) hem `privacyPolicyUrl` alanına hem de mağaza sayfasındaki "geliştirici web sitesi" alanına yaz. AdMob `app-ads.txt` dosyasını bu adreste arar; bulamazsa reklam gösterimi kısıtlanır.
5. `rewardedAdUnitId` alanını da doldur. `npm run release:config` hepsinin doğru biçimde olduğunu söyler.

## 4. Yüklenecek dosyayı üret (.aab)

**Yol A, bilgisayarına Android araçları kurmadan (önerilen):** ücretsiz bir Expo hesabı aç, proje klasöründe:

    npx eas-cli login
    npx eas-cli build -p android --profile store

İlk seferde "yeni anahtar oluştur" seçeneğini kabul et; imza anahtarını Expo saklar. Bitince `.aab` bağlantısı verir. Proje dosyaları derleme için Expo'nun sunucularına yüklenir.

**Yol B, kendi bilgisayarında:** JDK 17 ve Android SDK gerekir.

    npm install
    npm run release:key
    npm run release

`release:key` anahtarı kullanıcı klasöründe `.antrenman-defteri` içine yazar. **Bu klasörü yedekle, kimseyle paylaşma.** `release` eksik kimlik, test reklamı, beklenmeyen izin veya yanlış imza görürse durur.

İki yolu karıştırma: Play, ilk yüklemede kullandığın anahtarı bekler.

## 5. Mağaza sayfası

- Metinler: `yayin/magaza-<dil>.md` (yedi dil)
- Görseller: `yayin/gorseller` (simge 512×512, tanıtım görseli 1024×500, yedi dilde altışar ekran görüntüsü 1080×2220; tanıtım görseli Türkçe ve İngilizce)
- Form yanıtları: `yayin/FORMLAR.md`

## 6. Kapalı test (yeni kişisel hesaplarda zorunlu)

13 Kasım 2023'ten sonra açılan kişisel hesaplarda önce kapalı test gerekir: **en az 12 kişi**, **kesintisiz 14 gün** testte kalmalı. Test → Kapalı test → `.aab` yükle → e-posta listesi ekle → katılım bağlantısını gönder. Süre dolunca Play Console'da "Üretime erişim için başvur" açılır. Kuruluş hesaplarında bu adım yoktur.

## 7. Yayından önce telefonunda dene

- [ ] Fotoğraf ve PDF ile liste içe aktarma
- [ ] Tabağın fotoğrafından yemek tahmini
- [ ] Telefon kilitliyken dinlenme bildirimi
- [ ] Yedek al, uygulamayı sil, yeniden kur, geri yükle
- [ ] Ayarlar → Uygulama rengi → Reklamı izle (AdMob'da telefonunu **test cihazı** olarak ekledikten sonra)

**Kendi gerçek reklamlarını izleme veya tıklama, arkadaşlarından da isteme.** AdMob bunu geçersiz trafik sayar ve hesabı kapatabilir.

## 8. Güncelleme

`app.json` içinde `version` ve `versionCode`, `package.json` içinde `version` artır; 4. adımı yinele.

## Reklam ekranında değiştirmemen gerekenler

- "Bize destek olmak için reklam izle" gibi ifadeler AdMob'un ödüllü reklam kurallarında **yasaklı örnektir**. Bu yüzden ekran yalnızca ne izleneceğini ve karşılığında ne açılacağını söyler.
- Reklamı uygulamanın bir özelliğine koşul yapma; para veya puan gibi bir ödül verme.
- Sağlık ve beslenme kayıtlarını reklam için kullanma.

## Kaynaklar

- Ödüllü reklam kuralları: https://support.google.com/admob/answer/7313578
- Kapalı test şartı: https://support.google.com/googleplay/android-developer/answer/14151465
- Hedef API düzeyi: https://support.google.com/googleplay/android-developer/answer/11926878
- Sağlık uygulamaları beyanı: https://support.google.com/googleplay/android-developer/answer/14738291
- Görsel ölçüleri: https://support.google.com/googleplay/android-developer/answer/9866151
- app-ads.txt: https://support.google.com/admob/answer/14538460
