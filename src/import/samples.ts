import { byLang } from '@/i18n';
import type { ImportKind } from '@/db/repos/imports';

/** Kullanıcının içe aktarmayı kendi belgesi olmadan deneyebilmesi için uydurma örnekler. */
export const sampleText = (kind: ImportKind) =>
  ({
    workout: byLang({
      tr: `PAZARTESİ - Göğüs, Triceps
Bench press 4x8 80 kg 90 sn
İncline dumbbell press 3x10-12
Triceps pushdown 3x12 60 sn

ÇARŞAMBA - Sırt, Biceps
Lat pulldown 4x10
Barbell row 4x8 60 kg
Barbell curl 3x12

CUMA - Bacak, Omuz
Squat 4x6-8 100 kg 2 dk
Leg press 3x12
Lateral raise 4x15
Koşu bandı 15 dk`,
      en: `MONDAY - Chest, Triceps
Bench press 4x8 80 kg 90 sec
Incline dumbbell press 3x10-12
Triceps pushdown 3x12 60 sec

WEDNESDAY - Back, Biceps
Lat pulldown 4x10
Barbell row 4x8 60 kg
Barbell curl 3x12

FRIDAY - Legs, Shoulders
Squat 4x6-8 100 kg 2 min
Leg press 3x12
Lateral raise 4x15
Treadmill 15 min`,
      de: `MONTAG - Brust, Trizeps
Bankdrücken 4x8 80 kg 90 Sek
Schrägbankdrücken Kurzhanteln 3x10-12
Trizepsdrücken Kabel 3x12 60 Sek

MITTWOCH - Rücken, Bizeps
Latzug 4x10
Langhantelrudern 4x8 60 kg
Langhantelcurls 3x12

FREITAG - Beine, Schultern
Kniebeugen 4x6-8 100 kg 2 min
Beinpresse 3x12
Seitheben 4x15
Laufband 15 min`,
      fr: `LUNDI - Pectoraux, Triceps
Développé couché 4x8 80 kg 90 sec
Développé incliné haltères 3x10-12
Extension triceps poulie 3x12 60 sec

MERCREDI - Dos, Biceps
Tirage vertical 4x10
Rowing barre 4x8 60 kg
Curl barre 3x12

VENDREDI - Jambes, Épaules
Squat 4x6-8 100 kg 2 min
Presse à cuisses 3x12
Élévations latérales 4x15
Tapis de course 15 min`,
      es: `LUNES - Pecho, Tríceps
Press de banca 4x8 80 kg 90 seg
Press inclinado con mancuernas 3x10-12
Tríceps en polea 3x12 60 seg

MIÉRCOLES - Espalda, Bíceps
Jalón al pecho 4x10
Remo con barra 4x8 60 kg
Curl con barra 3x12

VIERNES - Piernas, Hombros
Sentadilla 4x6-8 100 kg 2 min
Prensa 3x12
Elevaciones laterales 4x15
Cinta de correr 15 min`,
      it: `LUNEDÌ - Petto, Tricipiti
Panca piana 4x8 80 kg 90 sec
Spinte manubri panca inclinata 3x10-12
Pushdown tricipiti 3x12 60 sec

MERCOLEDÌ - Schiena, Bicipiti
Lat machine 4x10
Rematore bilanciere 4x8 60 kg
Curl bilanciere 3x12

VENERDÌ - Gambe, Spalle
Squat 4x6-8 100 kg 2 min
Leg press 3x12
Alzate laterali 4x15
Tapis roulant 15 min`,
      pt: `SEGUNDA - Peito, Tríceps
Supino reto 4x8 80 kg 90 seg
Supino inclinado com halteres 3x10-12
Tríceps na polia 3x12 60 seg

QUARTA - Costas, Bíceps
Puxada frontal 4x10
Remada curvada 4x8 60 kg
Rosca direta 3x12

SEXTA - Pernas, Ombros
Agachamento 4x6-8 100 kg 2 min
Leg press 3x12
Elevação lateral 4x15
Esteira 15 min`,
    }),
    nutrition: byLang({
      tr: `Günlük: 2200 kcal, 160 g protein
Kahvaltı 08:00
3 yumurta
2 dilim tam buğday ekmeği
30 g beyaz peynir
Öğle 13:00
200 gr tavuk göğsü
5 yemek kaşığı bulgur pilavı
Ara öğün 16:30
1 muz, 10 badem
Akşam 19:30
200 g somon
200 g haşlanmış patates
1 kase yoğurt`,
      en: `Daily: 2200 kcal, 160 g protein
Breakfast 08:00
3 eggs
2 slices whole wheat bread
Lunch 13:00
200 g chicken breast
150 g brown rice
Snack 16:30
1 banana, 30 g almonds
Dinner 19:30
200 g salmon
200 g potatoes`,
      de: `Täglich: 2200 kcal, 160 g Eiweiß
Frühstück 08:00
3 Eier
2 Scheiben Vollkornbrot
Mittagessen 13:00
200 g Hähnchenbrust
150 g Naturreis
Snack 16:30
1 Banane, 30 g Mandeln
Abendessen 19:30
200 g Lachs
200 g Kartoffeln`,
      fr: `Par jour : 2200 kcal, 160 g de protéines
Petit-déjeuner 08:00
3 œufs
2 tranches de pain complet
Déjeuner 13:00
200 g de blanc de poulet
150 g de riz complet
Collation 16:30
1 banane, 30 g d'amandes
Dîner 19:30
200 g de saumon
200 g de pommes de terre`,
      es: `Al día: 2200 kcal, 160 g de proteína
Desayuno 08:00
3 huevos
2 rebanadas de pan integral
Almuerzo 13:00
200 g de pechuga de pollo
150 g de arroz integral
Merienda 16:30
1 plátano, 30 g de almendras
Cena 19:30
200 g de salmón
200 g de patatas`,
      it: `Al giorno: 2200 kcal, 160 g di proteine
Colazione 08:00
3 uova
2 fette di pane integrale
Pranzo 13:00
200 g di petto di pollo
150 g di riso integrale
Spuntino 16:30
1 banana, 30 g di mandorle
Cena 19:30
200 g di salmone
200 g di patate`,
      pt: `Por dia: 2200 kcal, 160 g de proteína
Café da manhã 08:00
3 ovos
2 fatias de pão integral
Almoço 13:00
200 g de peito de frango
150 g de arroz integral
Lanche 16:30
1 banana, 30 g de amêndoas
Jantar 19:30
200 g de salmão
200 g de batata`,
    }),
    lab: byLang({
      tr: `Örnek Laboratuvarı
Numune tarihi: 12.03.2026
Ferritin 38,5 ng/mL 30 - 400
Vitamin B12 285 pg/mL 197 - 771
25-OH Vitamin D 27,4 ng/mL 30 - 100
TSH 2,14 mIU/L 0,27 - 4,20
Magnezyum 2,05 mg/dL 1,6 - 2,6`,
      en: `Sample Laboratory
Collected: 2026-03-12
Ferritin 38.5 ng/mL 30 - 400
Vitamin B12 285 pg/mL 197 - 771
Vitamin D 25-OH 27.4 ng/mL 30 - 100
TSH 2.14 mIU/L 0.27 - 4.20
Magnesium 2.05 mg/dL 1.6 - 2.6`,
      de: `Musterlabor
Entnahmedatum: 12.03.2026
Ferritin 38,5 ng/mL 30 - 400
Vitamin B12 285 pg/mL 197 - 771
Vitamin D (25-OH) 27,4 ng/mL 30 - 100
TSH 2,14 mIU/L 0,27 - 4,20
Magnesium 2,05 mg/dL 1,6 - 2,6`,
      fr: `Laboratoire Exemple
Date de prélèvement : 12/03/2026
Ferritine 38,5 ng/mL 30 - 400
Vitamine B12 285 pg/mL 197 - 771
Vitamine D (25-OH) 27,4 ng/mL 30 - 100
TSH 2,14 mUI/L 0,27 - 4,20
Magnésium 2,05 mg/dL 1,6 - 2,6`,
      es: `Laboratorio de Ejemplo
Fecha de extracción: 12/03/2026
Ferritina 38,5 ng/mL 30 - 400
Vitamina B12 285 pg/mL 197 - 771
Vitamina D (25-OH) 27,4 ng/mL 30 - 100
TSH 2,14 mUI/L 0,27 - 4,20
Magnesio 2,05 mg/dL 1,6 - 2,6`,
      it: `Laboratorio di Esempio
Data del prelievo: 12/03/2026
Ferritina 38,5 ng/mL 30 - 400
Vitamina B12 285 pg/mL 197 - 771
Vitamina D (25-OH) 27,4 ng/mL 30 - 100
TSH 2,14 mUI/L 0,27 - 4,20
Magnesio 2,05 mg/dL 1,6 - 2,6`,
      pt: `Laboratório Exemplo
Data da coleta: 12/03/2026
Ferritina 38,5 ng/mL 30 - 400
Vitamina B12 285 pg/mL 197 - 771
Vitamina D (25-OH) 27,4 ng/mL 30 - 100
TSH 2,14 mUI/L 0,27 - 4,20
Magnésio 2,05 mg/dL 1,6 - 2,6`,
    }),
  })[kind];
