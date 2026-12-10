/**
 * Registry of all documentation sub-sites. Each entry corresponds to an
 * `apps/docs-<slug>` Eleventy app that is built separately and merged into
 * the single deployable by `apps/docs`.
 */
export const sites = [
  {
    slug: 'vitals',
    app: 'docs-vitals',
    title: 'Vitals',
    description:
      'Lit web components implementing the MyHealth design system: component reference, live demos and design tokens.',
  },
];
