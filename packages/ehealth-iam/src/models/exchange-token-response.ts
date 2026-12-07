import { OidcTokenResponse } from '../std-models/oidc-token-response.js';

/**
 * The full response from the EHealth token exchange service
 */
export type ExchangeTokenResponse = Required<
  Omit<
    OidcTokenResponse,
    'token_type' | 'authorization_details' | 'id_token' | 'refresh_token'
  >
> & {
  token_type: 'bearer';
};
