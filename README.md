# Antrenman Defteri

Çevrimdışı öncelikli antrenman, beslenme, supplement ve kan testi defteri (Android). Üyelik ve sunucu yok; veriler cihazdaki SQLite'ta durur. Arayüz yedi dilde: Türkçe, İngilizce, Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce (Brezilya).

**Teknoloji:** Expo SDK 58 · React Native · TypeScript · expo-router · expo-sqlite

## Çalıştırma

```bash
npm install
npm run android      # Android Studio/SDK gerekir; geliştirme sürümünü derleyip kurar
npm run web          # yalnızca hızlı önizleme (bildirim, fotoğraf ve PDF okuma yok)
npm run check        # tip denetimi + testler
npm run bench        # okuma doğruluğu + süreler (bench-report.txt)
```

Play Store paketi (AAB) ve yayın adımları: `yayin/REHBER.md`.

## Klasörler

```
assets/data/                 hareketler, altı dilde anlatımlar, besin tablosu, yemek etiketleri
assets/media/                hareket videoları (wger) ve çizimleri (Everkinetic); lisans: LICENSE.md
modules/local-reader/        Android modülü: yazı okuma (ML Kit), PDF (PdfBox), yemek tanıma (ONNX)
src/app/                     ekranlar (expo-router): (tabs) = 5 ana sekme, diğerleri detay ekranları
src/components/              ortak arayüz, alt sayfa, grafik, kas haritası
src/db/database.ts           yazma kuyruğu + transaction + canlı sorgu bildirimi
src/db/schema.ts             migration listesi (yayınlanmış madde değiştirilmez, sona eklenir)
src/db/repos/                modül başına sorgular
src/domain/                  etiketler, besin hesabı, hareket eşleştirme, kılavuz metni, tarih/sayı yardımcıları
src/import/                  metin → antrenman programı / beslenme listesi / tahlil ayrıştırıcıları
src/i18n/                    t() ve altı sözlük (anahtar = Türkçe metin)
src/services/                kütüphane eşitleme, yedek, bildirim, dinlenme sayacı, MuscleWiki linki
tests/                       gerçek SQLite (node:sqlite) üzerinde testler; corpus/ = örnek listeler
scripts/                     assets/data dosyalarını üreten betikler, yayın ve manifest denetimi
yayin/                       Play Store rehberi, mağaza metinleri, görseller, gizlilik sayfası, form yanıtları
```

## İçe aktarma

Yapıştırılan metin, fotoğraf veya PDF **cihazda** metne çevrilir (`services/pickDocument.ts`), türü tahmin
edilir, `src/import/` altındaki kural tabanlı ayrıştırıcılardan geçer ve kullanıcı onaylayınca kaydedilir.
Emin olunmayan satırlar işaretlenir. Belgenin kendisi değil, okunan metin saklanır (`import_doc`).

Bir liste yanlış okunuyorsa: metni `tests/corpus/` altına beklenen sonucuyla ekle, `npm test` ile gör, düzelt.

Yemek fotoğrafı: SigLIP 2'nin görüntü bölümü (63 MB, ONNX) fotoğrafı vektöre çevirir; önceden hesaplanmış
yemek etiketleriyle (`food-labels.json`) karşılaştırılır. Porsiyon **ölçülmez**; gramı kullanıcı girer.

## Dil

Metinler `t('Türkçe metin')` ile yazılır; çevirileri `src/i18n/<dil>.ts`. Eksik çeviri veya t() dışında kalmış
Türkçe metin `tests/i18n.test.ts`'i düşürür. Modül düzeyindeki sabitlerde t() doğrudan çağrılmaz, getter kullanılır.

- Hareket ve besin adları: `src/domain/exerciseNamesIntl.ts`, `foodNames.ts`; listelerde geçen yazılışlar: `exerciseWords.ts`, `foodWords.ts`, `src/import/words.ts`. Türkçe ve İngilizce listeler her dilde okunur, öteki dillerin sözcükleri yalnızca uygulama o dildeyken etkindir ("con", "mit" gibi kısa sözcükler karışmasın diye).
- Hareket anlatımları: 76 hareket elle (`scripts/instructions_manual.<dil>.txt`), kalanı `scripts/translate_instructions.py` + `instructions_fix.py` + `build_instructions_intl.py` ile üretilir ve "otomatik çeviri" diye işaretlenir.
- Yeni dil eklerken `tests/i18n.test.ts`, `tests/intl.test.ts` ve `tests/intlSafety.test.ts` eksikleri gösterir.

## Şema

```
program 1─n program_day 1─n program_block n─1 exercise
workout 1─n workout_item 1─n workout_set        (workout_item n─1 exercise)
meal_template 1─n meal_log                      nutrition_target (geçerlilik tarihiyle)
supplement 1─n supplement_timing / supplement_ingredient / supplement_log      overlap_note
meal_plan 1─n meal_plan_item 1─n meal_log       food (kullanıcının besinleri)      import_doc
body_entry                                      lab_test n─n lab_marker (lab_result)
setting (anahtar → JSON)
```

- `program_day.weekdays` doluysa ana ekran takvime göre, boşsa günleri sırayla gösterir.
- Öğünün besinleri 100 g değerleriyle birlikte kopyalanır; besin tablosu değişse de eski kayıt değişmez.
- Antrenman başlarken program **kopyalanır**; programı değiştirmek veya silmek geçmişi bozmaz.
- Kütüphane güncellemesi; Ev/Salon etiketini, favoriyi, sabitlenen linki ve özel hareketleri korur.
- Geri yükleme mevcut verinin yerine geçer ve tek transaction'dır: dosya bozuksa hiçbir şey değişmez.

## Telif

| İçerik | Lisans |
|---|---|
| Hareket metinleri: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) JSON | The Unlicense |
| Kas haritası: react-native-body-highlighter | MIT |
| Barlow Condensed | SIL OFL 1.1 |
| Hareket videoları: [wger](https://wger.de) (Goulart), küçültüldü | CC BY-SA 4.0 |
| Hareket çizimleri: [Everkinetic](https://github.com/everkinetic/data), renkleri uyarlandı | CC BY-SA 4.0 |
| Besin değerleri: USDA FoodData Central; Türk yemekleri tariflerden hesaplandı | CC0 |
| Yemek tanıma: SigLIP 2 · TurkishFoods-25 örnekleri | Apache-2.0 |
| ONNX Runtime | MIT |
| PdfBox-Android | Apache-2.0 |
| Yazı okuma: ML Kit | [Google ML Kit şartları](https://developers.google.com/ml-kit/terms) |
| Anlatım çevirisi: OPUS-MT ile makine çevirisi, sık hareketler elle | CC BY 4.0 / Apache-2.0 (modele göre) |

CC BY-SA içerik (`assets/media/`) değiştirilip dağıtılırsa aynı lisansla ve kaynak gösterilerek dağıtılmalıdır;
bu şart uygulamanın koduna uzanmaz. Kaynak satırı her gösterimin altında ve Ayarlar › Hakkında'da görünür.

**free-exercise-db fotoğrafları kullanılmaz.** Projenin kendi README'si görsellerin public domain
varsayılmamasını ve ticari kullanımdan önce hak sahipliğinin incelenmesini söylüyor
([issue #13](https://github.com/yuhonas/free-exercise-db/issues/13)).

MuscleWiki içeriği gömülmez. Düğme, varsayılan olarak tarayıcıda `site:musclewiki.com <hareket>` araması
açar; kullanıcı bulduğu sayfayı harekete sabitleyebilir.

## Güvenlik ve gizlilik

- `tests/security.test.ts`: SQL enjeksiyonu, kurcalanmış yedek, uzaktan gelen bozuk liste, okuyucuyu kilitlemeye çalışan metinler, rastgele girdi, beklenmeyen ağ çağrısı ve günlük kaydı.
- Metin okuyuculara giren her şey `tame()` süzgecinden geçer (`src/import/common.ts`). Yeni okuyucu yazarken atlama.
- Yedekteki her değer şemadaki türüyle karşılaştırılır; tek hata bütün geri yüklemeyi iptal eder. MuscleWiki dışındaki adresler silinir.
- Yerel modül yalnızca uygulamanın geçici klasöründeki dosyaları okur. Geçici kopyalar açılışta silinir (`src/services/tempFiles.ts`).
- `npm run check-release`: derlenmiş manifestte izinler, dışa açık bileşenler ve ölçüm göndericileri. ML Kit, ONNX Runtime veya AdMob yükseltilince çalıştır; ilk ikisinin göndericileri `modules/local-reader/android/src/main/AndroidManifest.xml` içinde kaldırılır.
- `allowBackup: false`: sağlık notları Google'ın otomatik bulut yedeğine gitmez.
- `npm audit` uyarıları: `css-select`/`css-what`/`domutils`, react-native-svg'nin kullanılmayan CSS girişindedir ve uygulama paketine girmez; `minimatch` yalnızca Expo derleme aracındadır. Düzeltilmiş sürümler bu paketlerle uyumlu yayınlanınca yükselt.

## İsteğe bağlı reklam

Tek reklam `src/app/colors.tsx` ekranındadır: kullanıcı isterse ödüllü reklam izler, dört vurgu rengi 7 gün açılır. SDK yalnızca `src/services/ads.ts` içinden, düğmeye basılınca yüklenir. Kimlikler `release.config.json` içindedir; mağaza dışı derlemeler her zaman Google'ın test reklamını kullanır (`app.config.js`).

## Play Store

Adımlar, mağaza metinleri, görseller ve form yanıtları `yayin/` klasöründedir; `yayin/REHBER.md` ile başla.

- Kesin alarm izni istenmez. Android pil tasarrufundayken arka plandaki bildirimler gecikebilir; antrenman ekranı açıkken sayaç kesindir.
