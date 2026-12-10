import path from 'node:path';

import { sites } from './sites.mjs';

export { sites };

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Brussels',
});

const sharedDir = import.meta.dirname;

/** Normalizes to a prefix that starts and ends with a single `/`. */
function normalizePrefix(prefix) {
  return `/${prefix.split('/').filter(Boolean).join('/')}/`.replace('//', '/');
}

/**
 * Applies the configuration shared by every docs app: path prefix, shared
 * layouts/styles, filters and the site registry.
 *
 * @param {object} config Eleventy config
 * @param {object} options
 * @param {string} [options.slug] Sub-site slug. Omit for the root (landing) site.
 * @returns Eleventy return value (dirs, pathPrefix, template engines)
 */
export function configureDocs(config, { slug } = {}) {
  // GitHub Pages serves project sites from `/<repo-name>/`, set via the deploy
  // workflow. Sub-sites live in a subfolder of that root.
  const rootPrefix = normalizePrefix(process.env.DOCS_PATH_PREFIX || '/');
  const pathPrefix = slug ? `${rootPrefix}${slug}/` : rootPrefix;

  config.addFilter('formatDate', isoString =>
    dateFormatter.format(new Date(isoString)),
  );

  config.addGlobalData(
    'docsSites',
    sites.map(site => ({ ...site, url: `${rootPrefix}${site.slug}/` })),
  );
  config.addGlobalData('docsRootUrl', rootPrefix);
  config.addGlobalData('docsSlug', slug ?? null);

  // Nunjucks only searches the app's own includes dir; add the shared one so
  // apps can `{% extends "base.njk" %}`.
  config.on('eleventy.engine.njk', ({ environment }) => {
    environment.loaders[0].searchPaths.push(path.join(sharedDir, '_includes'));
  });

  config.addPassthroughCopy({
    [path.join(sharedDir, 'styles')]: 'styles',
  });

  return {
    pathPrefix,
    dir: {
      input: 'src',
      includes: '_includes',
      data: '_data',
      output: 'dist',
    },
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk',
  };
}
