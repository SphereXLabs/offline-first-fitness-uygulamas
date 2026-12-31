/**
 * SQLite üzerinde ince bir katman.
 *
 * - Yazmalar tek bir kuyruktan geçer: iki ekran aynı anda yazsa da transaction'lar iç içe girmez.
 * - Her başarılı yazma aboneleri uyarır; ekranlar `useLive` ile kendini tazeler.
 * - `RawDriver`, expo-sqlite'ın SQLiteDatabase arayüzünün alt kümesidir; testlerde node:sqlite takılır.
 */
export type SqlValue = string | number | null;

export interface RawDriver {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlValue[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, params: SqlValue[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: SqlValue[]): Promise<T | null>;
  closeAsync?(): Promise<void>;
}

/** Hem Database hem de transaction içindeki bağlam bunu sağlar. */
export interface Queryable {
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  get<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  run(sql: string, params?: SqlValue[]): Promise<{ lastInsertRowId: number; changes: number }>;
}

export class Database implements Queryable {
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<() => void>();

  constructor(readonly raw: RawDriver) {}

  all<T>(sql: string, params: SqlValue[] = []) {
    return this.raw.getAllAsync<T>(sql, params);
  }

  get<T>(sql: string, params: SqlValue[] = []) {
    return this.raw.getFirstAsync<T>(sql, params);
  }

  /** Bekleyen yazmalar bittikten sonra kapatır. */
  close(): Promise<void> {
    return this.enqueue(async () => this.raw.closeAsync?.());
  }

  run(sql: string, params: SqlValue[] = []) {
    return this.enqueue(() => this.raw.runAsync(sql, params));
  }

  /** Ya hepsi ya hiçbiri. Geri çağırım içinde YALNIZCA verilen `t` kullanılmalı (aksi halde kuyruk kilitlenir). */
  tx<T>(work: (t: Queryable) => Promise<T>): Promise<T> {
    const t: Queryable = {
      all: (sql, params = []) => this.raw.getAllAsync(sql, params),
      get: (sql, params = []) => this.raw.getFirstAsync(sql, params),
      run: (sql, params = []) => this.raw.runAsync(sql, params),
    };
    return this.enqueue(async () => {
      await this.raw.execAsync('BEGIN IMMEDIATE');
      try {
        const result = await work(t);
        await this.raw.execAsync('COMMIT');
        return result;
      } catch (error) {
        await this.raw.execAsync('ROLLBACK').catch(() => {});
        throw error;
      }
    });
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const result = this.queue.then(job);
    this.queue = result.then(
      () => this.listeners.forEach((l) => l()),
      () => {},
    );
    return result;
  }
}
