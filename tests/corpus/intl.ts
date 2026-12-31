import type { ExtraLang } from '@/i18n';
import type { LabCase } from './lab';
import type { NutritionCase } from './nutrition';
import type { WorkoutCase } from './workout';

/** Beş yeni dilde elle yazılmış uydurma listeler; biçimler tests/corpus/*.ts ile aynıdır. */
export interface IntlCorpus { workouts: WorkoutCase[]; foods: [string, string, number | null][]; nutrition: NutritionCase[]; labs: LabCase[] }
const B = 'Barbell_Bench_Press_-_Medium_Grip';
const IB = 'Barbell_Incline_Bench_Press_-_Medium_Grip';
const ROPE = 'Triceps_Pushdown_-_Rope_Attachment';

export const INTL: Record<ExtraLang, IntlCorpus> = {
  de: {
    workouts: [{
      name: 'de WhatsApp',
      text: `Hallo, hier dein Trainingsplan 💪
MONTAG - BRUST / TRIZEPS
1. Bankdrücken 4x10
2. Schrägbankdrücken mit Kurzhanteln 3x12
3. Kabelzug Fliegende 3x15
4. Liegestütze 3xmax
5. Trizepsdrücken am Seil 4x12

MITTWOCH - RÜCKEN / BIZEPS
1. Latzug 4x10
2. Langhantelrudern 4x8
3. Einarmiges Kurzhantelrudern 3x12
4. Langhantelcurls 3x10
5. Hammercurls 3x12

FREITAG - BEINE / SCHULTERN
1. Kniebeugen 4x8
2. Beinpresse 4x12
3. Beinbeuger liegend 3x12
4. Schulterdrücken Kurzhanteln 4x10
5. Seitheben 4x15
Pause zwischen den Sätzen 60-90 Sek.`,
      expect: { days: ['Brust / Trizeps', 'Rücken / Bizeps', 'Beine / Schultern'], weekdays: [[0], [2], [4]], items: [
        [`${B} 4x10`, 'Incline_Dumbbell_Press 3x12', 'Cable_Crossover 3x15', 'Pushups 3xmax', `${ROPE} 4x12`],
        ['Wide-Grip_Lat_Pulldown 4x10', 'Bent_Over_Barbell_Row 4x8', 'One-Arm_Dumbbell_Row 3x12', 'Barbell_Curl 3x10', 'Hammer_Curls 3x12'],
        ['Barbell_Squat 4x8', 'Leg_Press 4x12', 'Lying_Leg_Curls 3x12', 'Dumbbell_Shoulder_Press 4x10', 'Side_Lateral_Raise 4x15']] },
    }, {
      name: 'de Tag 1, ausgeschrieben',
      text: `Tag 1: Oberkörper
Aufwärmen: Laufband 10 Minuten
Bankdrücken 4 Sätze x 6-8 Wiederholungen, Pause 2 min
Klimmzüge 3 Sätze à 8 Wdh
Butterfly 3 x 12-15 Wdh.
Bizepscurls Kurzhanteln 3x12 14 kg

Tag 2: Unterkörper
Kreuzheben 3 Sätze 5 Wdh 120 kg
Ausfallschritte 3x12
Beinstrecker 3x15 Pause 60 Sekunden
Wadenheben stehend 4x15
Unterarmstütz 3x45 Sek`,
      expect: { days: ['Tag 1: Oberkörper', 'Tag 2: Unterkörper'], items: [
        ['Running_Treadmill|Walking_Treadmill min=10', `${B} 4x6-8 r=120`, 'Pullups 3x8', 'Butterfly 3x12-15', 'Dumbbell_Bicep_Curl 3x12 w=14'],
        ['Barbell_Deadlift 3x5 w=120', 'Dumbbell_Lunges 3x12', 'Leg_Extensions 3x15 r=60', 'Standing_Calf_Raises 4x15', 'Plank 3x*']] },
    }],
    foods: [['250 g Hähnchenbrust', 'chicken_breast', 250], ['200g Reis gekocht', 'rice', 200], ['3 Eier', 'egg', null], ['2 Scheiben Vollkornbrot', 'bread_ww', null], ['100 g Haferflocken', 'oats', 100], ['1 EL Olivenöl', 'olive_oil', null], ['250 g Magerquark', 'curd_cheese', 250], ['1 Banane', 'banana', null], ['30 g Mandeln', 'almond', 30], ['200 g Kartoffeln', 'potato', 200], ['1 Glas Milch', 'milk_whole|milk_semi', null], ['150 g Lachs', 'salmon', 150], ['1 Apfel', 'apple', null], ['200 g Brokkoli', 'broccoli', 200], ['1 TL Honig', 'honey', null], ['300 ml fettarme Milch', 'milk_semi', 300], ['1 Dose Thunfisch', 'tuna', null], ['1 Messlöffel Whey', 'whey', null]],
    nutrition: [{
      name: 'de Ernährungsplan',
      text: `ERNÄHRUNGSPLAN
Täglich: 2200 kcal - 160 g Eiweiß

FRÜHSTÜCK (08:00)
- 3 Eier
- 2 Scheiben Vollkornbrot
- Tomate, Gurke

SNACK
- 1 Banane
- 30 g Mandeln

MITTAGESSEN
- 150 g Hähnchenbrust
- 200 g Kartoffeln

ABENDESSEN 19:30
- 200 g Lachs
- 200 g Brokkoli

Hinweis: 2,5-3 Liter Wasser pro Tag trinken.`,
      target: { kcal: 2200, protein: 160 },
      meals: [['Frühstück', '08:00', ['egg', 'bread_ww', 'tomato', 'cucumber']], ['Snack', null, ['banana', 'almond:30']], ['Mittagessen', null, ['chicken_breast:150', 'potato:200']], ['Abendessen', '19:30', ['salmon:200', 'broccoli:200']]],
    }],
    labs: [{
      name: 'de Laborbericht',
      text: `LABORBERICHT
Patient: ......   Geburtsdatum: 01.01.1990
Entnahmedatum: 12.03.2026 08:41   Befunddatum: 13.03.2026
Untersuchung\tErgebnis\tEinheit\tReferenzbereich
Leukozyten\t6,8\tTsd/µl\t4,0 - 10,0
Hämoglobin\t15,1\tg/dl\t13,5 - 17,5
Thrombozyten\t245\tTsd/µl\t150 - 400
Glukose nüchtern\t92\tmg/dl\t74 - 106
Kreatinin\t0,92\tmg/dl\t0,67 - 1,17
Gesamtcholesterin\t188\tmg/dl\t< 200
HDL-Cholesterin\t48\tmg/dl\t> 40
Triglyceride\t140\tmg/dl\t< 150
Ferritin\t38,5\tng/ml\t30 - 400
Vitamin B12\t285\tpg/ml\t197 - 771
TSH\t2,14\tmIU/l\t0,27 - 4,20`,
      date: '2026-03-12',
      rows: { 'Lökosit (WBC)': [6.8, 'Tsd/µL', '4,0 - 10,0'], Hemoglobin: [15.1, 'g/dL', '13,5 - 17,5'], 'Trombosit (PLT)': [245, 'Tsd/µL', '150 - 400'], 'Glukoz (açlık)': [92, 'mg/dL', '74 - 106'], Kreatinin: [0.92, 'mg/dL', '0,67 - 1,17'], 'Kolesterol (toplam)': [188, 'mg/dL', '< 200'], HDL: [48, 'mg/dL', '> 40'], Trigliserid: [140, 'mg/dL', '< 150'], Ferritin: [38.5, 'ng/mL', '30 - 400'], B12: [285, 'pg/mL', '197 - 771'], TSH: [2.14, 'mIU/L', '0,27 - 4,20'] },
    }],
  },
  fr: {
    workouts: [{
      name: 'fr WhatsApp',
      text: `Salut, voici ton programme 💪
LUNDI - PECTORAUX / TRICEPS
1. Développé couché 4x10
2. Développé incliné haltères 3x12
3. Écarté à la poulie 3x15
4. Pompes 3xmax
5. Extension triceps corde 4x12

MERCREDI - DOS / BICEPS
1. Tirage vertical 4x10
2. Rowing barre 4x8
3. Rowing haltère un bras 3x12
4. Curl barre 3x10
5. Curl marteau 3x12

VENDREDI - JAMBES / ÉPAULES
1. Squat 4x8
2. Presse à cuisses 4x12
3. Leg curl allongé 3x12
4. Développé épaules haltères 4x10
5. Élévations latérales 4x15
Repos entre les séries 60-90 sec`,
      expect: { days: ['Pectoraux / Triceps', 'Dos / Biceps', 'Jambes / Épaules'], weekdays: [[0], [2], [4]], items: [
        [`${B} 4x10`, 'Incline_Dumbbell_Press 3x12', 'Cable_Crossover 3x15', 'Pushups 3xmax', `${ROPE} 4x12`],
        ['Wide-Grip_Lat_Pulldown 4x10', 'Bent_Over_Barbell_Row 4x8', 'One-Arm_Dumbbell_Row 3x12', 'Barbell_Curl 3x10', 'Hammer_Curls 3x12'],
        ['Barbell_Squat 4x8', 'Leg_Press 4x12', 'Lying_Leg_Curls 3x12', 'Dumbbell_Shoulder_Press 4x10', 'Side_Lateral_Raise 4x15']] },
    }, {
      name: 'fr Jour 1, en toutes lettres',
      text: `Jour 1 : Haut du corps
Échauffement : tapis de course 10 minutes
Développé couché 4 séries de 6-8 répétitions, repos 2 min
Tractions 3 séries de 8 reps
Pec deck 3 x 12-15
Curl haltères 3x12 14 kg

Jour 2 : Bas du corps
Soulevé de terre 3 séries de 5 répétitions 120 kg
Fentes 3x12
Leg extension 3x15 repos 60 secondes
Mollets debout 4x15
Gainage 3x45 sec`,
      expect: { days: ['Jour 1 : Haut du corps', 'Jour 2 : Bas du corps'], items: [
        ['Running_Treadmill|Walking_Treadmill min=10', `${B} 4x6-8 r=120`, 'Pullups 3x8', 'Butterfly 3x12-15', 'Dumbbell_Bicep_Curl 3x12 w=14'],
        ['Barbell_Deadlift 3x5 w=120', 'Dumbbell_Lunges 3x12', 'Leg_Extensions 3x15 r=60', 'Standing_Calf_Raises 4x15', 'Plank 3x*']] },
    }],
    foods: [['250 g de blanc de poulet', 'chicken_breast', 250], ['200g de riz cuit', 'rice', 200], ['3 œufs', 'egg', null], ['2 tranches de pain complet', 'bread_ww', null], ["100 g de flocons d'avoine", 'oats', 100], ["1 c. à soupe d'huile d'olive", 'olive_oil', null], ['200 g de fromage blanc', 'curd_cheese', 200], ['1 banane', 'banana', null], ["30 g d'amandes", 'almond', 30], ['200 g de pommes de terre', 'potato', 200], ['1 verre de lait', 'milk_whole|milk_semi', null], ['150 g de saumon', 'salmon', 150], ['1 pomme', 'apple', null], ['200 g de brocoli', 'broccoli', 200], ['1 c. à café de miel', 'honey', null], ['300 ml de lait demi-écrémé', 'milk_semi', 300], ['1 boîte de thon', 'tuna', null], ['1 dose de whey', 'whey', null]],
    nutrition: [{
      name: 'fr plan alimentaire',
      text: `PLAN ALIMENTAIRE
Par jour : 2200 kcal - 160 g de protéines

PETIT-DÉJEUNER (8h00)
- 3 œufs
- 2 tranches de pain complet
- Tomate, concombre

COLLATION
- 1 banane
- 30 g d'amandes

DÉJEUNER
- 150 g de blanc de poulet
- 200 g de pommes de terre

DÎNER 19h30
- 200 g de saumon
- 200 g de brocoli

Remarque : boire 2,5-3 litres d'eau par jour.`,
      target: { kcal: 2200, protein: 160 },
      meals: [['Petit-déjeuner', '08:00', ['egg', 'bread_ww', 'tomato', 'cucumber']], ['Collation', null, ['banana', 'almond:30']], ['Déjeuner', null, ['chicken_breast:150', 'potato:200']], ['Dîner', '19:30', ['salmon:200', 'broccoli:200']]],
    }],
    labs: [{
      name: 'fr compte rendu',
      text: `LABORATOIRE D'ANALYSES MÉDICALES
Patient : ......   Né(e) le : 01/01/1990
Date de prélèvement : 12/03/2026 08:41   Édité le : 13/03/2026
Analyse\tRésultat\tUnité\tValeurs de référence
Leucocytes\t6,8\tG/L\t4,0 - 10,0
Hémoglobine\t15,1\tg/dL\t13,5 - 17,5
Plaquettes\t245\tG/L\t150 - 400
Glycémie à jeun\t92\tmg/dL\t74 - 106
Créatinine\t0,92\tmg/dL\t0,67 - 1,17
Cholestérol total\t188\tmg/dL\t< 200
Cholestérol HDL\t48\tmg/dL\t> 40
Triglycérides\t140\tmg/dL\t< 150
Ferritine\t38,5\tng/mL\t30 - 400
Vitamine B12\t285\tpg/mL\t197 - 771
TSH\t2,14\tmUI/L\t0,27 - 4,20`,
      date: '2026-03-12',
      rows: { 'Lökosit (WBC)': [6.8, 'G/L', '4,0 - 10,0'], Hemoglobin: [15.1, 'g/dL', '13,5 - 17,5'], 'Trombosit (PLT)': [245, 'G/L', '150 - 400'], 'Glukoz (açlık)': [92, 'mg/dL', '74 - 106'], Kreatinin: [0.92, 'mg/dL', '0,67 - 1,17'], 'Kolesterol (toplam)': [188, 'mg/dL', '< 200'], HDL: [48, 'mg/dL', '> 40'], Trigliserid: [140, 'mg/dL', '< 150'], Ferritin: [38.5, 'ng/mL', '30 - 400'], B12: [285, 'pg/mL', '197 - 771'], TSH: [2.14, 'mIU/L', '0,27 - 4,20'] },
    }],
  },
  es: {
    workouts: [{
      name: 'es WhatsApp',
      text: `Hola, aquí tienes tu rutina 💪
LUNES - PECHO / TRÍCEPS
1. Press de banca 4x10
2. Press inclinado con mancuernas 3x12
3. Cruce de poleas 3x15
4. Flexiones 3xmax
5. Tríceps con cuerda 4x12

MIÉRCOLES - ESPALDA / BÍCEPS
1. Jalón al pecho 4x10
2. Remo con barra 4x8
3. Remo con mancuerna a una mano 3x12
4. Curl con barra 3x10
5. Curl martillo 3x12

VIERNES - PIERNAS / HOMBROS
1. Sentadillas 4x8
2. Prensa de piernas 4x12
3. Curl femoral tumbado 3x12
4. Press de hombros con mancuernas 4x10
5. Elevaciones laterales 4x15
Descanso entre series 60-90 seg`,
      expect: { days: ['Pecho / Tríceps', 'Espalda / Bíceps', 'Piernas / Hombros'], weekdays: [[0], [2], [4]], items: [
        [`${B} 4x10`, 'Incline_Dumbbell_Press 3x12', 'Cable_Crossover 3x15', 'Pushups 3xmax', `${ROPE} 4x12`],
        ['Wide-Grip_Lat_Pulldown 4x10', 'Bent_Over_Barbell_Row 4x8', 'One-Arm_Dumbbell_Row 3x12', 'Barbell_Curl 3x10', 'Hammer_Curls 3x12'],
        ['Barbell_Squat 4x8', 'Leg_Press 4x12', 'Lying_Leg_Curls 3x12', 'Dumbbell_Shoulder_Press 4x10', 'Side_Lateral_Raise 4x15']] },
    }, {
      name: 'es Día 1, con palabras',
      text: `Día 1: Tren superior
Calentamiento: cinta 10 minutos
Press banca 4 series de 6-8 repeticiones, descanso 2 min
Dominadas 3 series x 8 reps
Contractora 3 x 12-15
Curl con mancuernas 3x12 14 kg

Día 2: Tren inferior
Peso muerto 3 series de 5 repeticiones 120 kg
Zancadas 3x12
Extensiones de cuádriceps 3x15 descanso 60 segundos
Gemelos de pie 4x15
Plancha 3x45 seg`,
      expect: { days: ['Día 1: Tren superior', 'Día 2: Tren inferior'], items: [
        ['Running_Treadmill|Walking_Treadmill min=10', `${B} 4x6-8 r=120`, 'Pullups 3x8', 'Butterfly 3x12-15', 'Dumbbell_Bicep_Curl 3x12 w=14'],
        ['Barbell_Deadlift 3x5 w=120', 'Dumbbell_Lunges 3x12', 'Leg_Extensions 3x15 r=60', 'Standing_Calf_Raises 4x15', 'Plank 3x*']] },
    }],
    foods: [['250 g de pechuga de pollo', 'chicken_breast', 250], ['200g de arroz cocido', 'rice', 200], ['3 huevos', 'egg', null], ['2 rebanadas de pan integral', 'bread_ww', null], ['100 g de avena', 'oats', 100], ['1 cucharada de aceite de oliva', 'olive_oil', null], ['200 g de queso fresco batido', 'curd_cheese', 200], ['1 plátano', 'banana', null], ['30 g de almendras', 'almond', 30], ['200 g de patatas', 'potato', 200], ['1 vaso de leche', 'milk_whole|milk_semi', null], ['150 g de salmón', 'salmon', 150], ['1 manzana', 'apple', null], ['200 g de brócoli', 'broccoli', 200], ['1 cucharadita de miel', 'honey', null], ['300 ml de leche semidesnatada', 'milk_semi', 300], ['1 lata de atún', 'tuna', null], ['1 cazo de proteína whey', 'whey', null]],
    nutrition: [{
      name: 'es plan',
      text: `PLAN DE ALIMENTACIÓN
Al día: 2200 kcal - 160 g de proteínas

DESAYUNO (08:00)
- 3 huevos
- 2 rebanadas de pan integral
- Tomate, pepino

MERIENDA
- 1 plátano
- 30 g de almendras

COMIDA
- 150 g de pechuga de pollo
- 200 g de patatas

CENA 19:30
- 200 g de salmón
- 200 g de brócoli

Nota: beber 2,5-3 litros de agua al día.`,
      target: { kcal: 2200, protein: 160 },
      meals: [['Desayuno', '08:00', ['egg', 'bread_ww', 'tomato', 'cucumber']], ['Merienda', null, ['banana', 'almond:30']], ['Comida', null, ['chicken_breast:150', 'potato:200']], ['Cena', '19:30', ['salmon:200', 'broccoli:200']]],
    }],
    labs: [{
      name: 'es informe',
      text: `INFORME DE LABORATORIO
Paciente: ......   Fecha de nacimiento: 01/01/1990
Fecha de extracción: 12/03/2026 08:41   Fecha de informe: 13/03/2026
Prueba\tResultado\tUnidades\tValores de referencia
Leucocitos\t6,8\t10^3/µL\t4,0 - 10,0
Hemoglobina\t15,1\tg/dL\t13,5 - 17,5
Plaquetas\t245\t10^3/µL\t150 - 400
Glucosa en ayunas\t92\tmg/dL\t74 - 106
Creatinina\t0,92\tmg/dL\t0,67 - 1,17
Colesterol total\t188\tmg/dL\t< 200
Colesterol HDL\t48\tmg/dL\t> 40
Triglicéridos\t140\tmg/dL\t< 150
Ferritina\t38,5\tng/mL\t30 - 400
Vitamina B12\t285\tpg/mL\t197 - 771
TSH\t2,14\tmUI/L\t0,27 - 4,20`,
      date: '2026-03-12',
      rows: { 'Lökosit (WBC)': [6.8, '10³/µL', '4,0 - 10,0'], Hemoglobin: [15.1, 'g/dL', '13,5 - 17,5'], 'Trombosit (PLT)': [245, '10³/µL', '150 - 400'], 'Glukoz (açlık)': [92, 'mg/dL', '74 - 106'], Kreatinin: [0.92, 'mg/dL', '0,67 - 1,17'], 'Kolesterol (toplam)': [188, 'mg/dL', '< 200'], HDL: [48, 'mg/dL', '> 40'], Trigliserid: [140, 'mg/dL', '< 150'], Ferritin: [38.5, 'ng/mL', '30 - 400'], B12: [285, 'pg/mL', '197 - 771'], TSH: [2.14, 'mIU/L', '0,27 - 4,20'] },
    }],
  },
  it: {
    workouts: [{
      name: 'it WhatsApp',
      text: `Ciao, ecco la tua scheda 💪
LUNEDÌ - PETTO / TRICIPITI
1. Panca piana 4x10
2. Spinte manubri su panca inclinata 3x12
3. Croci ai cavi 3x15
4. Piegamenti 3xmax
5. Pushdown con corda 4x12

MERCOLEDÌ - SCHIENA / BICIPITI
1. Lat machine 4x10
2. Rematore con bilanciere 4x8
3. Rematore con manubrio 3x12
4. Curl con bilanciere 3x10
5. Curl a martello 3x12

VENERDÌ - GAMBE / SPALLE
1. Squat 4x8
2. Leg press 4x12
3. Leg curl sdraiato 3x12
4. Lento avanti con manubri 4x10
5. Alzate laterali 4x15
Recupero tra le serie 60-90 sec`,
      expect: { days: ['Petto / Tricipiti', 'Schiena / Bicipiti', 'Gambe / Spalle'], weekdays: [[0], [2], [4]], items: [
        [`${B} 4x10`, 'Incline_Dumbbell_Press 3x12', 'Cable_Crossover 3x15', 'Pushups 3xmax', `${ROPE} 4x12`],
        ['Wide-Grip_Lat_Pulldown 4x10', 'Bent_Over_Barbell_Row 4x8', 'One-Arm_Dumbbell_Row 3x12', 'Barbell_Curl 3x10', 'Hammer_Curls 3x12'],
        ['Barbell_Squat 4x8', 'Leg_Press 4x12', 'Lying_Leg_Curls 3x12', 'Dumbbell_Shoulder_Press 4x10', 'Side_Lateral_Raise 4x15']] },
    }, {
      name: 'it Giorno 1, per esteso',
      text: `Giorno 1: Parte alta
Riscaldamento: tapis roulant 10 minuti
Panca piana 4 serie da 6-8 ripetizioni, recupero 2 min
Trazioni 3 serie x 8 rip
Pectoral machine 3 x 12-15
Curl con manubri 3x12 14 kg

Giorno 2: Parte bassa
Stacco da terra 3 serie da 5 ripetizioni 120 kg
Affondi 3x12
Leg extension 3x15 recupero 60 secondi
Calf in piedi 4x15
Plank 3x45 sec`,
      expect: { days: ['Giorno 1: Parte alta', 'Giorno 2: Parte bassa'], items: [
        ['Running_Treadmill|Walking_Treadmill min=10', `${B} 4x6-8 r=120`, 'Pullups 3x8', 'Butterfly 3x12-15', 'Dumbbell_Bicep_Curl 3x12 w=14'],
        ['Barbell_Deadlift 3x5 w=120', 'Dumbbell_Lunges 3x12', 'Leg_Extensions 3x15 r=60', 'Standing_Calf_Raises 4x15', 'Plank 3x*']] },
    }],
    foods: [['250 g di petto di pollo', 'chicken_breast', 250], ['200g di riso cotto', 'rice', 200], ['3 uova', 'egg', null], ['2 fette di pane integrale', 'bread_ww', null], ["100 g di fiocchi d'avena", 'oats', 100], ["1 cucchiaio d'olio d'oliva", 'olive_oil', null], ['200 g di fiocchi di latte', 'curd_cheese', 200], ['1 banana', 'banana', null], ['30 g di mandorle', 'almond', 30], ['200 g di patate', 'potato', 200], ['1 bicchiere di latte', 'milk_whole|milk_semi', null], ['150 g di salmone', 'salmon', 150], ['1 mela', 'apple', null], ['200 g di broccoli', 'broccoli', 200], ['1 cucchiaino di miele', 'honey', null], ['300 ml di latte parzialmente scremato', 'milk_semi', 300], ['1 scatoletta di tonno', 'tuna', null], ['1 misurino di whey', 'whey', null]],
    nutrition: [{
      name: 'it piano',
      text: `PIANO ALIMENTARE
Al giorno: 2200 kcal - 160 g di proteine

COLAZIONE (08:00)
- 3 uova
- 2 fette di pane integrale
- Pomodoro, cetriolo

SPUNTINO
- 1 banana
- 30 g di mandorle

PRANZO
- 150 g di petto di pollo
- 200 g di patate

CENA 19:30
- 200 g di salmone
- 200 g di broccoli

Nota: bere 2,5-3 litri di acqua al giorno.`,
      target: { kcal: 2200, protein: 160 },
      meals: [['Colazione', '08:00', ['egg', 'bread_ww', 'tomato', 'cucumber']], ['Spuntino', null, ['banana', 'almond:30']], ['Pranzo', null, ['chicken_breast:150', 'potato:200']], ['Cena', '19:30', ['salmon:200', 'broccoli:200']]],
    }],
    labs: [{
      name: 'it referto',
      text: `REFERTO DI LABORATORIO
Paziente: ......   Data di nascita: 01/01/1990
Data prelievo: 12/03/2026 08:41   Data referto: 13/03/2026
Esame\tRisultato\tUnità\tValori di riferimento
Leucociti\t6,8\t10^3/µL\t4,0 - 10,0
Emoglobina\t15,1\tg/dL\t13,5 - 17,5
Piastrine\t245\t10^3/µL\t150 - 400
Glicemia a digiuno\t92\tmg/dL\t74 - 106
Creatinina\t0,92\tmg/dL\t0,67 - 1,17
Colesterolo totale\t188\tmg/dL\t< 200
Colesterolo HDL\t48\tmg/dL\t> 40
Trigliceridi\t140\tmg/dL\t< 150
Ferritina\t38,5\tng/mL\t30 - 400
Vitamina B12\t285\tpg/mL\t197 - 771
TSH\t2,14\tmUI/L\t0,27 - 4,20`,
      date: '2026-03-12',
      rows: { 'Lökosit (WBC)': [6.8, '10³/µL', '4,0 - 10,0'], Hemoglobin: [15.1, 'g/dL', '13,5 - 17,5'], 'Trombosit (PLT)': [245, '10³/µL', '150 - 400'], 'Glukoz (açlık)': [92, 'mg/dL', '74 - 106'], Kreatinin: [0.92, 'mg/dL', '0,67 - 1,17'], 'Kolesterol (toplam)': [188, 'mg/dL', '< 200'], HDL: [48, 'mg/dL', '> 40'], Trigliserid: [140, 'mg/dL', '< 150'], Ferritin: [38.5, 'ng/mL', '30 - 400'], B12: [285, 'pg/mL', '197 - 771'], TSH: [2.14, 'mIU/L', '0,27 - 4,20'] },
    }],
  },
  pt: {
    workouts: [{
      name: 'pt WhatsApp',
      text: `Oi, segue seu treino 💪
SEGUNDA-FEIRA - PEITO / TRÍCEPS
1. Supino reto 4x10
2. Supino inclinado com halteres 3x12
3. Crossover 3x15
4. Flexão de braço 3xmax
5. Tríceps corda 4x12

QUARTA-FEIRA - COSTAS / BÍCEPS
1. Puxada frontal 4x10
2. Remada curvada 4x8
3. Remada unilateral com halter 3x12
4. Rosca direta 3x10
5. Rosca martelo 3x12

SEXTA-FEIRA - PERNAS / OMBROS
1. Agachamento livre 4x8
2. Leg press 4x12
3. Mesa flexora 3x12
4. Desenvolvimento com halteres 4x10
5. Elevação lateral 4x15
Descanso entre as séries 60-90 seg`,
      expect: { days: ['Peito / Tríceps', 'Costas / Bíceps', 'Pernas / Ombros'], weekdays: [[0], [2], [4]], items: [
        [`${B} 4x10`, 'Incline_Dumbbell_Press 3x12', 'Cable_Crossover 3x15', 'Pushups 3xmax', `${ROPE} 4x12`],
        ['Wide-Grip_Lat_Pulldown 4x10', 'Bent_Over_Barbell_Row 4x8', 'One-Arm_Dumbbell_Row 3x12', 'Barbell_Curl 3x10', 'Hammer_Curls 3x12'],
        ['Barbell_Squat 4x8', 'Leg_Press 4x12', 'Lying_Leg_Curls 3x12', 'Dumbbell_Shoulder_Press 4x10', 'Side_Lateral_Raise 4x15']] },
    }, {
      name: 'pt Dia 1, por extenso',
      text: `Dia 1: Membros superiores
Aquecimento: esteira 10 minutos
Supino reto 4 séries de 6-8 repetições, descanso 2 min
Barra fixa 3 séries x 8 reps
Peck deck 3 x 12-15
Rosca alternada com halteres 3x12 14 kg

Dia 2: Membros inferiores
Levantamento terra 3 séries de 5 repetições 120 kg
Afundo 3x12
Cadeira extensora 3x15 descanso 60 segundos
Panturrilha em pé 4x15
Prancha 3x45 seg`,
      expect: { days: ['Dia 1: Membros superiores', 'Dia 2: Membros inferiores'], items: [
        ['Running_Treadmill|Walking_Treadmill min=10', `${B} 4x6-8 r=120`, 'Pullups 3x8', 'Butterfly 3x12-15', 'Dumbbell_Bicep_Curl|Dumbbell_Alternate_Bicep_Curl 3x12 w=14'],
        ['Barbell_Deadlift 3x5 w=120', 'Dumbbell_Lunges 3x12', 'Leg_Extensions 3x15 r=60', 'Standing_Calf_Raises 4x15', 'Plank 3x*']] },
    }],
    foods: [['250 g de peito de frango', 'chicken_breast', 250], ['200g de arroz cozido', 'rice', 200], ['3 ovos', 'egg', null], ['2 fatias de pão integral', 'bread_ww', null], ['100 g de aveia', 'oats', 100], ['1 colher de sopa de azeite', 'olive_oil', null], ['200 g de queijo cottage', 'curd_cheese', 200], ['1 banana', 'banana', null], ['30 g de amêndoas', 'almond', 30], ['200 g de batata', 'potato', 200], ['1 copo de leite', 'milk_whole|milk_semi', null], ['150 g de salmão', 'salmon', 150], ['1 maçã', 'apple', null], ['200 g de brócolis', 'broccoli', 200], ['1 colher de chá de mel', 'honey', null], ['300 ml de leite semidesnatado', 'milk_semi', 300], ['1 lata de atum', 'tuna', null], ['1 scoop de whey', 'whey', null]],
    nutrition: [{
      name: 'pt plano',
      text: `PLANO ALIMENTAR
Por dia: 2200 kcal - 160 g de proteína

CAFÉ DA MANHÃ (08:00)
- 3 ovos
- 2 fatias de pão integral
- Tomate, pepino

LANCHE
- 1 banana
- 30 g de amêndoas

ALMOÇO
- 150 g de peito de frango
- 200 g de batata

JANTAR 19h30
- 200 g de salmão
- 200 g de brócolis

Observação: beber 2,5-3 litros de água por dia.`,
      target: { kcal: 2200, protein: 160 },
      meals: [['Café da manhã', '08:00', ['egg', 'bread_ww', 'tomato', 'cucumber']], ['Lanche', null, ['banana', 'almond:30']], ['Almoço', null, ['chicken_breast:150', 'potato:200']], ['Jantar', '19:30', ['salmon:200', 'broccoli:200']]],
    }],
    labs: [{
      name: 'pt laudo',
      text: `LAUDO LABORATORIAL
Paciente: ......   Data de nascimento: 01/01/1990
Data da coleta: 12/03/2026 08:41   Data do laudo: 13/03/2026
Exame\tResultado\tUnidade\tValores de referência
Leucócitos\t6,8\t10^3/µL\t4,0 - 10,0
Hemoglobina\t15,1\tg/dL\t13,5 - 17,5
Plaquetas\t245\t10^3/µL\t150 - 400
Glicose em jejum\t92\tmg/dL\t74 - 106
Creatinina\t0,92\tmg/dL\t0,67 - 1,17
Colesterol total\t188\tmg/dL\t< 200
Colesterol HDL\t48\tmg/dL\t> 40
Triglicerídeos\t140\tmg/dL\t< 150
Ferritina\t38,5\tng/mL\t30 - 400
Vitamina B12\t285\tpg/mL\t197 - 771
TSH\t2,14\tmUI/L\t0,27 - 4,20`,
      date: '2026-03-12',
      rows: { 'Lökosit (WBC)': [6.8, '10³/µL', '4,0 - 10,0'], Hemoglobin: [15.1, 'g/dL', '13,5 - 17,5'], 'Trombosit (PLT)': [245, '10³/µL', '150 - 400'], 'Glukoz (açlık)': [92, 'mg/dL', '74 - 106'], Kreatinin: [0.92, 'mg/dL', '0,67 - 1,17'], 'Kolesterol (toplam)': [188, 'mg/dL', '< 200'], HDL: [48, 'mg/dL', '> 40'], Trigliserid: [140, 'mg/dL', '< 150'], Ferritin: [38.5, 'ng/mL', '30 - 400'], B12: [285, 'pg/mL', '197 - 771'], TSH: [2.14, 'mIU/L', '0,27 - 4,20'] },
    }],
  },
};
