import { OidcTokenResponse } from '../std-models/oidc-token-response.js';

export type ObtainTokenResponse = Required<
  Omit<OidcTokenResponse, 'token_type' | 'authorization_details'>
> & {
  token_type: 'bearer';
  refresh_expires_in: number;
  'not-before-policy': number;
  session_state: string;
};
