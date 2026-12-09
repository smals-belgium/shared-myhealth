import { settingsChangeEvent } from './settings-change.event.js';
import type { SettingsChangeEventDetail } from './settings-change.event.js';

export const anySettingsChangeEventDetail: SettingsChangeEventDetail = {
  setting: 'userLanguage',
  value: 'en',
};

export const settingsChangeEventDetailWith = (
  props: Partial<SettingsChangeEventDetail>,
) => ({
  ...anySettingsChangeEventDetail,
  ...props,
});

export const anySettingsChangeEvent = settingsChangeEvent(
  anySettingsChangeEventDetail,
);
