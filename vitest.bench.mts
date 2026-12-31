import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@assets': path.resolve(import.meta.dirname, 'assets'), '@': path.resolve(import.meta.dirname, 'src') } },
  test: { include: ['tests/bench-run/*.bench.ts'] },
});
