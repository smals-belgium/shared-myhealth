import { isUserContactInfo } from './user-contact-info.js';

describe('isUserContactInfo', () => {
  it.each([
    ['an empty object', {}],
    ['an email only', { email: 'jane@example.com' }],
    [
      'a phone number with dial code',
      { dialCode: '+32', phoneNumber: '470123456' },
    ],
    [
      'email and phone',
      { email: 'jane@example.com', dialCode: '+32', phoneNumber: '470123456' },
    ],
  ])('accepts %s', (_description, data) => {
    expect(isUserContactInfo(data)).toBe(true);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', '{"email":"jane@example.com"}'],
    ['a number', 42],
    ['a non-string email', { email: 42 }],
    ['a dial code without phone number', { dialCode: '+32' }],
    ['a phone number without dial code', { phoneNumber: '470123456' }],
    ['a non-string dial code', { dialCode: 32, phoneNumber: '470123456' }],
    ['a non-string phone number', { dialCode: '+32', phoneNumber: 470123456 }],
    ['an unknown property', { foo: 'bar' }],
    [
      'valid contact info with an unknown property',
      { email: 'jane@example.com', foo: 'bar' },
    ],
    [
      'a valid phone with an invalid email',
      { email: null, dialCode: '+32', phoneNumber: '470123456' },
    ],
  ])('rejects %s', (_description, data) => {
    expect(isUserContactInfo(data)).toBe(false);
  });
});
