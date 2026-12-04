import type { IdClaims } from './id-claims.js';
import { anyUserProfileClaim } from './user-profile-claim.mock.js';

export const anyIdClaims: IdClaims = {
  sub: '',
  iss: '',
  aud: '',
  exp: 0,
  iat: 0,
  userProfile: anyUserProfileClaim,
};

export const idClaimsWith = (props: Partial<IdClaims>) => ({
  ...anyIdClaims,
  ...props,
});
