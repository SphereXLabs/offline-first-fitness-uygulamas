import type { ExtraLang } from '@/i18n';

/** Yazılan öğünü okurken kullanılan ölçü, sayı ve bağlaç sözcükleri. Yalnızca o dil seçiliyken devreye girer. */
export type UnitId = 'portion' | 'piece' | 'slice' | 'tbsp' | 'tsp' | 'glass' | 'bowl' | 'cup' | 'can' | 'handful' | 'scoop' | 'leaf' | 'plate' | 'dessert' | 'ladle';
export interface FoodWords {
  /** Düzenli ifade parçaları; yakalama grubu içermez */
  units: Partial<Record<UnitId, string>>;
  numbers: Record<string, number>;
  /** "100 g de arroz" içindeki "de" */
  of: string;
  /** Besinleri ayıran bağlaçlar */
  and: string;
  /** "pollo con arroz": iki yanı da bilinen besinse ayrılır. "avec"/"com" zaten bağlaç listesinde */
  pair?: string;
  size: string;
  water: string;
  noise: string;
}
export const FOOD_WORDS: Record<ExtraLang, FoodWords> = {
  de: {
    units: {
      tbsp: 'esslöffel|essl\\.?|el', tsp: 'teelöffel|teel\\.?|tl', glass: 'gläser|glas', cup: 'tassen?|becher', bowl: 'schüsseln?|schalen?|schälchen', plate: 'tellern?|teller', portion: 'portionen|portion', slice: 'scheiben?|scheibchen',
      piece: 'stücke?|stk\\.?|st\\.', can: 'dosen?|flaschen?', handful: 'handvoll|hand voll', scoop: 'messlöffel|portionslöffel', leaf: 'blätter|blatt', ladle: 'kellen?|schöpfkellen?',
    },
    numbers: { ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, halbe: 0.5, halber: 0.5, halbes: 0.5, halben: 0.5, anderthalb: 1.5 },
    of: 'von|vom', and: 'und|sowie|dazu', pair: 'mit', size: 'große[rns]?|kleine[rns]?|mittlere[rns]?|mittelgroße[rns]?|gehäufte[rns]?|gestrichene[rns]?|volle[rns]?',
    water: '(?:mineral|leitungs)?wasser|sprudel', noise: 'mit von vom und in aus ohne gekocht gekochte gekochter gekochtes gegart gegrillt gegrillte gebraten frisch frische frisches mittel gross grosse grosser klein kleine kleiner etwas bio natur',
  },
  fr: {
    units: {
      tbsp: 'cuill[èe]res? [àa] soupe|c\\.? ?[àa] ?soupe|cuil\\.? [àa] soupe|c\\.? ?[àa]\\.? ?s\\.?|cuill[èe]res?', tsp: 'cuill[èe]res? [àa] caf[ée]|c\\.? ?[àa] ?caf[ée]|cuil\\.? [àa] caf[ée]|c\\.? ?[àa]\\.? ?c\\.?', glass: 'verres?', cup: 'tasses?|mugs?', bowl: 'bols?', plate: 'assiettes?', portion: 'portions?|parts?', slice: 'tranches?',
      piece: 'pi[èe]ces?|unit[ée]s?|morceaux?|pots?', can: 'bo[îi]tes?|canettes?|bouteilles?', handful: 'poign[ée]es?', scoop: 'doses?|dosettes?|mesures?', leaf: 'feuilles?', ladle: 'louches?',
    },
    numbers: { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, demi: 0.5, 'une demi': 0.5, 'un demi': 0.5 },
    of: 'de|d|du|des', and: 'et|avec|plus|puis', size: 'grand(?:e?s?)|petit(?:e?s?)|moyen(?:ne)?s?|gros(?:se)?s?|belles?|beaux?',
    water: 'eau(?: gazeuse| plate| min[ée]rale)?', noise: 'de du des d la le les l au aux a avec et en sans cuit cuite cuits cuites frais fraiche fraiches moyen moyenne grand grande petit petite nature un peu bio',
  },
  es: {
    units: {
      tbsp: 'cucharadas? soperas?|cucharadas?|cdas?\\.?', tsp: 'cucharaditas?|cdtas?\\.?', glass: 'vasos?', cup: 'tazas?', bowl: 'cuencos?|boles|bol|tazón|tazones', plate: 'platos?', portion: 'raci[óo]n(?:es)?|porci[óo]n(?:es)?', slice: 'rebanadas?|lonchas?|rodajas?|fetas?|tajadas?',
      piece: 'unidad(?:es)?|uds?\\.?|piezas?|trozos?', can: 'latas?|botes?|botellas?', handful: 'puñados?|puñaditos?', scoop: 'cacitos?|cazos?|medidas?|scoops?', leaf: 'hojas?', ladle: 'cucharones|cucharón',
    },
    numbers: { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, medio: 0.5, media: 0.5 },
    of: 'de|del', and: 'y|más|e', pair: 'con', size: 'grandes?|pequeñ[oa]s?|median[oa]s?|colmad[oa]s?|rasas?',
    water: 'agua(?: mineral| con gas)?', noise: 'de del la el los las al con y sin cocido cocida cocidos cocidas fresco fresca mediano mediana grande pequeno pequena natural un poco',
  },
  it: {
    units: {
      tbsp: 'cucchiai|cucchiaio|cucch\\.?', tsp: 'cucchiaini|cucchiaino', glass: 'bicchieri|bicchiere', cup: 'tazze|tazza|tazzine|tazzina', bowl: 'ciotole|ciotola|scodelle|scodella', plate: 'piatti|piatto', portion: 'porzioni|porzione', slice: 'fette|fetta|fettine|fettina',
      piece: 'pezzi|pezzo|unità|pz\\.?|vasetti|vasetto', can: 'lattine|lattina|scatolette|scatoletta|bottiglie|bottiglia', handful: 'manciate|manciata', scoop: 'misurini|misurino', leaf: 'foglie|foglia', ladle: 'mestoli|mestolo',
    },
    numbers: { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, mezzo: 0.5, mezza: 0.5 },
    of: 'di|d|del|dello|della', and: 'e|ed|più', pair: 'con', size: 'grand[ei]|piccol[oaie]|medi[oae]?|abbondant[ei]|colm[oi]|ras[oi]',
    water: 'acqua(?: frizzante| naturale| minerale)?', noise: 'di d del dello della al alla ai agli con e in senza cotto cotta cotti cotte fresco fresca medio media grande piccolo piccola naturale un po bio',
  },
  pt: {
    units: {
      tbsp: 'colher(?:es)? \\(?(?:de )?sopa\\)?|col\\.? (?:de )?sopa|c\\.? ?sopa|colher(?:es)?', tsp: 'colher(?:es)? \\(?(?:de )?ch[áa]\\)?|c\\.? ?ch[áa]|colher(?:es)? \\(?(?:de )?caf[ée]\\)?', dessert: 'colher(?:es)? \\(?(?:de )?sobremesa\\)?', glass: 'copos?', cup: 'x[íi]caras?|ch[áa]venas?|canecas?', bowl: 'tigelas?|potes?|taças?', plate: 'pratos?', portion: 'porç(?:ão|ões)|porc(?:ao|oes)', slice: 'fatias?',
      piece: 'unidades?|un\\.|und\\.?|pedaços?', can: 'latas?|garrafas?', handful: 'punhados?|mãos? cheias?', scoop: 'scoops?|medidas?|medidores|medidor|dosadores|dosador', leaf: 'folhas?', ladle: 'conchas?',
    },
    numbers: { um: 1, uma: 1, dois: 2, duas: 2, três: 3, tres: 3, quatro: 4, cinco: 5, seis: 6, meio: 0.5, meia: 0.5 },
    of: 'de|do|da', and: 'e|com|mais', size: 'grandes?|pequen[oa]s?|médi[oa]s?|chei[oa]s?|ras[oa]s?',
    water: 'água(?: com gás| mineral)?', noise: 'de do da dos das com e em sem cozido cozida cozidos cozidas fresco fresca medio media grande pequeno pequena natural um pouco',
  },
};
