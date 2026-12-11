import { InvalidTokenError, jwtDecode } from 'jwt-decode';

import type { AccessClaims } from './claims/access-claims.js';
import type { ExchangedAccessClaims } from './claims/exchanged-access-claims.js';
import type { OidcIdClaims } from './std-claims/oidc-id-claims.js';

// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-parameters -- either this or casting
const decodeToken = <Claims>(
  token: string,
): Claims | InvalidTokenError | Error => {
  try {
    return jwtDecode<Claims>(token);
  } catch (error: unknown) {
    if (error instanceof InvalidTokenError) return error;
    return new Error('unknown JWT decoding error');
  }
};

/**
 * Decodes the JWT token, validates it and returns a typed `IdClaims` object.
 * If the token is invalid, an Error is returned instead.
 *
 * @example
 * ```ts
 * const idClaims = decodeIdToken(response.id_token);
 *
 * if (idClaims instanceof Error) console.error(idClaims);
 * else console.log(idClaims.ssin);
 * ```
 */
export const decodeIdToken = decodeToken<OidcIdClaims>;

/**
 * Decodes the JWT token, validates it and returns a typed `AccessClaims` or `ExchangedAccessClaims` object.
 * If the token is invalid, an Error is returned instead.
 *
 * @example
 * ```ts
 * const accessClaims = decodeAnyAccessToken(response.access_token);
 *
 * if (accessClaims instanceof Error)
 *  console.error(accessClaims);
 * else if ('children' in accessClaims.userProfile)
 *  console.log('child profile', accessClaims.userProfile.children[0].ssin);
 * else if ('mandators' in accessClaims.userProfile)
 *  console.log('mandate profile', accessClaims.userProfile.mandators[0].ssin);
 * else console.log('main profile', accessClaims.userProfile.ssin);
 * ```
 */
export const decodeAnyAccessToken = decodeToken<
  AccessClaims | ExchangedAccessClaims
>;

/**
 * Decodes the JWT token, validates it and returns a typed `AccessClaims` object.
 * If the token is invalid, an Error is returned instead.
 *
 * @example
 * ```ts
 * const accessClaims = decodeAccessToken(response.access_token);
 *
 * if (accessClaims instanceof Error) console.error(accessClaims);
 * else console.log(accessClaims?.may_act.sub);
 * ```
 */
export const decodeAccessToken = decodeToken<AccessClaims>;

/**
 * Decodes the JWT token, validates it and returns a typed `ExchangedAccessClaims` object.
 * If the token is invalid, an Error is returned instead.
 *
 * @example
 * ```ts
 * const accessClaims = decodeExchangedAccessToken(response.access_token);
 *
 * if (accessClaims instanceof Error) console.error(accessClaims);
 * else console.log(
 *  'children' in accessClaims.userProfile
 *    ? accessClaims.userProfile.children[0]
 *    : accessClaims.userProfile.mandators[0]
 * );
 * ```
 */
export const decodeExchangedAccessToken = decodeToken<ExchangedAccessClaims>;
