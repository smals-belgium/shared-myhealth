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
      'web-component-integration',
      '**',
      '*.md',
    ),
  );

  config.addPassthroughCopy({
    [path.join(
      import.meta.dirname,
      '..',
      '..',
      'packages',
      'web-component-integration',
      'README-component.template.md',
    )]: 'downloads/README-component.template.md',
  });

  config.addPassthroughCopy({
    [path.join(import.meta.dirname, 'assets', 'img', 'packages')]:
      'assets/img/packages',
  });

  return configureDocs(config, { slug: 'web-component-integration' });
}
