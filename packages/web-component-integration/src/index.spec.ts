import { version } from '.';

describe('index', () => {
  it('exposes the injected version as a SpecVersion', () => {
    expect(version).toEqual({
      major: expect.any(Number),
      minor: expect.any(Number),
      patch: expect.any(Number),
    });
  });
});
