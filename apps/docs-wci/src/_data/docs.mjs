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

export default async function () {
  const guidelines = fs
    .readdirSync(path.join(packageDir, 'guidelines'))
    .filter(name => name.endsWith('.md'))
    .sort();

  const navTitle = title => {
    const short = title.replace(/^guidelines?\s+(on|for)\s+/i, '');
    return short.charAt(0).toUpperCase() + short.slice(1);
  };

  const pages = (
    await loadMarkdownPages({
      packageDir,
      downloads: ['README-component.template.md'],
      files: [
        {
          file: 'README.md',
          section: 'General',
          permalink: '',
          title: 'Introduction',
        },
        { file: 'MIGRATION.md', section: 'General' },
        { file: 'CHANGELOG.md', section: 'General' },
        ...guidelines.map(name => ({
          file: `guidelines/${name}`,
          section: 'Guidelines',
          ...(name.startsWith('00-')
            ? { permalink: '', title: 'Overview' }
            : {}),
        })),
      ],
    })
  ).map(p => {
    const number = /\/guidelines\/0*(\d+)-/.exec(p.source)?.[1];
    const label = navTitle(p.title);
    const h2 = p.html.indexOf('<h2');
    return {
      ...p,
      htmlHead: h2 === -1 ? p.html : p.html.slice(0, h2),
      htmlTail: h2 === -1 ? '' : p.html.slice(h2),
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

  const cardDefs = [
    {
      source: 'guidelines/00-guidelines.md',
      image: 'wci-guidelines.svg',
      title: 'Guidelines',
      description:
        'Rules and conventions for building web components that integrate with the host application.',
    },
    {
      source: 'CHANGELOG.md',
      image: 'wci-changelog.svg',
      title: 'Changelog',
      description: 'What changed in each release of the package.',
    },
    {
      source: 'MIGRATION.md',
      image: 'wci-migration.svg',
      title: 'Migration guide',
      description: 'How to upgrade between major versions.',
    },
  ];
  const introCards = cardDefs.map(card => ({
    ...card,
    url: pages.find(p => p.source.endsWith(card.source))?.url,
  }));

  return { pages, sections, version, introCards };
}
