import type { OfflineDataStorage } from './offline-data-storage.js';

export const anyOfflineDataStorage: OfflineDataStorage = {
  get: () => Promise.resolve(null),
  set: () => Promise.resolve(),
  delete: () => Promise.resolve(),
};

export const offlineDataStorageWith = (props: Partial<OfflineDataStorage>) => ({
  ...anyOfflineDataStorage,
  ...props,
});
