# Play Console formları: hazır yanıtlar

Yanıtlar uygulamanın 1.2.0 sürümüne göre yazıldı. Formların doğruluğundan hesap sahibi sorumludur; göndermeden önce kendin de oku. Menü adları değişmiş olabilir.

## Uygulama içeriği

| Form | Yanıt |
|---|---|
| Gizlilik politikası | `release.config.json` içindeki `privacyPolicyUrl` |
| Reklamlar | **Evet, uygulamam reklam içeriyor** (isteğe bağlı olsa da) |
| Uygulama erişimi | Bütün işlevler özel erişim olmadan kullanılabilir (hesap yok) |
| Hedef kitle | **18 yaş ve üzeri**. Çocuklara yönelik değil |
| Haber uygulaması / Kamu kurumu | Hayır |
| Finansal özellikler | Yok |
| Reklam kimliği | **Hayır, kullanmıyor.** `AD_ID` izni uygulamadan çıkarıldı |

## Sağlık uygulamaları beyanı

Bu formu herkes doldurur. Seçilecekler:
- Sağlık ve fitness: **Etkinlik ve fitness**, **Beslenme ve kilo yönetimi**
- Kan testi arşivi için, listede varsa **sağlık kayıtlarını saklama / kişisel sağlık kaydı** benzeri seçenek
- Tıbbi cihaz, tanı, klinik karar desteği, insan denekli araştırma: **hiçbiri**
- Health Connect: **kullanılmıyor**

Kan testi bölümünü gizleme. İnceleyen kişi uygulamada görür; beyan ile uygulama aynı olmalı.

## Veri güvenliği

- Kullanıcı verisi toplanıyor veya paylaşılıyor mu? **Evet** (yalnızca reklam SDK'sı nedeniyle)
- Aktarımda şifreleniyor mu? **Evet**
- Hesap oluşturma: **yok**

Telefonda işlenip dışarı çıkmayan veri "toplanan" sayılmaz. Bu yüzden sağlık, fitness, fotoğraf ve dosya türleri **işaretlenmez**. Aşağıdakiler reklam SDK'sı için işaretlenir; hepsi **toplanıyor ve paylaşılıyor**, **isteğe bağlı** (kullanıcı reklam izlemezse gerçekleşmez):

| Veri türü | Neden | Amaç |
|---|---|---|
| Konum › Yaklaşık konum | IP adresinden tahmin edilebilir | Reklam, Analiz, Sahteciliği önleme |
| Uygulama etkinliği › Uygulama etkileşimleri | Reklama dokunma, izleme | Reklam, Analiz, Sahteciliği önleme |
| Uygulama bilgisi ve performansı › Tanılama | Yükleme süresi, hata | Reklam, Analiz, Sahteciliği önleme |
| Cihaz veya diğer kimlikler | Uygulama kümesi kimliği (AD_ID yok) | Reklam, Analiz, Sahteciliği önleme |

Göndermeden önce Google'ın güncel listesiyle karşılaştır: https://developers.google.com/admob/android/privacy/play-data-disclosure

## İçerik derecelendirmesi

Kategori: **Diğer uygulama türleri / Yardımcı program**. Şiddet, cinsellik, küfür, kumar, kullanıcılar arası iletişim, konum paylaşımı, dijital satın alma: hepsi **Hayır**. Madde kullanımı sorusunda, takviye takibinin yasal gıda takviyeleri olduğunu dikkate al: **Hayır**.

## Mağaza ayarları

Uygulama · Kategori **Sağlık ve Fitness** · Ücretsiz · Uygulama içi satın alma yok
