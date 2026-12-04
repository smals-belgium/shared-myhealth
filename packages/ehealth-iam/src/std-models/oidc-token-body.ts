export type GrantType =
  | 'authorization_code'
  | 'client_credentials'
  | 'refresh_token'
  | 'urn:ietf:params:oauth:grant-type:device_code'
  | 'urn:ietf:params:oauth:grant-type:token-exchange';

export type OidcTokenBody = {
  readonly grant_type: GrantType;
  readonly client_id: string;
  readonly client_secret?: string;
};
