import { family } from '../manifest/family.js';
import { anySpecVersion } from '../manifest/spec-version.mock.js';

import { versionMismatchEvent } from './version-mismatch.event.js';
import type { VersionMismatchEventDetail } from './version-mismatch.event.js';

export const anyVersionMismatchEventDetail: VersionMismatchEventDetail = {
  level: 'major',
  hostVersion: anySpecVersion,
  moduleVersion: anySpecVersion,
  family: family(''),
};

export const versionMismatchEventDetailWith = (
  props: Partial<VersionMismatchEventDetail>,
) => ({
  ...anyVersionMismatchEventDetail,
  ...props,
});

export const anyVersionMismatchEvent = versionMismatchEvent(
  anyVersionMismatchEventDetail,
);
