/**
 * MuscleWiki içeriği uygulamaya gömülmez; yalnızca tarayıcıda açılır.
 * İki kaynağın hareket adları birebir eşleşmediği için varsayılan, site içi aramadır.
 * Kullanıcı doğru sayfayı bulunca adresini sabitleyebilir (exercise.external_url).
 */
export const muscleWikiUrl = (e: { name: string; externalUrl: string | null }) =>
  (e.externalUrl && normalizeMuscleWikiUrl(e.externalUrl)) || `https://www.google.com/search?q=${encodeURIComponent(`site:musclewiki.com ${e.name}`)}`;

/** Yalnızca https ve musclewiki.com; geçersizse null. */
export function normalizeMuscleWikiUrl(input: string): string | null {
  const m = input.trim().match(/^(?:https?:\/\/)?((?:www\.)?musclewiki\.com(?:\/\S*)?)$/i);
  return m ? `https://${m[1]}` : null;
}
