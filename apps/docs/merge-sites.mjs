import fs from 'node:fs';
import path from 'node:path';

import { sites } from '../../tools/docs-shared/sites.mjs';

const target = path.join(import.meta.dirname, 'dist');

for (const { slug, app } of sites) {
  const source = path.join(import.meta.dirname, '..', app, 'dist');
  if (!fs.existsSync(source)) {
    throw new Error(`[docs] ${app} has not been built (missing ${source}).`);
  }
  fs.cpSync(source, path.join(target, slug), { recursive: true });
  console.log(`[docs] merged ${app} -> dist/${slug}`);
}
