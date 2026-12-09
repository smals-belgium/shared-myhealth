import type { MyHealthComponentManifest } from './component-manifest.js';

export const anyComponentManifest: MyHealthComponentManifest = {
  tagName: '',
};

export const componentManifestWith = (
  props: Partial<MyHealthComponentManifest>,
) => ({
  ...anyComponentManifest,
  ...props,
});
