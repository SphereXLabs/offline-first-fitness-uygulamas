/** Koyu tema. Vurgu renkleri olimpik plaka renklerinden: sarı = ana eylem, mavi = kardiyo/grafik, yeşil = tamam, kırmızı = sil. */
export const C = {
  bg: '#0F1214',
  surface: '#181D20',
  raised: '#232A2E',
  line: '#313A3F',
  text: '#F1F3F1',
  dim: '#A3AEB3',
  faint: '#7C888E',
  accent: '#F5C33B' as string, // setAccent değiştirir; bu yüzden StyleSheet.create içinde değil, çizim anında okunur
  onAccent: '#1B1503',
  blue: '#3987E5',
  blueText: '#8DBDF5',
  green: '#4CC38A',
  greenBg: '#17322A',
  red: '#F0796A',
};
export const setAccent = (color: string) => { C.accent = color; };

export const FONT = { bold: 'BarlowCondensed_700Bold', semi: 'BarlowCondensed_600SemiBold' } as const;
export const R = { card: 16, control: 12 } as const;
/** Tek elle kullanım: hiçbir dokunma hedefi bundan küçük değil. */
export const TOUCH = 48;
