import { isAuthenticationStatus } from './authentication-status.setting.js';

describe('isAuthenticationStatus', () => {
  it.each(['unauthenticated', 'online-authenticated', 'offline-authenticated'])(
    'accepts "%s"',
    status => {
      expect(isAuthenticationStatus(status)).toBe(true);
    },
  );

  it.each([
    ['an unknown status', 'authenticated'],
    ['an uppercase status', 'UNAUTHENTICATED'],
    ['a constant key instead of its value', 'ONLINE'],
    ['an empty string', ''],
    ['null', null],
    ['undefined', undefined],
    ['a boolean', true],
    ['an object', { status: 'unauthenticated' }],
  ])('rejects %s', (_description, data) => {
    expect(isAuthenticationStatus(data)).toBe(false);
  });
});
