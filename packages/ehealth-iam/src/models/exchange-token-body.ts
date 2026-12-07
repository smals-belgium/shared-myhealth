import { OidcTokenBody } from '../std-models/oidc-token-body.js';

export type ExchangeTokenBody = OidcTokenBody & {
  readonly grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange';
  readonly requested_token_type: 'urn:ietf:params:oauth:token-type:access_token';
  readonly subject_token_type: 'urn:ietf:params:oauth:token-type:access_token';
  readonly subject_token: string;
  readonly requested_profile: 'citizen' | (string & Record<string, never>);
};
