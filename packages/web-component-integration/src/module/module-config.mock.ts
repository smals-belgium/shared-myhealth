import { anyHostServices, anyHostSettings } from '../test.js';

import type { MyHealthModuleConfig } from './module-config.js';

export const anyMyHealthModuleConfig: MyHealthModuleConfig = {
  settings: anyHostSettings,
  services: anyHostServices,
};

export const myHealthModuleConfigWith = (
  props: Partial<MyHealthModuleConfig>,
) => ({
  ...anyMyHealthModuleConfig,
  ...props,
});
