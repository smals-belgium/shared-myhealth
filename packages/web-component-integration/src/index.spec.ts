import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { version } from '.';

describe('index', () => {
  it('exposes the version from package.json', () => {
    const pkg = JSON.parse(
      readFileSync(join(import.meta.dirname, '../package.json'), 'utf8'),
    ) as { version: string };

    expect(version).toBe(pkg.version);
  });
});
