import fs from 'node:fs';
import path from 'node:path';

import { loadMarkdownPages } from '../../../docs-shared/markdown.mjs';

const packageDir = path.join(
  import.meta.dirname,
  '..',
  '..',
  '..',
  '..',
  'packages',
  'web-component-integration',
);

export default function () {
  const guidelines = fs
    .readdirSync(path.join(packageDir, 'guidelines'))
    .filter(name => name.endsWith('.md'))
    .sort();

  const navTitle = title => {
    const short = title.replace(/^guidelines?\s+(on|for)\s+/i, '');
    return short.charAt(0).toUpperCase() + short.slice(1);
  };

  const pages = loadMarkdownPages({
    packageDir,
    files: [
      {
        file: 'README.md',
        section: 'General',
        permalink: '',
        title: 'Introduction',
      },
      { file: 'MIGRATION.md', section: 'General' },
      { file: 'CHANGELOG.md', section: 'General' },
      {
        file: 'README-component.template.md',
        section: 'General',
        permalink: 'component-readme-template',
        title: 'Component README template',
      },
      ...guidelines.map(name => ({
        file: `guidelines/${name}`,
        section: 'Guidelines',
        ...(name.startsWith('00-') ? { permalink: '', title: 'Overview' } : {}),
      })),
    ],
  }).map(p => {
    const number = /\/guidelines\/0*(\d+)-/.exec(p.source)?.[1];
    const label = navTitle(p.title);
    return {
      ...p,
      navTitle:
        number && number !== '' && p.title !== 'Overview'
          ? `${number}. ${label}`
          : label,
    };
  });

  const sections = [...new Set(pages.map(p => p.section))].map(name => ({
    name,
    pages: pages.filter(p => p.section === name),
  }));

  const { version } = JSON.parse(
    fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'),
  );

  return { pages, sections, version };
}
