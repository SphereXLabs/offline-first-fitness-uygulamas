import type { ExtraLang } from '@/i18n';
import { lazy } from './lazy';

/**
 * Tahlil satırlarının öteki dillerdeki adı: kayıttaki ad | Almanca | Fransızca | İspanyolca | İtalyanca | Portekizce | rapordaki yazılışlar…
 * Yazılışlar fold() edilmiştir (aksansız, küçük harf) ve yalnızca satırı tanımak içindir.
 */
const TABLE = `
Ferritin|Ferritin|Ferritine|Ferritina|Ferritina|Ferritina|ferritine
D Vitamini (25-OH)|Vitamin D (25-OH)|Vitamine D (25-OH)|Vitamina D (25-OH)|Vitamina D (25-OH)|Vitamina D (25-OH)|vitamine d|vitamina d|25 oh vitamine d|25 oh vitamina d|25 hydroxyvitamine d|25 hidroxi vitamina d|25 hidroxivitamina d|vitamine d3|vitamina d3|vitamine d 25 oh|vitamina d 25 oh|25 hydroxy vitamin d3|25 idrossi vitamina d|vitamina d total|vitamina d totale|calcidiol
B12|Vitamin B12|Vitamine B12|Vitamina B12|Vitamina B12|Vitamina B12|vitamine b12|vitamina b12|cobalamine|cobalamina|cianocobalamina
Çinko|Zink|Zinc|Zinc|Zinco|Zinco|zink|zinco
Magnezyum|Magnesium|Magnésium|Magnesio|Magnesio|Magnésio|magnesio
TSH|TSH|TSH|TSH|TSH|TSH|tsh basal|tsh us|tsh ultrasensible|tsh reflex|tireotropina|thyreotropin|hormone thyreotrope
HbA1c|HbA1c|HbA1c|HbA1c|HbA1c|HbA1c|hemoglobine glyquee|hemoglobina glicosilada|hemoglobina glucosilada|hemoglobina glicada|emoglobina glicata|glykohamoglobin|hemoglobine a1c|hemoglobina a1c|hemoglobina glicosilada a1c|langzeitblutzucker
AST|AST (GOT)|ASAT (AST)|AST (GOT)|AST (GOT)|AST (TGO)|got|asat|tgo|got asat|asat got|ast got|asat tgo|got ast|tgo ast|ast tgo
ALT|ALT (GPT)|ALAT (ALT)|ALT (GPT)|ALT (GPT)|ALT (TGP)|gpt|alat|tgp|gpt alat|alat gpt|alt gpt|alat tgp|gpt alt|tgp alt|alt tgp
Glukoz (açlık)|Glukose (nüchtern)|Glycémie à jeun|Glucosa (en ayunas)|Glicemia (a digiuno)|Glicose (jejum)|glukose|blutzucker|nuchternglukose|nuchternblutzucker|glukose nuchtern|glycemie|glycemie a jeun|glucosa|glucosa basal|glucosa en ayunas|glucemia|glucemia basal|glicemia|glicemia a digiuno|glucosio|glicose|glicose em jejum|glicemia de jejum|glicose jejum|glicemia em jejum
İnsülin|Insulin|Insuline|Insulina|Insulina|Insulina|insuline|insulina|insulina basal|insulina de jejum
HOMA-IR|HOMA-Index|Indice HOMA|Índice HOMA|Indice HOMA|HOMA-IR|homa index|indice homa
Kolesterol (toplam)|Gesamtcholesterin|Cholestérol total|Colesterol total|Colesterolo totale|Colesterol total|cholesterin|gesamtcholesterin|cholesterin gesamt|cholesterol gesamt|colesterol|colesterol total|colesterolo|colesterolo totale
LDL|LDL-Cholesterin|LDL-cholestérol|Colesterol LDL|Colesterolo LDL|Colesterol LDL|ldl cholesterin|cholesterin ldl|cholesterol ldl|colesterol ldl|ldl colesterol|colesterolo ldl|ldl colesterolo|c ldl
HDL|HDL-Cholesterin|HDL-cholestérol|Colesterol HDL|Colesterolo HDL|Colesterol HDL|hdl cholesterin|cholesterin hdl|cholesterol hdl|colesterol hdl|hdl colesterol|colesterolo hdl|hdl colesterolo|c hdl
Trigliserid|Triglyceride|Triglycérides|Triglicéridos|Trigliceridi|Triglicerídeos|triglyceride|triglycerides|trigliceridos|trigliceridi|triglicerideos|triglicerides
Üre|Harnstoff|Urée|Urea|Urea|Ureia|harnstoff|uree|ureia
BUN|Harnstoff-N (BUN)|Azote uréique (BUN)|BUN|Azotemia (BUN)|BUN|harnstoff n|azote ureique|azotemia|nitrogeno ureico|azoto ureico
Kreatinin|Kreatinin|Créatinine|Creatinina|Creatinina|Creatinina|creatinina|creatininemie|creatininemia|kreatinin i s
eGFR|eGFR|DFG estimé|TFG estimada|eGFR (VFG)|TFG estimada|dfg|dfg estime|tfg|filtrado glomerular|filtrado glomerular estimado|vfg|velocita di filtrazione glomerulare|taxa de filtracao glomerular|debit de filtration glomerulaire|glomerulare filtrationsrate|gfr ckd epi|dfg ckd epi
Ürik asit|Harnsäure|Acide urique|Ácido úrico|Acido urico|Ácido úrico|harnsaure|acide urique|acido urico|uricemia|urato
GGT|Gamma-GT|Gamma-GT|GGT|Gamma GT|Gama GT|gamma glutamyltransferase|gama gt|gamma glutamyl transpeptidase|gama glutamil transferasa|gama glutamiltransferase
ALP|Alkalische Phosphatase|Phosphatases alcalines|Fosfatasa alcalina|Fosfatasi alcalina|Fosfatase alcalina|alkalische phosphatase|ap|phosphatase alcaline|phosphatases alcalines|pal|fosfatasa alcalina|fosfatasi alcalina|fosfatase alcalina
LDH|LDH|LDH|LDH|LDH|LDH|laktatdehydrogenase|lactate deshydrogenase|lactato deshidrogenasa|lattato deidrogenasi|desidrogenase latica
CK|CK|CPK|CK (CPK)|CPK|CPK (CK)|creatinkinase|kreatinkinase|creatine phosphokinase|creatina quinasa|creatinfosfoquinasa|creatinchinasi|creatinofosfoquinase|cpk ck|ck cpk|cpk total
Bilirubin (total)|Bilirubin (gesamt)|Bilirubine totale|Bilirrubina total|Bilirubina totale|Bilirrubina total|bilirubin gesamt|gesamtbilirubin|bilirubine|bilirubine totale|bilirrubina|bilirrubina total|bilirubina|bilirubina totale
Bilirubin (direkt)|Bilirubin (direkt)|Bilirubine conjuguée|Bilirrubina directa|Bilirubina diretta|Bilirrubina direta|direktes bilirubin|bilirubine directe|bilirubine conjuguee|bilirrubina directa|bilirubina diretta|bilirrubina direta
Albümin|Albumin|Albumine|Albúmina|Albumina|Albumina|albumine|albumina
Total protein|Gesamteiweiß|Protéines totales|Proteínas totales|Proteine totali|Proteínas totais|gesamteiweiss|gesamtprotein|proteines totales|protides totaux|proteinas totales|proteine totali|protidemia totale|proteinas totais|proteina total
Demir|Eisen|Fer sérique|Hierro|Ferro (sideremia)|Ferro sérico|eisen|fer|fer serique|hierro|hierro serico|sideremia|ferro|ferro serico|siderio
Demir bağlama|Eisenbindungskapazität|Capacité de fixation du fer|Capacidad de fijación de hierro|Capacità legante il ferro|Capacidade de ligação do ferro|eisenbindungskapazitat|totale eisenbindungskapazitat|capacite totale de fixation|capacidad total de fijacion de hierro|capacidad de fijacion de hierro|ctfh|capacita legante il ferro|capacidade total de ligacao do ferro|ctlf|ctf
Transferrin satürasyonu|Transferrinsättigung|Saturation de la transferrine|Saturación de transferrina|Saturazione della transferrina|Saturação de transferrina|transferrinsattigung|coefficient de saturation|coefficient de saturation de la transferrine|saturation de la transferrine|saturacion de transferrina|indice de saturacion de transferrina|saturazione della transferrina|saturazione transferrina|saturacao de transferrina|saturacao da transferrina
Folat|Folsäure|Folates|Ácido fólico|Folati|Ácido fólico|folsaure|folates|acide folique|vitamine b9|acido folico|folato|folati
Kalsiyum|Calcium|Calcium|Calcio|Calcio|Cálcio|kalzium|calcio|calcemie|calcemia|calcio total
Sodyum|Natrium|Sodium|Sodio|Sodio|Sódio|natrium|sodio|sodiemia
Potasyum|Kalium|Potassium|Potasio|Potassio|Potássio|kalium|potasio|potassio|potassiemia
Klor|Chlorid|Chlorures|Cloruro|Cloro|Cloreto|chlorid|chlorures|chlorure|cloruro|cloro|cloreto|cloruros|cloremia
Fosfor|Phosphat|Phosphore|Fósforo|Fosforo|Fósforo|phosphat|phosphor|phosphore|fosforo|fosfato|fosforemia
CRP|CRP|CRP|PCR|PCR|PCR|c reaktives protein|proteine c reactive|proteina c reactiva|proteina c reattiva|proteina c reativa|pcr|crp ultrasensible|pcr ultrasensible|crp hs|pcr us
Sedimantasyon|BSG|Vitesse de sédimentation|VSG|VES|VHS|bsg|blutsenkung|blutsenkungsgeschwindigkeit|vitesse de sedimentation|vs|vsg|velocidad de sedimentacion|ves|velocita di eritrosedimentazione|vhs|velocidade de hemossedimentacao
Serbest T3|Freies T3|T3 libre|T3 libre|T3 libero|T3 livre|freies t3|t3 frei|t3 libre|t3l|t3 libera|t3 libero|t3 livre|triyodotironina libre
Serbest T4|Freies T4|T4 libre|T4 libre|T4 libero|T4 livre|freies t4|t4 frei|t4 libre|t4l|t4 libera|t4 libero|t4 livre|tiroxina libre|tiroxina livre
Anti-TPO|TPO-Antikörper|Anti-TPO|Anti-TPO|Anti-TPO|Anti-TPO|tpo ak|tpo antikorper|mak|anticorps anti tpo|anticuerpos anti tpo|ac anti tpo|anticorpi anti tpo|anticorpos anti tpo|ab tpo
Testosteron (total)|Testosteron (gesamt)|Testostérone totale|Testosterona total|Testosterone totale|Testosterona total|gesamttestosteron|testosteron gesamt|testosterone totale|testosterona|testosterona total
Testosteron (serbest)|Testosteron (frei)|Testostérone libre|Testosterona libre|Testosterone libero|Testosterona livre|freies testosteron|testosteron frei|testosterone libre|testosterona libre|testosterone libero|testosterona livre
Estradiol|Estradiol|Estradiol|Estradiol|Estradiolo|Estradiol|oestradiol|estradiolo|17 beta estradiol|estradiol e2
Prolaktin|Prolaktin|Prolactine|Prolactina|Prolattina|Prolactina|prolactine|prolactina|prolattina|prl
Kortizol|Cortisol|Cortisol|Cortisol|Cortisolo|Cortisol|kortisol|cortisolo|cortisolemia
FSH|FSH|FSH|FSH|FSH|FSH|folliculotropine|foliculoestimulante
LH|LH|LH|LH|LH|LH|hormona luteinizante|hormonio luteinizante
Hemoglobin|Hämoglobin|Hémoglobine|Hemoglobina|Emoglobina|Hemoglobina|hamoglobin|hemoglobine|hemoglobina|emoglobina
Hematokrit|Hämatokrit|Hématocrite|Hematocrito|Ematocrito|Hematócrito|hamatokrit|hkt|hematocrite|hematocrito|ematocrito|hto
Eritrosit (RBC)|Erythrozyten|Globules rouges|Hematíes (glóbulos rojos)|Globuli rossi|Hemácias|erythrozyten|hematies|globules rouges|erythrocytes|globulos rojos|eritrocitos|globuli rossi|eritrociti|hemacias|eritrocitos total
Lökosit (WBC)|Leukozyten|Globules blancs|Leucocitos|Globuli bianchi|Leucócitos|leukozyten|leucocytes|globules blancs|leucocitos|globulos blancos|globuli bianchi|leucociti|leucocitos totais
Trombosit (PLT)|Thrombozyten|Plaquettes|Plaquetas|Piastrine|Plaquetas|thrombozyten|plaquettes|plaquetas|piastrine|recuento de plaquetas|contagem de plaquetas
MCV|MCV|VGM|VCM|MCV|VCM|vgm|vcm|volume globulaire moyen|volumen corpuscular medio
MCH|MCH|TCMH|HCM|MCH|HCM|tcmh|hcm|tgmh
MCHC|MCHC|CCMH|CHCM|MCHC|CHCM|ccmh|chcm|cgmh
RDW|RDW|IDR|ADE|RDW|RDW|ade|idr|erythrozytenverteilungsbreite
Nötrofil %|Neutrophile %|Neutrophiles %|Neutrófilos %|Neutrofili %|Neutrófilos %|neutrophile|neutrophiles|polynucleaires neutrophiles|neutrofilos|neutrofili|segmentados
Lenfosit %|Lymphozyten %|Lymphocytes %|Linfocitos %|Linfociti %|Linfócitos %|lymphozyten|lymphocytes|linfocitos|linfociti|linfocitos tipicos
`;
export const markerRows = lazy(() => TABLE.trim().split('\n').map((l) => l.split('|')));
const COLS: ExtraLang[] = ['de', 'fr', 'es', 'it', 'pt'];
export const markerNames = lazy(() => new Map(markerRows().map((r) => [r[0], Object.fromEntries(COLS.map((l, i) => [l, r[i + 1]])) as Record<ExtraLang, string>])));
/** Seçili dilden bağımsız: tıp terimleri diller arasında çakışmaz. */
export const markerAliases = (name: string) => markerRows().find((r) => r[0] === name)?.slice(1) ?? [];
