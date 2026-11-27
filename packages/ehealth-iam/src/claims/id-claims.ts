import type { OidcIdClaims } from '../std-claims/oidc-id-claims.js';

import type { UserProfileClaim } from './user-profile-claim.js';

/**
 * Decoded `IdToken`
 * Carries the same `userProfile` claim as the access token.
 */
export type IdClaims = OidcIdClaims & {
  userProfile: UserProfileClaim;
};
