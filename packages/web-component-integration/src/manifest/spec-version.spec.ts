import { SpecVersion } from './spec-version.js';

describe('SpecVersion', () => {
  describe('parse', () => {
    it.each([
      ['6.0.0', { major: 6, minor: 0, patch: 0 }],
      ['1.2.3', { major: 1, minor: 2, patch: 3 }],
      ['10.20.30', { major: 10, minor: 20, patch: 30 }],
    ])('parses %s', (version, expected) => {
      expect(SpecVersion.parse(version)).toEqual(expected);
    });

    it.each(['6.0.1-pre.0', '6.0.1-rc.1+build.5', '6.0.1+build.5'])(
      'drops the suffix of %s',
      version => {
        expect(SpecVersion.parse(version)).toEqual({
          major: 6,
          minor: 0,
          patch: 1,
        });
      },
    );

    it.each(['', '6', '6.0', 'v6.0.0', '6.0.x', 'latest'])(
      'throws for invalid version "%s"',
      version => {
        expect(() => SpecVersion.parse(version)).toThrow(
          'Invalid semver version',
        );
      },
    );
  });

  describe('stringify', () => {
    it.each([
      [{ major: 6, minor: 0, patch: 0 }, '6.0.0'],
      [{ major: 10, minor: 20, patch: 30 }, '10.20.30'],
    ])('stringifies %o', (version, expected) => {
      expect(SpecVersion.stringify(version)).toBe(expected);
    });

    it('round-trips with parseSpecVersion', () => {
      const version = { major: 3, minor: 14, patch: 15 };

      expect(SpecVersion.parse(SpecVersion.stringify(version))).toEqual(
        version,
      );
    });
  });
});
