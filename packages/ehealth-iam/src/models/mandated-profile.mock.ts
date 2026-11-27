import { anyUserProfileClaim } from '../claims/user-profile-claim.mock.js';

import type { MandatedProfile } from './mandated-profile.js';

export const anyMandatedProfile: MandatedProfile = {
  ...anyUserProfileClaim,
  name: '',
  serviceNames: [],
};

export const mandatedProfileWith = (props: Partial<MandatedProfile>) => ({
  ...anyMandatedProfile,
  ...props,
});
