import { anyUserProfileClaim } from '../claims/user-profile-claim.mock.js';

import { ProfileResponse } from './profile-response.js';

export const anyProfileResponse: ProfileResponse = anyUserProfileClaim;

export const profileResponseWith = (props: Partial<ProfileResponse>) => ({
  ...anyProfileResponse,
  ...props,
});
