import type { Page } from './reader';

/**
 * Web yalnızca geliştirme önizlemesi içindir; okuyucu Android modülüdür.
 * Testler sonucu `window.__reader` ile verebilir.
 */
interface Fake { pages?: Page[]; vectors?: number[][] }
const fake = () => (globalThis as { __reader?: Fake }).__reader;
export const readerAvailable = true;
const need = <T,>(v: T | undefined): Promise<T> => (v ? Promise.resolve(v) : Promise.reject(new Error('Fotoğraf ve PDF okuma yalnızca Android uygulamasında çalışır.')));
export const recognizeText = (_uri: string) => need(fake()?.pages);
export const readPdf = (_uri: string) => need(fake()?.pages);
export const embedFood = (_uri: string) => need(fake()?.vectors);
