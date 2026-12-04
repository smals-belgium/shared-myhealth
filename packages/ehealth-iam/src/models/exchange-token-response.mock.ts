import type { ExchangeTokenResponse } from './exchange-token-response.js';

export const anyExchangeTokenResponse: ExchangeTokenResponse = {
  access_token: '',
  token_type: 'bearer',
  expires_in: 0,
  scope: '',
};

export const exchangeTokenResponseWith = (
  props: Partial<ExchangeTokenResponse>,
) => ({
  ...anyExchangeTokenResponse,
  ...props,
});
