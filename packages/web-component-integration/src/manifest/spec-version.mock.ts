import type { SpecVersion } from './spec-version.js';

export const anySpecVersion: SpecVersion = {
  major: 0,
  minor: 0,
  patch: 0,
};

export const specVersionWith = (props: Partial<SpecVersion>) => ({
  ...anySpecVersion,
  ...props,
});
