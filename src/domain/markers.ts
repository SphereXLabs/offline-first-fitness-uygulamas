import { extraLang, getLang } from '@/i18n';
import { markerNames } from './markerNames';

/**
 * Kan tahlili satır adları. İlk ad, kayıtta kullanılan addır (lab_marker.name); diğerleri raporlardaki yazılışlar.
 * Yalnızca satırı tanımak içindir: aralık, yorum veya öneri içermez.
 */
export const MARKERS: { name: string; en: string; unit: string; alias: string }[] = [
  { name: 'Ferritin', en: 'Ferritin', unit: 'ng/mL', alias: 'ferritin' },
  { name: 'D Vitamini (25-OH)', en: 'Vitamin D (25-OH)', unit: 'ng/mL', alias: '25 oh vitamin d|25 hidroksi vitamin d|25 hydroxy vitamin d|25 oh d vitamini|d vitamini|vitamin d|d vit|vitamin d3|25 hidroksivitamin d|25 oh d3|d3 vitamini|vitamin d 25 oh|vitamin d total|vit d|25 oh d' },
  { name: 'B12', en: 'Vitamin B12', unit: 'pg/mL', alias: 'b12|vitamin b12|b12 vitamini|vit b12|kobalamin|cobalamin' },
  { name: 'Çinko', en: 'Zinc', unit: 'µg/dL', alias: 'cinko|zinc|zn|serum cinko' },
  { name: 'Magnezyum', en: 'Magnesium', unit: 'mg/dL', alias: 'magnezyum|magnesium|mg' },
  { name: 'TSH', en: 'TSH', unit: 'mIU/L', alias: 'tsh|tirotropin|tiroid stimulan hormon|thyroid stimulating hormone' },
  { name: 'HbA1c', en: 'HbA1c', unit: '%', alias: 'hba1c|hb a1c|glikozile hemoglobin|a1c|glycated hemoglobin|glikolize hemoglobin|hemoglobin a1c' },
  { name: 'AST', en: 'AST', unit: 'U/L', alias: 'ast|sgot|aspartat transaminaz|aspartat aminotransferaz|aspartate aminotransferase' },
  { name: 'ALT', en: 'ALT', unit: 'U/L', alias: 'alt|sgpt|alanin aminotransferaz|alanin transaminaz|alanine aminotransferase' },
  { name: 'Glukoz (açlık)', en: 'Glucose (fasting)', unit: 'mg/dL', alias: 'glukoz|glucose|aclik kan sekeri|aks|glikoz|aclik glukoz|glukoz aclik|fasting glucose|kan sekeri' },
  { name: 'İnsülin', en: 'Insulin', unit: 'µIU/mL', alias: 'insulin|aclik insulini|insulin aclik' },
  { name: 'HOMA-IR', en: 'HOMA-IR', unit: '', alias: 'homa ir|homa|insulin direnci' },
  { name: 'Kolesterol (toplam)', en: 'Total cholesterol', unit: 'mg/dL', alias: 'kolesterol|total kolesterol|cholesterol|total cholesterol|kolesterol total|toplam kolesterol|cholesterol total' },
  { name: 'LDL', en: 'LDL', unit: 'mg/dL', alias: 'ldl|ldl kolesterol|ldl cholesterol|ldl kolesterol direkt|ldl c' },
  { name: 'HDL', en: 'HDL', unit: 'mg/dL', alias: 'hdl|hdl kolesterol|hdl cholesterol|hdl c' },
  { name: 'Trigliserid', en: 'Triglycerides', unit: 'mg/dL', alias: 'trigliserid|triglyceride|trigliserit' },
  { name: 'Üre', en: 'Urea', unit: 'mg/dL', alias: 'ure|urea' },
  { name: 'BUN', en: 'BUN', unit: 'mg/dL', alias: 'bun|kan ure azotu' },
  { name: 'Kreatinin', en: 'Creatinine', unit: 'mg/dL', alias: 'kreatinin|creatinine|kreatinin serum' },
  { name: 'eGFR', en: 'eGFR', unit: 'mL/dk/1.73 m²', alias: 'egfr|gfr|tahmini gfr|glomeruler filtrasyon hizi' },
  { name: 'Ürik asit', en: 'Uric acid', unit: 'mg/dL', alias: 'urik asit|uric acid' },
  { name: 'GGT', en: 'GGT', unit: 'U/L', alias: 'ggt|gama glutamil transferaz|gamma gt|gamma glutamyl transferase' },
  { name: 'ALP', en: 'ALP', unit: 'U/L', alias: 'alp|alkalen fosfataz|alkaline phosphatase' },
  { name: 'LDH', en: 'LDH', unit: 'U/L', alias: 'ldh|laktat dehidrogenaz' },
  { name: 'CK', en: 'CK', unit: 'U/L', alias: 'ck|kreatin kinaz|creatine kinase|cpk' },
  { name: 'Bilirubin (total)', en: 'Bilirubin (total)', unit: 'mg/dL', alias: 'bilirubin|total bilirubin|bilirubin total' },
  { name: 'Bilirubin (direkt)', en: 'Bilirubin (direct)', unit: 'mg/dL', alias: 'direkt bilirubin|bilirubin direkt|direct bilirubin' },
  { name: 'Albümin', en: 'Albumin', unit: 'g/dL', alias: 'albumin' },
  { name: 'Total protein', en: 'Total protein', unit: 'g/dL', alias: 'total protein|protein total' },
  { name: 'Demir', en: 'Iron', unit: 'µg/dL', alias: 'demir|iron|serum demiri|fe|demir serum' },
  { name: 'Demir bağlama', en: 'Iron-binding capacity', unit: 'µg/dL', alias: 'demir baglama kapasitesi|total demir baglama kapasitesi|tibc|uibc|demir baglama|serbest demir baglama kapasitesi' },
  { name: 'Transferrin satürasyonu', en: 'Transferrin saturation', unit: '%', alias: 'transferrin saturasyonu|transferrin saturation' },
  { name: 'Folat', en: 'Folate', unit: 'ng/mL', alias: 'folat|folik asit|folate|folic acid' },
  { name: 'Kalsiyum', en: 'Calcium', unit: 'mg/dL', alias: 'kalsiyum|calcium|ca' },
  { name: 'Sodyum', en: 'Sodium', unit: 'mmol/L', alias: 'sodyum|sodium|na' },
  { name: 'Potasyum', en: 'Potassium', unit: 'mmol/L', alias: 'potasyum|potassium|k' },
  { name: 'Klor', en: 'Chloride', unit: 'mmol/L', alias: 'klor|chloride|cl' },
  { name: 'Fosfor', en: 'Phosphorus', unit: 'mg/dL', alias: 'fosfor|phosphorus|phosphate' },
  { name: 'CRP', en: 'CRP', unit: 'mg/L', alias: 'crp|c reaktif protein|c reactive protein|hs crp|crp turbidimetrik' },
  { name: 'Sedimantasyon', en: 'ESR', unit: 'mm/saat', alias: 'sedimantasyon|sedim|esr|eritrosit sedimantasyon hizi' },
  { name: 'Serbest T3', en: 'Free T3', unit: 'pg/mL', alias: 'serbest t3|ft3|free t3|st3' },
  { name: 'Serbest T4', en: 'Free T4', unit: 'ng/dL', alias: 'serbest t4|ft4|free t4|st4' },
  { name: 'Anti-TPO', en: 'Anti-TPO', unit: 'IU/mL', alias: 'anti tpo|tpo antikoru|anti tiroid peroksidaz' },
  { name: 'Testosteron (total)', en: 'Testosterone (total)', unit: 'ng/dL', alias: 'testosteron|total testosteron|testosterone|testosterone total|testosteron total' },
  { name: 'Testosteron (serbest)', en: 'Testosterone (free)', unit: 'pg/mL', alias: 'serbest testosteron|free testosterone|testosteron serbest' },
  { name: 'Estradiol', en: 'Estradiol', unit: 'pg/mL', alias: 'estradiol|e2|ostradiol' },
  { name: 'Prolaktin', en: 'Prolactin', unit: 'ng/mL', alias: 'prolaktin|prolactin' },
  { name: 'Kortizol', en: 'Cortisol', unit: 'µg/dL', alias: 'kortizol|cortisol' },
  { name: 'FSH', en: 'FSH', unit: 'mIU/mL', alias: 'fsh' },
  { name: 'LH', en: 'LH', unit: 'mIU/mL', alias: 'lh' },
  { name: 'Hemoglobin', en: 'Hemoglobin', unit: 'g/dL', alias: 'hemoglobin|hgb|hb' },
  { name: 'Hematokrit', en: 'Hematocrit', unit: '%', alias: 'hematokrit|hct|hematocrit|htc' },
  { name: 'Eritrosit (RBC)', en: 'Red blood cells', unit: '10⁶/µL', alias: 'rbc|eritrosit|eritrosit sayisi|red blood cell' },
  { name: 'Lökosit (WBC)', en: 'White blood cells', unit: '10³/µL', alias: 'wbc|lokosit|lokosit sayisi|white blood cell' },
  { name: 'Trombosit (PLT)', en: 'Platelets', unit: '10³/µL', alias: 'plt|trombosit|trombosit sayisi|platelet' },
  { name: 'MCV', en: 'MCV', unit: 'fL', alias: 'mcv' },
  { name: 'MCH', en: 'MCH', unit: 'pg', alias: 'mch' },
  { name: 'MCHC', en: 'MCHC', unit: 'g/dL', alias: 'mchc' },
  { name: 'RDW', en: 'RDW', unit: '%', alias: 'rdw|rdw cv' },
  { name: 'Nötrofil %', en: 'Neutrophils %', unit: '%', alias: 'notrofil|neu|notrofil yuzde|neutrophil' },
  { name: 'Lenfosit %', en: 'Lymphocytes %', unit: '%', alias: 'lenfosit|lym|lymphocyte|lenfosit yuzde' },
];
const EN_OF = new Map(MARKERS.map((m) => [m.name, m.en]));
/** Bilinen değerin seçili dildeki adı; kullanıcının eklediği adlar aynen kalır. */
export const markerLabel = (name: string) => {
  const l = extraLang();
  return l ? (markerNames().get(name)?.[l] ?? name) : getLang() === 'en' ? (EN_OF.get(name) ?? name) : name;
};
