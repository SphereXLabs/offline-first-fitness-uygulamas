import { extraLang, type ExtraLang } from '@/i18n';

/**
 * Liste okuyucularının beş ek dildeki sözcükleri. Yalnızca o dil seçiliyken devreye girer; böylece bir
 * dilin sözcüğü ötekinin okunmasını bozmaz ("sal": Türkçede salı, İspanyolcada tuz).
 *
 * Antrenman satırındaki set/tekrar/dinlenme sözcükleri, okuyucunun zaten bildiği İngilizce karşılıklarına
 * çevrilir (canonical). Hareket adlarına dokunulmaz: ekranda listede yazdığı gibi görünürler.
 */
const L = '(?<![\\p{L}\\d])';
const R = '(?![\\p{L}])';

interface Lexicon {
  days: Record<string, number>;
  dayWords: string[];
  sets: string; reps: string; rest: string; sec: string; min: string;
  /** "tükenene kadar" */ max: string;
  incline: string; pulse: string;
  /** "3 [mal] 10" */ times: string;
  /** "3 Sätze [à] 10" */ of: string;
  /** "8 [bis] 12" */ to: string;
  /** Tüm hareketler için geçerli satır */ all: string;
  between: string;
  or: string;
}
const days = (s: string) => Object.fromEntries(s.split(' ').map((x) => x.split('=')).flatMap(([names, n]) => names.split(',').map((k) => [k, Number(n)])));

export const LEXICON: Record<ExtraLang, Lexicon> = {
  de: {
    days: days('montag,montags,mo=0 dienstag,dienstags,di=1 mittwoch,mittwochs,mi=2 donnerstag,donnerstags,do=3 freitag,freitags,fr=4 samstag,samstags,sonnabend,sa=5 sonntag,sonntags,so=6'), dayWords: ['und', 'tag', 'bis'],
    sets: 'sätzen|sätze|satz|serien|serie|durchgänge|runden', reps: 'wiederholungen|wiederholung|wiederh\\.?|wdhl?\\.?|whd?\\.?', rest: 'satzpausen?|pausenzeit|pausendauer|pausen?|erholung', sec: 'sekunden|sekunde|sek\\.?', min: 'minuten|minute|min\\.',
    max: 'bis (?:zum )?muskelversagen|bis (?:zum )?versagen|muskelversagen|maximal|maximum', incline: 'steigung|neigung', pulse: 'puls|herzfrequenz', times: 'mal', of: 'à|a|zu|mit|je', to: 'bis', all: 'alle übungen|jede übung|bei allen übungen', between: 'zwischen (?:den )?', or: 'oder',
  },
  fr: {
    days: days('lundi,lun=0 mardi,mar=1 mercredi,mer=2 jeudi,jeu=3 vendredi,ven=4 samedi,sam=5 dimanche,dim=6'), dayWords: ['et', 'jour'],
    sets: 'séries|série|series|serie', reps: 'répétitions|répétition|repetitions|repetition|répét?s?\\.?|reps?\\.?', rest: 'temps de repos|repos|récupération|récup\\.?|recup\\.?|pauses?', sec: 'secondes|seconde|sec\\.', min: 'minutes|minute|mn|min\\.',
    max: "jusqu['’]à l['’]échec|à l['’]échec|échec|au maximum|maximum", incline: 'inclinaison|pente|incliné(?: à)?', pulse: 'pouls|fréquence cardiaque|fc', times: 'fois', of: 'de|x', to: 'à|a', all: 'tous les exercices|pour chaque exercice|chaque exercice', between: 'entre (?:les |chaque )?', or: 'ou',
  },
  es: {
    days: days('lunes,lun=0 martes,mar=1 miercoles,mie=2 jueves,jue=3 viernes,vie=4 sabado,sab=5 domingo,dom=6'), dayWords: ['y', 'dia'],
    sets: 'series|serie|vueltas', reps: 'repeticiones|repetición|repeticion|reps?\\.?', rest: 'tiempo de descanso|descansar|descansos?|pausas?|recuperación|recuperacion', sec: 'segundos|segundo|segs?\\.?|sec\\.', min: 'minutos|minuto|mins?\\.',
    max: 'hasta el fallo|al fallo|fallo|al máximo|máximo|máx\\.?', incline: 'inclinación|inclinacion|pendiente', pulse: 'pulso|frecuencia cardíaca|frecuencia cardiaca|fc', times: 'por', of: 'de|x', to: 'a', all: 'todos los ejercicios|cada ejercicio', between: 'entre (?:las )?', or: 'o|ó',
  },
  it: {
    days: days('lunedi,lun=0 martedi,mar=1 mercoledi,mer=2 giovedi,gio=3 venerdi,ven=4 sabato,sab=5 domenica,dom=6'), dayWords: ['e', 'giorno'],
    sets: 'serie|sets?|giri', reps: 'ripetizioni|ripetizione|ripet\\.?|rip\\.?|reps?\\.?', rest: 'tempo di recupero|recuperi|recupero|riposo|rec\\.?|pause|pausa', sec: 'secondi|secondo|sec\\.', min: 'minuti|minuto|min\\.',
    max: 'fino a cedimento|a cedimento|cedimento|a esaurimento|esaurimento|massimo', incline: 'inclinazione|pendenza', pulse: 'battiti|frequenza cardiaca|fc', times: 'per', of: 'da|di|x', to: 'a', all: 'tutti gli esercizi|ogni esercizio', between: 'tra (?:le )?|fra (?:le )?', or: 'o|oppure',
  },
  pt: {
    days: days('segunda,seg=0 terca,ter=1 quarta,qua=2 quinta,qui=3 sexta,sex=4 sabado,sab=5 domingo,dom=6'), dayWords: ['e', 'feira', 'dia'],
    sets: 'séries|série|series|serie', reps: 'repetições|repetição|repeticoes|repeticao|reps?\\.?', rest: 'tempo de descanso|descansar|descanso|intervalos?|pausas?|recuperação', sec: 'segundos|segundo|segs?\\.?', min: 'minutos|minuto|mins?\\.',
    max: 'até a falha|até à falha|até falha|falha|ao máximo|máximo|máx\\.?', incline: 'inclinação|inclinacao', pulse: 'pulso|frequência cardíaca|fc', times: 'por', of: 'de|x', to: 'a', all: 'todos os exercícios|cada exercício', between: 'entre (?:as )?', or: 'ou',
  },
};
export const lexicon = () => { const l = extraLang(); return l && LEXICON[l]; };

type Rule = [RegExp, string | ((...m: string[]) => string)];
const rules = new Map<ExtraLang, Rule[]>();
function rulesOf(l: ExtraLang): Rule[] {
  const x = LEXICON[l];
  const re = (s: string) => new RegExp(s, 'giu');
  const N = '\\d{1,3}(?:[.,]\\d{1,2})?';
  return [
    [re(`${L}(?:${x.all})${R}`), 'all exercises'],
    // "Pause zwischen den Sätzen 90 Sek" → "rest 90 Sek"
    [re(`${L}(?:${x.rest})\\s+(?:${x.between})(?:${x.sets}|${l === 'de' ? 'übungen' : 'ejercicios|exercices|esercizi|exercícios'})${R}\\s*(?:de|di|von)?`), 'rest'],
    // Birimler yalnızca sayının ardından
    [re(`(?<=\\d\\s?)(?:${x.sec})(?![\\p{L}])`), 'sec'],
    [re(`(?<=\\d\\s?)(?:${x.min})(?![\\p{L}])`), 'min'],
    [re(`(?<=\\d)\\s?s(?![\\p{L}])\\.?`), ' sec'],
    // Dinlenme: yalnızca bir süreyle yan yanaysa; "Pause Squat" bir harekettir
    [re(`${L}(?:${x.rest})${R}(?=\\s*(?:[:=(-]\\s*)?(?:de\\s+|di\\s+|von\\s+)?\\d)`), 'rest'],
    [re(`(?<=\\d\\s?(?:sec|min|'|")\\s?)(?:de\\s+|di\\s+)?(?:${x.rest})${R}`), ' rest'],
    [re(`rest\\s*(?:[:=(-]\\s*)?(?:de|di|von)\\s+(?=\\d)`), 'rest '],
    [re(`(?<=\\d)\\s?(?:${x.to})\\s(?=${N}(?!\\d))`), '-'],
    [re(`(?<=\\d)\\s?(?:${x.times})\\s?(?=\\d)`), 'x'],
    // "4 Sätze à 10 Wdh." → "4 sets of 10 reps"
    [re(`(?<=\\d\\s?(?:x\\s?)?)(?:${x.sets})${R}\\s*(?:(?:${x.of})\\s+(?=\\d|(?:${x.max})))?`), ' sets '],
    [re(`${L}(?:${x.sets})${R}(?=\\s*[:=]\\s*\\d)`), 'sets'],
    [re(`(?<=\\d\\s?)(?:${x.reps})${R}`), ' reps'],
    [re(`${L}(?:${x.reps})${R}(?=\\s*[:=]\\s*\\d)`), 'reps'],
    [re(`(?<=(?:x|\\*|sets?)\\s*)(?:${x.max})${R}`), 'max'],
    [re(`(?:${x.incline})(?=\\s*[:=]?\\s*\\d)|(?<=\\d\\s?%?\\s?)(?:${x.incline})${R}`), 'incline'],
    [re(`${L}(?:${x.pulse})(?=\\s*[:=]?\\s*\\d)`), 'hr'],
  ];
}
/** Antrenman satırındaki yapı sözcüklerini okuyucunun bildiği biçime getirir. */
export function canonical(line: string): string {
  const l = extraLang();
  if (!l || !/\d/.test(line)) return line;
  if (!rules.has(l)) rules.set(l, rulesOf(l));
  // tek boşlukla sınırlı bakışlar için birden çok boşluk (sütun ayırıcı) korunur
  return rules.get(l)!.reduce((s, [from, to]) => s.replace(from, to as string), line);
}
