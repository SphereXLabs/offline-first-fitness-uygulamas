/** Değeri ilk istendiğinde kurar, sonra saklar. Dil tabloları açılışı yavaşlatmasın diye. */
export const lazy = <T,>(make: () => T) => {
  let box: { v: T } | undefined;
  return () => (box ??= { v: make() }).v;
};
/** Her anahtarı ayrı ayrı, ilk okunduğunda kurulan kayıt: seçilmeyen dilin tablosu hiç hazırlanmaz. */
export const lazyRecord = <K extends string, T>(makers: Record<K, () => T>) => {
  const out = {} as Record<K, T>;
  for (const k of Object.keys(makers) as K[]) Object.defineProperty(out, k, { enumerable: true, get: lazy(makers[k]) });
  return out;
};
