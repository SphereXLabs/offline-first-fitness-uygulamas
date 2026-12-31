import { requireNativeModule } from 'expo';

/** Belge/fotoğraf okuma (modules/local-reader). Tamamı cihazda; ağ kullanılmaz. */
/** Konumlar sayfa boyutuna oranlıdır; slope = yazının eğimi (aynı oranlı eksenlerde dy/dx). */
export interface OcrLine { text: string; x: number; y: number; w: number; h: number; slope?: number }
export type Page = { text: string } | { lines: OcrLine[] };

const Native = requireNativeModule<{
  recognizeText(uri: string): Promise<Page[]>;
  readPdf(uri: string): Promise<Page[]>;
  embedFood(uri: string): Promise<number[][]>;
}>('LocalReader');

export const readerAvailable = true;
export const recognizeText = (uri: string) => Native.recognizeText(uri);
export const readPdf = (uri: string) => Native.readPdf(uri);
export const embedFood = (uri: string) => Native.embedFood(uri);
