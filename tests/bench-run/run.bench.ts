import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { bench } from '../bench';

it('ölçüm', async () => {
  const { report, failed } = await bench();
  writeFileSync('bench-report.txt', `${report}\n`);
  expect(failed).toEqual([]);
}, 120_000);
