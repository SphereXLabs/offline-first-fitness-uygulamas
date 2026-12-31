import { t } from '@/i18n';

/** Uygulama içi kılavuz. "?" düğmeleri ve Kılavuz ekranı aynı metni kullanır. */
export type TopicId = 'home' | 'import' | 'programs' | 'workout' | 'exercises' | 'nutrition' | 'photo' | 'supplement' | 'progress' | 'lab' | 'data' | 'colors';
export interface Topic { id: TopicId; icon: string; title: string; intro: string; steps: string[]; go?: { label: string; href: string } }

export const guide = (): Topic[] => [
  {
    id: 'home', icon: 'home-variant', title: t('Ana ekran'), intro: t('Bugün ne yapacağını tek bakışta gösterir.'),
    steps: [
      t('Üstteki yuvarlaklar bu haftanın günleridir. Antrenman yaptığın gün yeşile döner.'),
      t('Altında bugünkü antrenmanın ve hareketleri yazar. "Antrenmanı başlat" ile doğrudan başlarsın.'),
      t('Beslenme kartı, yediklerini hedefinle karşılaştırır. Takviyelerini de buradan işaretlersin.'),
      t('Sağ üstteki dişli ayarları açar: dil, yedek, kılavuz.'),
    ],
    go: { label: t('Ana ekranı aç'), href: '/' },
  },
  {
    id: 'import', icon: 'file-import-outline', title: t('Liste içe aktarma'), intro: t('Antrenörünün, diyetisyeninin veya laboratuvarın verdiği listeyi elle yazmadan ekle.'),
    steps: [
      t('Program sekmesinde "Listemi içe aktar"a dokun.'),
      t('Listeyi yapıştır, fotoğrafını çek, galeriden seç ya da PDF\'ini aç. Okuma telefonunda yapılır, dosya hiçbir yere gönderilmez.'),
      t('Uygulama okuduğunu gösterir: günler, hareketler, set ve tekrarlar. Sarı işaretli satırlardan emin değildir; dokunup düzelt.'),
      t('"Kabul et ve kaydet" demeden hiçbir şey kaydedilmez. Kabul edince program hazırdır ve günlük antrenmanın ana ekranda görünür.'),
    ],
    go: { label: t('Liste içe aktar'), href: '/import' },
  },
  {
    id: 'programs', icon: 'clipboard-text-outline', title: t('Program'), intro: t('Program, hangi gün hangi hareketleri yapacağının planıdır.'),
    steps: [
      t('Hazır listen varsa içe aktar, yoksa "Yeni program" ile sıfırdan kur.'),
      t('Programı açıp bir gün seç, "Hareket ekle" ile kütüphaneden hareket koy. Yanındaki görsele dokununca hareket oynar.'),
      t('Harekete dokunup set, tekrar, hedef kilo ve dinlenme süresini ayarla.'),
      t('Güne haftanın günlerini bağlarsan ana ekran o gün o antrenmanı gösterir. Bağlamazsan günler sırayla döner.'),
      t('Birden fazla programın olabilir; ana ekran "Aktif" olanı izler.'),
    ],
    go: { label: t('Programları aç'), href: '/programs' },
  },
  {
    id: 'workout', icon: 'dumbbell', title: t('Antrenman'), intro: t('Salonda açık tutacağın ekran.'),
    steps: [
      t('Her satır bir settir. Kilo ve tekrarı yaz, sağdaki onay kutusuna dokun. Geçen seferki değerler hazır gelir.'),
      t('Seti onaylayınca dinlenme sayacı başlar. Telefonu kilitlesen de süre bitince bildirim gelir.'),
      t('RIR, sette tükenişe kaç tekrar kala bıraktığındır. 2 yazarsan "iki tekrar daha yapabilirdim" demektir. Boş bırakabilirsin.'),
      t('Hareket adının yanındaki görsele dokunursan nasıl yapıldığını görürsün; üç nokta not, dinlenme ve silme içindir.'),
      t('Bitince "Antrenmanı bitir"e dokun. Yalnızca onayladığın setler kaydedilir.'),
    ],
    go: { label: t('Antrenmanı aç'), href: '/workout' },
  },
  {
    id: 'exercises', icon: 'play-box-outline', title: t('Hareketler'), intro: t('900\'e yakın hareketin anlatımı telefonunda, internetsiz açılır.'),
    steps: [
      t('Türkçe veya İngilizce ara: "göğüs", "squat", "dambıl". Ev, Salon ve kas filtreleri listeyi daraltır.'),
      t('Küçük görsele dokununca hareket oynar. Görseli olmayan hareketlerde çalışan kaslar ve yazılı anlatım vardır.'),
      t('"MuscleWiki\'de Gör" düğmesi tarayıcıda daha ayrıntılı bir anlatım açar.'),
      t('Aradığını bulamazsan sağ üstteki artı ile kendi hareketini ekle.'),
    ],
    go: { label: t('Hareketleri aç'), href: '/exercises' },
  },
  {
    id: 'nutrition', icon: 'food-apple-outline', title: t('Beslenme'), intro: t('Yediğini yaz, kalori ve protein kendiliğinden hesaplansın.'),
    steps: [
      t('"Öğün ekle"ye dokunup yediğini yaz: "250 gr tavuk göğsü, 1 tabak pilav". Miktarı gram, adet, dilim, kaşık veya bardakla yazabilirsin.'),
      t('Gram yazmazsan ortalama bir porsiyon varsayılır ve ≈ ile gösterilir; istersen düzelt.'),
      t('"Düzen ve hedefler"den günlük kalori ve protein hedefini, öğün saatlerini belirle.'),
      t('Sık yediğin öğünü şablon olarak kaydet; sonra tek dokunuşla eklersin.'),
      t('Beslenme listeni içe aktardıysan öğünlerini buradan "yedim" diye işaretle.'),
    ],
    go: { label: t('Beslenmeyi aç'), href: '/nutrition?tab=meals' },
  },
  {
    id: 'photo', icon: 'camera-outline', title: t('Fotoğraftan öğün'), intro: t('Tabağının fotoğrafından yemeği tahmin eder.'),
    steps: [
      t('Beslenme sekmesinde "Fotoğraf"a dokun ve tabağı yukarıdan, aydınlıkta çek.'),
      t('Uygulama yemeğin ne olabileceğini sıralar. Tabakta olanları işaretle.'),
      t('Fotoğraftan gram ölçülemez: ortalama porsiyon yazılır, gerçek miktarı sen girersin.'),
      t('Kalori, karbonhidrat, protein ve yağ girdiğin grama göre hesaplanır.'),
    ],
    go: { label: t('Beslenmeyi aç'), href: '/nutrition?tab=meals' },
  },
  {
    id: 'supplement', icon: 'pill', title: t('Supplement'), intro: t('Kullandığın takviyeleri unutmaman için günlük liste.'),
    steps: [
      t('Beslenme sekmesinde Supplement\'e geç, "Takviye ekle"ye dokun.'),
      t('Adını, miktarını ve ne zaman aldığını seç. Günlük listende o başlık altında görünür.'),
      t('Aldığında işaretle. "Hatırlatıcılar"dan her zaman dilimi için bildirim açabilirsin.'),
      t('Aynı içerik iki üründe varsa bir not çıkar. Notu değiştirebilir veya gizleyebilirsin; bu bir sağlık tavsiyesi değildir.'),
    ],
    go: { label: t('Takviyeleri aç'), href: '/nutrition?tab=supplement' },
  },
  {
    id: 'progress', icon: 'chart-line', title: t('İlerleme'), intro: t('Kilon, ölçülerin, kan testlerin ve geçmiş antrenmanların.'),
    steps: [
      t('"Ölçüm ekle" ile kilonu veya çevre ölçülerini gir; grafik kendiliğinden oluşur.'),
      t('Grafiğe dokunup kaydırarak o günkü değeri görürsün.'),
      t('Antrenman bölümünde bitirdiğin antrenmanları set set açabilirsin.'),
    ],
    go: { label: t('İlerlemeyi aç'), href: '/progress' },
  },
  {
    id: 'lab', icon: 'test-tube', title: t('Kan testi'), intro: t('Tahlil sonuçlarını sakla ve tarihlere göre karşılaştır.'),
    steps: [
      t('"Raporu içe aktar" ile PDF\'i veya fotoğrafı seç. Değer, birim ve referans aralığı okunur.'),
      t('Okunanları raporunla karşılaştır, gerekiyorsa düzelt ve kabul et.'),
      t('İki testin olunca "Testleri karşılaştır" ile farkları yan yana görürsün.'),
      t('Uygulama sonuçları yorumlamaz; bunun için doktoruna danış.'),
    ],
    go: { label: t('Kan testlerini aç'), href: '/progress?tab=lab' },
  },
  {
    id: 'data', icon: 'shield-lock-outline', title: t('Verilerin ve yedek'), intro: t('Kayıtların yalnızca bu telefonda durur. Hesap yok, sunucu yok.'),
    steps: [
      t('Uygulamayı silersen veya telefon bozulursa kayıtlar da gider. Ara sıra Ayarlar\'dan yedek al.'),
      t('Yedek tek bir dosyadır; istediğin yere kaydet veya kendine gönder. İçinde kan testlerin de vardır.'),
      t('Yeni telefonda uygulamayı kurup "Yedekten geri yükle" ile kaldığın yerden devam et.'),
      t('İçe aktardığın fotoğraf ve PDF\'ler saklanmaz; yalnızca okunan metin kalır.'),
    ],
    go: { label: t('Ayarları aç'), href: '/settings' },
  },
  {
    id: 'colors', icon: 'palette-outline', title: t('Uygulama rengi ve reklam'), intro: t('Uygulamada kendiliğinden çıkan reklam yoktur. İstersen bir reklam izleyip yeni renkler açarsın.'),
    steps: [
      t('Ayarlar\'da "Uygulama rengi"ne dokun. Sarı her zaman açıktır.'),
      t('"Reklamı izle"ye basarsan tam ekran bir reklam açılır. Sonuna kadar izleyince dört renk 7 gün açık kalır.'),
      t('Birden fazla izlersen süre eklenir, en çok 30 gün birikir. Süre bitince renk sarıya döner, kayıtların etkilenmez.'),
      t('Reklam yalnızca bu düğmeyle istenir. Kayıtların reklam ağıyla paylaşılmaz.'),
    ],
    go: { label: t('Renkleri aç'), href: '/colors' },
  },
];
