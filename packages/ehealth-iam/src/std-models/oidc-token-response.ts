export type OidcTokenResponse = {
  /** The access token issued by the authorization server */
  readonly access_token: string;

  /** The lifetime in seconds of the access token. */
  readonly expires_in?: number;

  readonly authorization_details?: AuthorizationDetails[];

  readonly id_token?: string;

  /** The refresh token, which can be used to obtain new access tokens using the same authorization grant. */
  readonly refresh_token?: string;

  /**
   * The scope of the access token.
   * Optional if identical to the scope requested by the client; required otherwise.
   */
  readonly scope?: string;

  /** The type of the token issued. */
  readonly token_type: 'bearer' | 'dpop' | Lowercase<string>;
};

export type AuthorizationDetails = {
  readonly type: string;
  readonly locations?: string[];
  readonly actions?: string[];
  readonly datatypes?: string[];
  readonly privileges?: string[];
  readonly identifier?: string;
};
