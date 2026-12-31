import type { ExtraLang } from '@/i18n';
import { lazyRecord } from './lazy';

/**
 * Hareket adlarındaki sözcüklerin eşleştiricide kullanılan ortak (İngilizce) karşılığı.
 * Yalnızca o dil seçiliyken uygulanır: "halter" Türkçede barbell, Portekizcede dumbbell demektir.
 * Metin fold() edilmiş gelir (aksansız, küçük harf).
 */
interface Words { phrases: [RegExp, string][]; map: Record<string, string>; drop: string[] }

const build = (phrases: [string, string][], map: string, drop: string): Words => ({
  phrases: phrases.map(([re, to]) => [new RegExp(`\\b(?:${re})\\b`, 'g'), to]),
  map: Object.fromEntries(map.trim().split(/\s+/).flatMap((e) => { const [from, to] = e.split('='); return from.split(',').map((w) => [w, to.replace(/_/g, ' ')]); })),
  drop: drop.split(' '),
});

export const EXTRA_WORDS: Record<ExtraLang, Words> = lazyRecord({
  de: () => {
    const w = build(
      [
        ['kreuzheben gestreckt(?:e beine)?|rum(?:anisches)? kreuzheben', 'romanian deadlift'], ['enge[rn]? griff', 'close grip'], ['breite[rn]? griff', 'wide grip'], ['uber kopf|uberkopf', 'overhead'],
        ['hintere schulter', 'rear delt'], ['schrag ?bank', 'incline bench'], ['flach ?bank', 'bench'], ['negativ ?bank', 'decline bench'], ['sz ?(?:stange|hantel)', 'ezbar'], ['multi ?presse', 'smith machine'], ['kabel ?zug', 'cable'], ['bein ?presse', 'leg press'],
      ],
      `kurzhantel,kurzhanteln,kh=dumbbell langhantel,langhanteln,lh=barbell sz=ezbar kabel,seilzug,kabelturm=cable maschine,gerat=machine schrag=incline negativ=decline sitzend,sitzen=seated stehend,stehen=standing liegend,liegen=lying breit,weit=wide eng=close griff=grip
       rudern=row drucken=press bankdrucken=bench_press kniebeuge,kniebeugen=squat kreuzheben=deadlift ausfallschritt,ausfallschritte=lunge seitheben=side_lateral_raise frontheben=front_raise wadenheben=calf_raise schulterdrucken=shoulder_press schulterheben=shrug schulter,schultern=shoulder
       brust=chest trizeps=triceps bizeps=biceps klimmzug,klimmzuge=pullup liegestutz,liegestutze=pushup latzug,latziehen=lat_pulldown beinstrecker,beinstrecken=leg_extension beinbeuger,beinbeugen,beincurl,beincurls=leg_curl fliegende=fly einarmig,einarmiges=onearm einbeinig,einbeiniges=oneleg
       seil=rope untergriff=underhand vorgebeugt,vorgebeugtes=bent_over trizepsdrucken=triceps_pushdown bizepscurl,bizepscurls=biceps_curl hufte=hip waden=calf bein,beine=leg rucken=back bauch=ab uberzuge,uberzug=pullover korpergewicht,eigengewicht=bodyweight kettlebells=kettlebell`,
      'mit am an der die das im in den dem und auf zur zum fur von oder ubung zusatzgewicht gewichtet',
    );
    // Birleşik sözcükler: "Kurzhantelbankdrücken" → "kurzhantel bankdrucken"
    w.phrases.unshift([/\b(kurzhantel|langhantel|schragbank|flachbank|negativbank|kabelzug|kabel|maschinen|multipressen?|trizeps|bizeps|sumo|front)(?=(?:bank|drucken|rudern|curl|kniebeuge|kreuzheben|fly|flieg|seitheben|frontheben|schulter|uberzug|ausfall|zug|seil)[a-z]*)/g, '$1 ']);
    return w;
  },
  fr: () => build(
    [
      ['tapis course|course (?:a pied )?sur (?:le )?tapis', 'running treadmill'], ['souleve de terre|sdt', 'deadlift'], ['developpe couche|dc', 'bench press'], ['developpe incline', 'incline bench press'], ['developpe decline', 'decline bench press'], ['developpe militaire', 'military press'], ['developpe nuque', 'shoulder press behind neck'],
      ['a un bras|un bras|unilateral|unilaterale', 'onearm'], ['prise serree', 'close grip'], ['prise large', 'wide grip'], ['prise neutre', 'neutral grip'], ['buste penche', 'bent over'], ['elevations? laterales?', 'side lateral raise'], ['elevations? frontales?', 'front raise'],
      ['tirage vertical|tirage poitrine|tirage haut', 'lat pulldown'], ['tirage horizontal', 'seated cable row'], ['presse a cuisses', 'leg press'], ['poids du corps|poids de corps', 'bodyweight'], ['barre ez', 'ezbar'], ['cadre guide|barre guidee', 'smith machine'], ['barre fixe', 'pullup'],
    ],
    `haltere,halteres=dumbbell barre=barbell poulie,poulies,cable,cables=cable incline,inclinee,inclines=incline decline,declinee=decline assis,assise=seated debout=standing allonge,allongee,couche,couchee=lying large=wide serre,serree=close prise=grip rowing,tirage=row developpe=press souleve=deadlift
     fente,fentes=lunge mollet,mollets=calf epaule,epaules=shoulder poitrine,pectoraux,pecs=chest traction,tractions=pullup pompe,pompes=pushup ecarte,ecartes=fly corde=rope gainage=plank presse=press cuisse,cuisses,jambe,jambes=leg biceps=biceps ischio,ischios=leg_curl squats=squat bulgare,bulgares=bulgarian
     marteau=hammer pupitre=preacher releve,releves=raise suspendu,suspendue=hanging dos=back inverse=reverse supination=underhand roumain=romanian`,
    'a au aux la le les l de du des d avec sur en et pour exercice leste lestes lestee lestees',
  ),
  es: () => build(
    [
      ['cinta correr|correr en (?:la )?cinta', 'running treadmill'], ['peso muerto', 'deadlift'], ['press (?:de )?banca|banca plana', 'bench press'], ['a una mano|a un brazo|unilateral', 'onearm'], ['agarre (?:cerrado|estrecho)', 'close grip'], ['agarre (?:ancho|abierto|amplio)', 'wide grip'], ['agarre neutro', 'neutral grip'], ['elevacion(?:es)? laterale?s?', 'side lateral raise'],
      ['elevacion(?:es)? frontale?s?', 'front raise'], ['de pie|parado', 'standing'], ['barra fija', 'pullup'], ['barra (?:z|ez|w)', 'ezbar'], ['peso corporal|sin peso', 'bodyweight'], ['curl femoral|femoral', 'leg curl'], ['multi ?power', 'smith machine'], ['por encima de la cabeza|sobre la cabeza', 'overhead'], ['sentadillas? hack', 'hack squat'],
    ],
    `mancuerna,mancuernas=dumbbell barra=barbell polea,poleas,cable=cable maquina=machine inclinado,inclinada,inclinadas=incline declinado,declinada=decline sentado,sentada=seated tumbado,tumbada,acostado,acostada=lying ancho=wide cerrado,estrecho=close agarre=grip remo=row sentadilla,sentadillas=squat
     zancada,zancadas,estocada,estocadas,desplante,desplantes=lunge gemelo,gemelos,pantorrilla,pantorrillas,talones=calf hombro,hombros=shoulder pecho=chest prensa=leg_press dominada,dominadas=pullup flexion,flexiones,lagartijas=pushup extension,extensiones=extension cuerda=rope apertura,aperturas=fly fondo,fondos=dips
     jalon,jalones=lat_pulldown plancha=plank abdominal,abdominales=crunch bicep,biceps=biceps bulgara,bulgaras,bulgaro=bulgarian martillo=hammer predicador=preacher elevacion,elevaciones=raise pierna,piernas=leg espalda=back inverso,invertido=reverse supino=underhand rumano=romanian caminando=walking encogimientos=shrug
     militar=military frances=lying_triceps_press`,
    'con de del en la el los las a al y para por ejercicio lastre lastradas lastrados lastrado',
  ),
  it: () => build(
    [
      ['panca piana', 'bench press'], ['panca inclinata', 'incline bench press'], ['panca declinata', 'decline bench press'], ['panca scott', 'preacher'], ['un braccio|unilaterale|monolaterale', 'onearm'], ['presa stretta', 'close grip'], ['presa larga', 'wide grip'], ['presa inversa|presa supina', 'underhand'],
      ['alzat[ae] laterali?', 'side lateral raise'], ['alzat[ae] frontali?', 'front raise'], ['alzat[ae] (?:posteriori|a 90)', 'reverse fly'], ['in piedi', 'standing'], ['(?:da )?sedut[oa]', 'seated'], ['lat machine', 'lat pulldown'], ['corpo libero', 'bodyweight'], ['bilanciere (?:ez|sagomato)', 'ezbar'], ['multi ?power', 'smith machine'], ['sopra la testa', 'overhead'], ['tirat[ae] al mento', 'upright row'],
    ],
    `manubrio,manubri=dumbbell bilanciere,bilancere=barbell cavo,cavi=cable macchina=machine inclinata,inclinato=incline declinata=decline sdraiato,sdraiati,disteso=lying larga=wide stretta=close presa=grip rematore=row spinta,spinte,distensioni=press stacco,stacchi=deadlift affondo,affondi=lunge polpaccio,polpacci=calf
     spalla,spalle=shoulder petto=chest pressa=leg_press trazione,trazioni=pullup piegamento,piegamenti,flessioni=pushup croce,croci=fly corda=rope addominale,addominali=crunch bicipite,bicipiti=biceps tricipite,tricipiti=triceps bulgaro,bulgari=bulgarian martello=hammer scrollata,scrollate=shrug
     rumeno,rumeni=romanian gamba,gambe=leg estensione,estensioni=extension schiena,dorsali=back slanci=kickback militare=military panca=bench`,
    'con di del della al alla alle ai agli su sul da il la le lo e per a in esercizio zavorrate zavorrati zavorra',
  ),
  pt: () => build(
    [
      ['levantamento terra', 'deadlift'], ['supino reto', 'bench press'], ['supino inclinado', 'incline bench press'], ['supino declinado', 'decline bench press'], ['elevac(?:ao|oes) laterais|elevacao lateral', 'side lateral raise'], ['elevacao frontal', 'front raise'], ['elevacao pelvica', 'hip thrust'], ['unilateral|um braco', 'onearm'],
      ['pegada fechada', 'close grip'], ['pegada aberta', 'wide grip'], ['pegada neutra', 'neutral grip'], ['em pe', 'standing'], ['barra fixa', 'pullup'], ['barra w|barra ez', 'ezbar'], ['cadeira extensora', 'leg extension'], ['cadeira flexora', 'seated leg curl'], ['mesa flexora', 'leg curl'], ['peso corporal', 'bodyweight'], ['barra guiada', 'smith machine'], ['acima da cabeca', 'overhead'], ['agachamento hack', 'hack squat'],
    ],
    `halter,halteres=dumbbell barra=barbell cabo,cabos,polia,polias,cross=cable maquina,aparelho=machine inclinado,inclinada=incline declinado=decline sentado,sentada=seated deitado,deitada=lying aberta,aberto=wide fechada,fechado=close pegada=grip remada=row supino=bench_press desenvolvimento=shoulder_press agachamento=squat
     stiff=romanian_deadlift afundo,avanco,passada=lunge panturrilha,panturrilhas,gemeos=calf ombro,ombros=shoulder peito,peitoral=chest flexao,flexoes=pushup crucifixo=fly puxada,puxador,pulley=lat_pulldown rosca=curl corda=rope abdominal,abdominais=crunch prancha=plank bulgaro=bulgarian martelo=hammer
     encolhimento=shrug romeno=romanian perna,pernas=leg costas=back inverso,invertido,invertida=reverse extensora=leg_extension flexora=leg_curl militar=military elevacao=raise`,
    'com de do da no na nos nas ao a o e para por em exercicio peso lastro',
  ),
});
