import { isUserLanguage } from './user-language.setting.js';

describe('isUserLanguage', () => {
  it.each(['en', 'fr', 'nl', 'de'])('accepts "%s"', language => {
    expect(isUserLanguage(language)).toBe(true);
  });

  it.each([
    ['an unsupported language', 'es'],
    ['an uppercase code', 'EN'],
    ['an empty string', ''],
    ['a locale', 'en-GB'],
    ['null', null],
    ['undefined', undefined],
    ['a number', 1],
    ['an object', { language: 'en' }],
  ])('rejects %s', (_description, data) => {
    expect(isUserLanguage(data)).toBe(false);
  });
});
