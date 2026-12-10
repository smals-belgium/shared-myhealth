import path from 'node:path';

import { configureDocs } from '../../tools/docs-shared/index.mjs';

export default function (config) {
  const vitalsDist = path.join(
    import.meta.dirname,
    '..',
    '..',
    'packages',
    'vitals',
    'dist',
  );

  // The landing page only needs the design tokens and fonts; the full vitals
  // bundle ships with the vitals sub-site.
  config.addPassthroughCopy({
    [path.join(vitalsDist, 'theme.css')]: 'assets/vitals/theme.css',
    [path.join(vitalsDist, 'assets', 'fonts')]: 'assets/vitals/assets/fonts',
  });

  return configureDocs(config);
}
