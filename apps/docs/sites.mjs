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
    image: 'vitals.svg',
    description:
      'Lit web components implementing the MyHealth design system: component reference, live demos and design tokens.',
  },
  {
    slug: 'web-component-integration',
    app: 'docs-wci',
    title: 'Web Component Integration',
    image: 'web-component-integration.svg',
    description:
      'Types and guidelines for building web components that integrate with the MyHealth host application.',
  },
  {
    slug: 'ehealth-iam',
    app: 'docs-ehealth-iam',
    title: 'eHealth IAM',
    image: 'ehealth-iam.svg',
    description:
      "Type support for eHealth's OIDC implementation: tokens, claims and profile models.",
  },
];
