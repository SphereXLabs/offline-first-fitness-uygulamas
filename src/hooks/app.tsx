import { createContext, useContext } from 'react';
import type { Database } from '@/db/database';
import type { Accent } from '@/domain/accents';
import type { Lang } from '@/i18n';

/** Uygulama geneli durum: dil ve örnek veri kipi. Kök düzen sağlar. */
export interface AppState {
  lang: Lang;
  changeLanguage: (l: Lang) => Promise<void>;
  /** Etkin vurgu rengi; süresi bitmişse sarı */
  accent: Accent;
  colorsUntil: number;
  /** Rengi ayarlardan yeniden okuyup uygular */
  applyAccent: () => Promise<void>;
  /** Gerçek defter; örnek kipte de renk seçimi buraya yazılır */
  mainDb: Database;
  demo: boolean;
  /** Örnek verili ayrı veritabanını açar; gerçek kayıtlara dokunulmaz. */
  startDemo: () => Promise<void>;
  stopDemo: () => Promise<void>;
}
export const AppContext = createContext<AppState | null>(null);
export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error('AppContext eksik');
  return app;
}
