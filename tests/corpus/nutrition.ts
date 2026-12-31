export interface NutritionCase { name: string; text: string; target?: { kcal?: number; protein?: number; carbs?: number; fat?: number }; meals: [string, string | null, string[]][]; weekdays?: number[][] }
/** Elle yazılmış örnek listeler. Besin: "id:gram" veya yalnızca "id" (ev ölçüsü) */
export const NUTRITION: NutritionCase[] = [
  {
    name: 'Diyetisyen listesi',
    text: `BESLENME PROGRAMI
Günlük: 2200 kcal - 160 g protein

KAHVALTI (08:00)
- 3 adet yumurta
- 30 g beyaz peynir
- 5 adet zeytin
- 2 dilim tam buğday ekmeği
- Domates, salatalık

ARA ÖĞÜN
- 1 adet muz
- 10 adet çiğ badem

ÖĞLE
- 150 g ızgara tavuk göğsü
- 5 yemek kaşığı bulgur pilavı
- Mevsim salata

ARA ÖĞÜN
- 1 kase yoğurt
- 30 g yulaf

AKŞAM
- 200 g somon
- 1 porsiyon brokoli

Not: Günde 2,5-3 litre su için.`,
    target: { kcal: 2200, protein: 160 },
    meals: [['Kahvaltı', '08:00', ['egg', 'white_cheese:30', 'olives', 'bread_ww', 'tomato', 'cucumber']], ['Ara öğün', null, ['banana', 'almond']], ['Öğle', null, ['chicken_breast:150', 'bulgur_pilavi', 'mevsim_salata']], ['Ara öğün', null, ['yogurt', 'oats:30']], ['Akşam', null, ['salmon:200', 'broccoli']]],
  },
  {
    name: 'Tek satırda öğün',
    text: `Kahvaltı: 80 g yulaf, 1 ölçek whey, 1 muz
Öğle: 200 gr tavuk göğsü + 150 gr pirinç pilavı + salata
Antrenman öncesi: 1 muz ve 1 fincan kahve
Akşam: 180 gr biftek, 200 gr haşlanmış patates
Gece: 200 gr süzme yoğurt
Toplam: 2450 kcal, 185 g protein, 240 g karbonhidrat, 70 g yağ`,
    target: { kcal: 2450, protein: 185, carbs: 240, fat: 70 },
    meals: [['Kahvaltı', null, ['oats:80', 'whey', 'banana']], ['Öğle', null, ['chicken_breast:200', 'pirinc_pilavi:150', 'mevsim_salata']], ['Antrenman öncesi', null, ['banana', 'coffee']], ['Akşam', null, ['beef_steak:180', 'potato:200']], ['Gece', null, ['yogurt_strained:200']]],
  },
  {
    name: 'İngilizce',
    text: `Daily target: 2000 calories, 150g protein, 200g carbs, 60g fat
Breakfast (7:30)
- 4 egg whites
- 60 g oats
- 1 cup blueberries
Lunch (12:30)
- 150 g grilled chicken
- 100 g brown rice
- broccoli
Snack
- 1 apple
- 30 g almonds
Dinner (19:00)
- 200 g salmon
- 150 g sweet potato
- green salad`,
    target: { kcal: 2000, protein: 150, carbs: 200, fat: 60 },
    meals: [['Breakfast', '07:30', ['egg_white', 'oats:60', 'blueberry']], ['Lunch', '12:30', ['chicken_breast:150', 'rice_brown:100', 'broccoli']], ['Snack', null, ['apple', 'almond:30']], ['Dinner', '19:00', ['salmon:200', 'sweet_potato:150', 'mevsim_salata']]],
  },
  {
    name: 'Numaralı öğün, seçenekli',
    text: `1. Öğün
2 yumurta, 1 dilim peynir, 1 dilim ekmek
2. Öğün
1 kase mercimek çorbası
1 porsiyon ızgara köfte veya tavuk
1 kase cacık
3. Öğün
1 porsiyon etli kuru fasulye
4 yk pilav
Dikkat: Şekerli içeceklerden uzak dur`,
    meals: [['1. öğün', null, ['egg', 'white_cheese', 'bread']], ['2. öğün', null, ['mercimek_corbasi', 'kofte', 'cacik']], ['3. öğün', null, ['kuru_fasulye', 'pirinc_pilavi']]],
  },
  {
    name: 'Haftanın günleri',
    text: `PAZARTESİ
Kahvaltı: 2 yumurta, 1 dilim tam buğday ekmeği
Akşam: 1 porsiyon kuru fasulye, 1 kase yoğurt
SALI
Kahvaltı: 50 g yulaf, 1 su bardağı süt
Akşam: 150 g levrek, salata`,
    meals: [['Kahvaltı', null, ['egg', 'bread_ww']], ['Akşam', null, ['kuru_fasulye', 'yogurt']], ['Kahvaltı', null, ['oats:50', 'milk_whole']], ['Akşam', null, ['sea_bass:150', 'mevsim_salata']]],
    weekdays: [[0], [0], [1], [1]],
  },
  {
    name: 'Saatli liste (OCR sekmeli)',
    text: `Saat\tÖğün\tİçerik
09:00\tKahvaltı\t3 yumurta, 2 dilim ekmek, 30 g kaşar
13:00\tÖğle yemeği\t200 g tavuk but, 150 g makarna
16:30\tAra öğün\t1 elma, 20 g fındık
20:00\tAkşam yemeği\t150 g dana kıyma, 1 kase salata`,
    meals: [['Kahvaltı', '09:00', ['egg', 'bread', 'kasar:30']], ['Öğle yemeği', '13:00', ['chicken_thigh:200', 'pasta:150']], ['Ara öğün', '16:30', ['apple', 'hazelnut:20']], ['Akşam yemeği', '20:00', ['beef_ground:150', 'mevsim_salata']]],
  },
  {
    name: 'Sonradan: koç mesajı',
    text: `Selam! Yeni beslenmen:
Hedef kalori 1800, protein 140g, karb 170g, yağ 55g
Uyanınca: 1 bardak su
Kahvaltı 09.00
2 haşlanmış yumurta + 2 yumurta akı
1 dilim çavdar ekmeği
50 gr lor
Öğlen 13.30
150 gr hindi göğsü
100 gr haşlanmış nohut
yeşil salata (1 yk zeytinyağı)
Ara 17.00
1 protein shake (30 g whey)
1 elma
Akşam 20.30
200 gr levrek
200 gr kabak
Sorun olursa yaz`,
    target: { kcal: 1800, protein: 140, carbs: 170, fat: 55 },
    meals: [['Kahvaltı', '09:00', ['egg', 'egg_white', 'bread_rye', 'curd_cheese:50']], ['Öğlen', '13:30', ['turkey_breast:150', 'chickpeas:100', 'mevsim_salata', 'olive_oil']], ['Ara', '17:00', ['whey:30', 'apple']], ['Akşam', '20:30', ['sea_bass:200', 'zucchini:200']]],
  },
];
