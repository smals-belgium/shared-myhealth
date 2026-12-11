import type { JwtClaims } from '../std-claims/jwt-claims.js';
import type { KeycloakClaims } from '../std-claims/keycloak-claims.js';
import type { OAuthClaims } from '../std-claims/oauth-claims.js';
import type { OidcIdClaims } from '../std-claims/oidc-id-claims.js';
import type { OidcStandardClaims } from '../std-claims/oidc-standard-claims.js';

import type { LocaleClaim } from './locale-claim.js';
import type { MayActClaim } from './may-act-claim.js';
import type { UserProfileClaim } from './user-profile-claim.js';

/**
 * Decoded `AccessToken`
 * Contains links to other profiles through their `ssin`s, but no additional profile information.
 *
 * And yes, ehealth is mixing access and ID claims into one object.
 */
export type AccessClaims = Required<
  Pick<JwtClaims, 'aud' | 'iat' | 'iss' | 'jti' | 'exp'>
> &
  Required<
    Pick<
      OidcStandardClaims,
      'sub' | 'name' | 'given_name' | 'family_name' | 'preferred_username'
    >
  > &
  Required<Pick<OidcIdClaims, 'sid' | 'auth_time' | 'azp'>> &
  Required<Pick<OAuthClaims, 'scope'>> &
  Required<Pick<KeycloakClaims, 'allowed-origins' | 'resource_access'>> & {
    /** Social security identification number */
    ssin: string;

    /**
     * User's language as ISO-2.
     *
     * This overrides OIDC standards:
     * `locale` is an OIDC standard claim, but the format should be `en-US` or `en_US` according to the spec.
     * EHealth only returns the language code, so `en`.
     */
    locale: LocaleClaim;

    /**
     * For the main user, this contains basic information.
     * It changes after profile switching though.
     * @see {@link models/exchange-token-response!ExchangeTokenResponse}
     */
    userProfile: UserProfileClaim;

    /**
     * Links to mandates and children of this profile.
     *
     * This overrides OAuth standards:
     * `may_act` is a single object `{ sub, iss }` according to RFC 8693.
     * EHealth returns an array of profiles, each with an additional `userProfile`.
     */
    may_act?: MayActClaim[];
  };
