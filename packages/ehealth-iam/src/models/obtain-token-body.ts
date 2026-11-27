import { OidcTokenBody } from '../std-models/oidc-token-body.js';

export type ObtainTokenBody = OidcTokenBody & {
  readonly grant_type: 'authorization_code';
  readonly code: string;
  readonly code_verifier: string;
  readonly redirect_uri: string;
};
