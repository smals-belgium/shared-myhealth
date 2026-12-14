import path from 'node:path';

import { configureDocs } from '../docs-shared/index.mjs';
import { sites } from './sites.mjs';

export default function (config) {
  config.addPassthroughCopy({
    [path.join(import.meta.dirname, 'assets', 'img', 'packages')]:
      'assets/img/packages',
  });

  return configureDocs(config, { sites });
}
