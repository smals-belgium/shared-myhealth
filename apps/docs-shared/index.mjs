import path from 'node:path';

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

const REPO_URL = 'https://github.com/smals-belgium/shared-myhealth';

/**
 * Applies the configuration shared by every docs app: path prefix, shared
 * layouts/styles, filters and (for the root site) the site registry.
 *
 * @param {object} config Eleventy config
 * @param {object} options
 * @param {Array<{slug: string}>} [options.sites] Sub-site registry exposed as
 *   `docsSites`. Only needed by the root (landing) site.
 * @param {string} [options.slug] Sub-site slug. Omit for the root (landing) site.
 * @param {boolean} [options.theme] Copy the vitals theme (tokens + fonts) to
 *   `assets/vitals/`. Disable for apps that vendor the whole vitals bundle.
 * @returns Eleventy return value (dirs, pathPrefix, template engines)
 */
export function configureDocs(config, { slug, theme = true, sites = [] } = {}) {
  // GitHub Pages serves project sites from `/<repo-name>/`, set via the deploy
  // workflow. Sub-sites live in a subfolder of that root.
  const rootPrefix = normalizePrefix(process.env.DOCS_PATH_PREFIX || '/');
  const pathPrefix = slug ? `${rootPrefix}${slug}/` : rootPrefix;

  config.addFilter('formatDate', isoString =>
    dateFormatter.format(new Date(isoString)),
  );

  config.addFilter('hasUrl', (pages, url) =>
    pages.some(page => page.url === url),
  );

  config.addGlobalData(
    'docsSites',
    sites.map(site => ({ ...site, url: `${rootPrefix}${site.slug}/` })),
  );
  config.addGlobalData('docsRootUrl', rootPrefix);
  config.addGlobalData('docsSlug', slug ?? null);
  config.addGlobalData(
    'docsRepoUrl',
    slug ? `${REPO_URL}/tree/main/packages/${slug}` : REPO_URL,
  );

  // Nunjucks only searches the app's own includes dir; add the shared one so
  // apps can `{% extends "base.njk" %}`.
  config.on('eleventy.engine.njk', ({ environment }) => {
    environment.loaders[0].searchPaths.push(path.join(sharedDir, '_includes'));
  });

  if (theme) {
    const vitalsDist = path.join(
      sharedDir,
      '..',
      '..',
      'packages',
      'vitals',
      'dist',
    );
    config.addPassthroughCopy({
      [path.join(vitalsDist, 'theme.css')]: 'assets/vitals/theme.css',
      [path.join(vitalsDist, 'assets', 'fonts')]: 'assets/vitals/assets/fonts',
    });
  }

  config.addPassthroughCopy({
    [path.join(sharedDir, 'assets', 'img')]: 'assets/img',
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
