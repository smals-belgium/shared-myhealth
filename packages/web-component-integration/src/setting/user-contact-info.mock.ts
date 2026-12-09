/* eslint-disable @typescript-eslint/no-explicit-any -- because everything is optional in UserContactInfo */
import type { UserContactInfo } from './user-contact-info.js';

export const anyUserContactInfo: UserContactInfo = {};

export const userContactInfoWith = (
  props: Partial<UserContactInfo>,
): UserContactInfo => ({
  ...anyUserContactInfo,
  ...(props as any),
});
