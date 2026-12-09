import { anyUserContactInfo } from '../setting/user-contact-info.mock.js';

import type { WebComponent } from './web-component.types.js';

export const anyWebComponent: WebComponent = {
  configName: 'dev',
  userLanguage: 'en',
  crashReportingEnabled: false,
  isOfflineAuthenticated: false,
  offlineDataStorageEnabled: false,
  authenticationStatus: 'unauthenticated',
  userContactInfo: anyUserContactInfo,
  dispatchEvent: () => true,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
};

export const webComponentWith = (props: Partial<WebComponent>) => ({
  ...anyWebComponent,
  ...props,
});
