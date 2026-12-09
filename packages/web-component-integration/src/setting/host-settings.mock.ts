import type { HostSettings } from './host-settings.js';
import { anyUserContactInfo } from './user-contact-info.mock.js';

export const anyHostSettings: HostSettings = {
  configName: 'dev',
  userLanguage: 'en',
  crashReportingEnabled: false,
  isOfflineAuthenticated: false,
  offlineDataStorageEnabled: false,
  authenticationStatus: 'unauthenticated',
  userContactInfo: anyUserContactInfo,
};

export const hostSettingsWith = (props: Partial<HostSettings>) => ({
  ...anyHostSettings,
  ...props,
});
