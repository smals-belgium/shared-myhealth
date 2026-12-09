import type { HostEventTarget } from './host-event-target.js';
import { accessToken, idToken } from './host-services.js';
import type { HostServices } from './host-services.js';
import { anyOfflineDataStorage } from './offline-data-storage.mock.js';

export const anyHostServices: HostServices = {
  cacheDataStorage: new Map(),
  offlineDataStorage: anyOfflineDataStorage,
  events: new EventTarget() as unknown as HostEventTarget,
  getAccessToken: () => Promise.resolve(accessToken('')),
  getIdToken: () => Promise.resolve(idToken('')),
  patchContactInfo: () => [],
};

export const hostServicesWith = (props: Partial<HostServices>) => ({
  ...anyHostServices,
  ...props,
});
