import { OidcTokenBody } from '../std-models/oidc-token-body.js';

export type RefreshTokenBody = OidcTokenBody & {
  readonly grant_type: 'refresh_token';
  readonly refresh_token: string;
};
