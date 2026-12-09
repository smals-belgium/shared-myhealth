import { isConfigName } from './config-name.setting.js';

describe('isConfigName', () => {
  it.each(['dev', 'int', 'acc', 'prod', 'demo'])('accepts "%s"', name => {
    expect(isConfigName(name)).toBe(true);
  });

  it.each([
    ['an unknown name', 'staging'],
    ['an uppercase name', 'PROD'],
    ['an empty string', ''],
    ['a name with whitespace', ' dev'],
    ['null', null],
    ['undefined', undefined],
    ['a number', 1],
    ['an object', { name: 'dev' }],
  ])('rejects %s', (_description, data) => {
    expect(isConfigName(data)).toBe(false);
  });
});
