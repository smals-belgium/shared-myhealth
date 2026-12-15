import fs from 'node:fs';
import path from 'node:path';

import { build } from 'esbuild';

import { configureDocs } from '../docs-shared/index.mjs';

export default function (config) {
  const workspaceRoot = path.join(import.meta.dirname, '..', '..');

  const componentsDist = path.join(workspaceRoot, 'packages', 'vitals', 'dist');

  config.addPassthroughCopy({ [componentsDist]: 'assets/vitals' });
  const imagesDir = path.join(
    import.meta.dirname,
    'assets',
    'img',
    'components',
  );
  config.addPassthroughCopy({ [imagesDir]: 'assets/img/components' });
  // Slugs that have a card image; components without one render an empty card.
  config.addGlobalData(
    'componentImages',
    fs.existsSync(imagesDir)
      ? fs
          .readdirSync(imagesDir)
          .filter(file => file.endsWith('.png'))
          .map(file => path.basename(file, '.png'))
      : [],
  );
  // The live code snippets are highlighted in the browser with shiki, so bundle it for the static site.
  const generatedDir = path.join(import.meta.dirname, '.generated');
  config.on('eleventy.before', () =>
    build({
      entryPoints: [path.join(import.meta.dirname, 'shiki-snippet.entry.mjs')],
      outfile: path.join(generatedDir, 'shiki-snippet.js'),
      bundle: true,
      format: 'esm',
      minify: true,
      logLevel: 'warning',
    }),
  );
  config.addPassthroughCopy({
    [path.join(generatedDir, 'shiki-snippet.js')]:
      'assets/vendor/shiki-snippet.js',
  });
  config.addPassthroughCopy('src/styles');
  config.addPassthroughCopy('src/scripts');

  // vitals's dist build treats `lit` (and its sub-packages) as an
  // external dependency, so its bare `import 'lit'` specifiers only resolve
  // in a bundler-based consumer (Vite, Angular, ...). Docs is a plain static
  // site with no bundler, so we vendor lit's own package folders here and
  // resolve the bare specifiers via an import map (see layout.njk).
  for (const pkg of [
    'lit',
    'lit-html',
    'lit-element',
    '@lit/reactive-element',
    '@lit/context',
  ]) {
    config.addPassthroughCopy({
      [path.join(workspaceRoot, 'node_modules', pkg)]: `assets/vendor/${pkg}`,
    });
  }

  // Rebuild the docs when the vitals build output (including its custom
  // elements manifest and CSS) changes, so a running `serve` reflects
  // vitals edits.
  config.addWatchTarget(componentsDist);

  return configureDocs(config, { slug: 'vitals', theme: false });
}
