import fs from 'node:fs';
import path from 'node:path';

import { loadMarkdownPages } from '../../../docs-shared/markdown.mjs';
import { loadApiPages } from '../../../docs-shared/typedoc.mjs';

const packageDir = path.join(
  import.meta.dirname,
  '..',
  '..',
  '..',
  '..',
  'packages',
  'ehealth-iam',
);

export default async function () {
  const readme = (
    await loadMarkdownPages({
      packageDir,
      files: [
        {
          file: 'README.md',
          section: 'General',
          permalink: '',
          title: 'Introduction',
        },
      ],
    })
  ).map(p => ({ ...p, navTitle: p.title }));
  const pages = [
    ...readme,
    ...(await loadApiPages({
      slug: 'ehealth-iam',
      packageDir,
      groupLabels: {
        claims: 'eHealth claims',
        models: 'eHealth models',
        'std claims': 'Standard claims',
        'std models': 'Standard models',
      },
    })),
  ];

  const sections = [...new Set(pages.map(p => p.section))].map(name => ({
    name,
    pages: pages.filter(p => p.section === name),
  }));

  const { version } = JSON.parse(
    fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8'),
  );

  return { pages, sections, version };
}
