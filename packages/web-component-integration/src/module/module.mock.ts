import { anyModuleManifest } from '../manifest/module-manifest.mock.js';

import type { MyHealthModule } from './module.js';

export const anyMyHealthModule: MyHealthModule = {
  manifest: anyModuleManifest,
  bootstrap: () => undefined,
};

export const myHealthModuleWith = (props: Partial<MyHealthModule>) => ({
  ...anyMyHealthModule,
  ...props,
});
