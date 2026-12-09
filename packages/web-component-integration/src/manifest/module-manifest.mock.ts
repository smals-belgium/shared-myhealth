import { anyComponentManifest } from './component-manifest.mock.js';
import { family } from './family.js';
import type { MyHealthModuleManifest } from './module-manifest.js';
import { anySpecVersion } from './spec-version.mock.js';

export const anyModuleManifest: MyHealthModuleManifest = {
  specVersion: anySpecVersion,
  family: family(''),
  components: [anyComponentManifest],
};

export const moduleManifestWith = (props: Partial<MyHealthModuleManifest>) => ({
  ...anyModuleManifest,
  ...props,
});
