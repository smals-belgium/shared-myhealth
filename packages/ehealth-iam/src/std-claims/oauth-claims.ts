/**
 * Identifies the party authorized to act on behalf of the subject.
 *
 * @see https://datatracker.ietf.org/doc/html/rfc8693#section-4.4
 */
export type OAuthMayActClaim = {
  /** Subject identifier of the authorized party */
  sub?: string;

  /** Issuer of the authorized party's subject identifier */
  iss?: string;

  [claim: string]: unknown;
};

/**
 * Standard OAuth 2.0 claims for JWT access tokens.
 *
 * @see https://datatracker.ietf.org/doc/html/rfc9068#section-2.2.3
 * @see https://datatracker.ietf.org/doc/html/rfc8693#section-4.2
 */
export type OAuthClaims = {
  /**
   * Space separated string of OAuth scopes
   *
   * @see https://datatracker.ietf.org/doc/html/rfc6749#section-3.3
   */
  scope?: string;

  /**
   * The party that is authorized to act on behalf of the subject. A single object according to the RFC.
   *
   * @see https://datatracker.ietf.org/doc/html/rfc8693#section-4.4
   */
  may_act?: OAuthMayActClaim;
};
