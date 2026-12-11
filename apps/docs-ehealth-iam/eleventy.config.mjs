import path from 'node:path';

import { configureDocs } from '../docs-shared/index.mjs';

export default function (config) {
  // Rebuild when the package's markdown changes during `serve`.
  config.addWatchTarget(
    path.join(
      import.meta.dirname,
      '..',
      '..',
      'packages',
      'ehealth-iam',
      '**',
      '*.md',
    ),
  );

  return configureDocs(config, { slug: 'ehealth-iam' });
}
