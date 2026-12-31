import { openDatabaseAsync } from 'expo-sqlite';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { Database } from '@/db/database';
import { migrate } from '@/db/schema';
import { today } from '@/domain/dates';

const DbContext = createContext<Database | null>(null);
export const DbProvider = ({ db, children }: { db: Database; children: ReactNode }) => <DbContext.Provider value={db}>{children}</DbContext.Provider>;

export async function openDatabase(name = 'defter.db') {
  const raw = await openDatabaseAsync(name);
  await migrate(raw);
  return new Database(raw);
}

export function useDb() {
  const db = useContext(DbContext);
  if (!db) throw new Error('DbProvider eksik');
  return db;
}

/**
 * Sorguyu çalıştırır ve veritabanına her yazmadan sonra tazeler. İlk yüklemede undefined döner.
 * `deps` değişince eski sonuç, yenisi gelene kadar ekranda kalır (titreme olmaz).
 */
export function useLive<T>(query: (db: Database) => Promise<T>, deps: unknown[]): T | undefined {
  const db = useDb();
  const [data, setData] = useState<T>();
  const run = useRef(0);
  useEffect(() => {
    let alive = true;
    const load = () => {
      const id = ++run.current;
      query(db).then(
        (result) => alive && id === run.current && setData(() => result),
        (error) => { if (__DEV__) console.error('Sorgu hatası', error); },
      );
    };
    load();
    const off = db.subscribe(load);
    return () => {
      alive = false;
      off();
    };
    // query her render'da yeni; yeniden çalıştırmayı deps belirler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, ...deps]);
  return data;
}

/** Bugünün tarihi; gece yarısı veya uygulama öne gelince güncellenir. */
export function useToday() {
  const [day, setDay] = useState(today);
  useEffect(() => {
    const tick = () => setDay(today());
    const timer = setInterval(tick, 30_000);
    const sub = AppState.addEventListener('change', tick);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return day;
}
