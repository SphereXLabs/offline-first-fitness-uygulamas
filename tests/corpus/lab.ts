/** Uydurma tahlil raporları: biçimler gerçekçidir, değerler ve kişiler uydurmadır. satır: ad → [değer, birim, referans|null] */
export interface LabCase { name: string; text: string; date: string | null; rows: Record<string, [number, string, string | null]> }
export const LABS: LabCase[] = [
  {
    name: 'Hastane raporu (sekmeli)',
    text: `ÖRNEK DEVLET HASTANESİ
Merkez Laboratuvarı
Hasta Adı: ......   Doğum Tarihi: 01.01.1990
Numune Alma Tarihi: 12.03.2026 08:41   Onay: 12.03.2026 13:10
Tetkik\tSonuç\tBirim\tReferans Aralığı
Glukoz (Açlık)\t92\tmg/dL\t74 - 106
Üre\t31\tmg/dL\t17 - 43
Kreatinin\t0,92\tmg/dL\t0,67 - 1,17
AST (SGOT)\t24\tU/L\t0 - 35
ALT (SGPT)\t52 H\tU/L\t0 - 45
Total Kolesterol\t188\tmg/dL\t< 200
LDL Kolesterol\t112\tmg/dL\t< 130
HDL Kolesterol\t48\tmg/dL\t> 40
Trigliserid\t140\tmg/dL\t< 150
TSH\t2,14\tmIU/L\t0,27 - 4,20
Serbest T4\t1,21\tng/dL\t0,93 - 1,70
Ferritin\t38,5\tng/mL\t30 - 400
Vitamin B12\t285\tpg/mL\t197 - 771
25-OH Vitamin D\t18,4 L\tng/mL\t30 - 100
HbA1c\t5,3\t%\t4,0 - 6,0`,
    date: '2026-03-12',
    rows: { 'Glukoz (açlık)': [92, 'mg/dL', '74 - 106'], Üre: [31, 'mg/dL', '17 - 43'], Kreatinin: [0.92, 'mg/dL', '0,67 - 1,17'], AST: [24, 'U/L', '0 - 35'], ALT: [52, 'U/L', '0 - 45'], 'Kolesterol (toplam)': [188, 'mg/dL', '< 200'], LDL: [112, 'mg/dL', '< 130'], HDL: [48, 'mg/dL', '> 40'], Trigliserid: [140, 'mg/dL', '< 150'], TSH: [2.14, 'mIU/L', '0,27 - 4,20'], 'Serbest T4': [1.21, 'ng/dL', '0,93 - 1,70'], Ferritin: [38.5, 'ng/mL', '30 - 400'], B12: [285, 'pg/mL', '197 - 771'], 'D Vitamini (25-OH)': [18.4, 'ng/mL', '30 - 100'], HbA1c: [5.3, '%', '4,0 - 6,0'] },
  },
  {
    name: 'Hemogram (PDF, tek boşluk)',
    text: `HEMOGRAM (Tam Kan Sayımı)
Tarih: 05/02/2026
WBC 6.82 10^3/uL 4.0 - 10.0
RBC 5.12 10^6/uL 4.5 - 5.9
HGB 15.1 g/dL 13.5 - 17.5
HCT 44.8 % 41 - 53
MCV 87.5 fL 80 - 100
MCH 29.5 pg 27 - 33
MCHC 33.7 g/dL 32 - 36
PLT 245 10^3/uL 150 - 400
RDW-CV 12.9 % 11.5 - 14.5`,
    date: '2026-02-05',
    rows: { 'Lökosit (WBC)': [6.82, '10³/µL', '4.0 - 10.0'], 'Eritrosit (RBC)': [5.12, '10⁶/µL', '4.5 - 5.9'], Hemoglobin: [15.1, 'g/dL', '13.5 - 17.5'], Hematokrit: [44.8, '%', '41 - 53'], MCV: [87.5, 'fL', '80 - 100'], MCH: [29.5, 'pg', '27 - 33'], MCHC: [33.7, 'g/dL', '32 - 36'], 'Trombosit (PLT)': [245, '10³/µL', '150 - 400'], RDW: [12.9, '%', '11.5 - 14.5'] },
  },
  {
    name: 'İngilizce rapor',
    text: `Sample Laboratory
Collected: 2026-01-20
Test Result Units Reference
Iron 85 ug/dL 59-158
Ferritin 120 ng/mL 30-400
Vitamin B12 412 pg/mL 200-900
Folate 9.8 ng/mL >4.0
Magnesium 2.05 mg/dL 1.6-2.6
Zinc 88 ug/dL 70-120
Testosterone, Total 512 ng/dL 249-836
Free Testosterone 11.2 pg/mL 8.7-25.1
CRP <0.5 mg/L 0-5
Uric Acid 5.6 mg/dL 3.4-7.0`,
    date: '2026-01-20',
    rows: { Demir: [85, 'µg/dL', '59-158'], Ferritin: [120, 'ng/mL', '30-400'], B12: [412, 'pg/mL', '200-900'], Folat: [9.8, 'ng/mL', '>4.0'], Magnezyum: [2.05, 'mg/dL', '1.6-2.6'], Çinko: [88, 'µg/dL', '70-120'], 'Testosteron (total)': [512, 'ng/dL', '249-836'], 'Testosteron (serbest)': [11.2, 'pg/mL', '8.7-25.1'], CRP: [0.5, 'mg/L', '0-5'], 'Ürik asit': [5.6, 'mg/dL', '3.4-7.0'] },
  },
  {
    name: 'e-Nabız benzeri, değer alt satırda',
    text: `Tahlil Sonuçlarım
10.04.2026
Ferritin
64,2 ng/mL
Referans: 21,8 - 274,6
D Vitamini
31 ng/mL
Referans: 30 - 80
Magnezyum
2,1 mg/dL
Referans: 1,6 - 2,6
Potasyum
4,4 mmol/L
Referans: 3,5 - 5,1`,
    date: '2026-04-10',
    rows: { Ferritin: [64.2, 'ng/mL', null], 'D Vitamini (25-OH)': [31, 'ng/mL', null], Magnezyum: [2.1, 'mg/dL', null], Potasyum: [4.4, 'mmol/L', null] },
  },
  {
    name: 'Elle yazılmış not',
    text: `3.5.2026 kan tahlilim
ferritin 55
b12 340
d vitamini 27,5
tsh 1.8
çinko 90
ast 22 alt 19`,
    date: '2026-05-03',
    rows: { Ferritin: [55, 'ng/mL', null], B12: [340, 'pg/mL', null], 'D Vitamini (25-OH)': [27.5, 'ng/mL', null], TSH: [1.8, 'mIU/L', null], Çinko: [90, 'µg/dL', null], AST: [22, 'U/L', null], ALT: [19, 'U/L', null] },
  },
  {
    name: 'Sonradan: özel laboratuvar, önceki sonuç sütunu ve işaretler',
    text: `ÖZEL ÖRNEK LAB.
İstem Tarihi : 18/06/2026
Doğum Tarihi : 02/02/1988
Test Adı\tSonuç\tÖnceki Sonuç\tBirim\tReferans
Açlık Kan Şekeri\t* 108\t101\tmg/dL\t(70-100)
İnsülin\t12,4\t10,8\tµIU/mL\t(2,6-24,9)
Total Testosteron\t6,21\t5,90\tng/mL\t(2,49-8,36)
Kortizol (Sabah)\t14,2\t-\tµg/dL\t(6,2-19,4)
Gama Glutamil Transferaz (GGT)\t19\t22\tU/L\t(<55)
Kreatin Kinaz (CK)\t310 ↑\t180\tU/L\t(39-308)
Trombosit\t231.000\t228.000\t/mm3\t(150.000-400.000)
Sodyum (Na)\t141\t140\tmmol/L\t(136-145)`,
    date: '2026-06-18',
    rows: { 'Glukoz (açlık)': [108, 'mg/dL', '70-100'], İnsülin: [12.4, 'µIU/mL', '2,6-24,9'], 'Testosteron (total)': [6.21, 'ng/mL', '2,49-8,36'], Kortizol: [14.2, 'µg/dL', '6,2-19,4'], GGT: [19, 'U/L', '<55'], CK: [310, 'U/L', '39-308'], 'Trombosit (PLT)': [231, '10³/µL', '150.000-400.000'], Sodyum: [141, 'mmol/L', '136-145'] },
  },
  {
    name: 'Fotoğraftan okunan gerçek ML Kit çıktısı (birimlerde harf hataları)',
    text: `ÖRNEK TIP LABORATUVARI
Doğum Tarihi: 04.05.1991
Numune Tarihi: 21.11.2026 09:12
Test\tSonuç\tBirim\tReferans
Glukoz\t88\tmgldL\t74 - 106
ALT\t27\tUIL\t0-41
TSH\t1,87\tmlU/L\t0,27 - 4,20
İnsülin\t8,2\tplU/mL\t2,6 - 24,9
Magnezyum\t2,08\tmg/dL.\t1,6-2,6
HDL Kolesterol\t51\tmgldL\t> 40
D Vitamini\t56\tnmolIL\t75 - 250`,
    date: '2026-11-21',
    rows: { 'Glukoz (açlık)': [88, 'mg/dL', '74 - 106'], ALT: [27, 'U/L', '0-41'], TSH: [1.87, 'mIU/L', '0,27 - 4,20'], İnsülin: [8.2, 'µIU/mL', '2,6 - 24,9'], Magnezyum: [2.08, 'mg/dL', '1,6-2,6'], HDL: [51, 'mg/dL', '> 40'], 'D Vitamini (25-OH)': [56, 'nmol/L', '75 - 250'] },
  },
];
