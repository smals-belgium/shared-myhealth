/// <reference types='vitest' />
import * as path from 'path';

import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { viteStaticCopy } from 'vite-plugin-static-copy';

import pkg from './package.json' with { type: 'json' };
import { SpecVersion } from './src/manifest/spec-version.js';

export default defineConfig(() => ({
  root: import.meta.dirname,
  define: { LIB_VERSION: JSON.stringify(SpecVersion.parse(pkg.version)) },
  cacheDir: '../../node_modules/.vite/packages/web-component-integration',
  plugins: [
    dts({
      entryRoot: 'src',
      tsconfigPath: path.join(import.meta.dirname, 'tsconfig.lib.json'),
      pathsToAliases: false,
    }),
    viteStaticCopy({
      targets: [{ src: '../../LICENSE.md', dest: './dist/' }],
    }),
  ],
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    lib: {
      entry: {
        index: 'src/index.ts',
        testing: 'src/test.ts',
      },
      // Change this to the formats you want to support.
      // Don't forget to update your package.json as well.
      formats: ['es' as const],
    },
    rolldownOptions: {
      // External packages that should not be bundled into your library.
      external: [],
    },
  },
  test: {
    name: 'web-component-integration',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/packages/web-component-integration',
      provider: 'v8' as const,
    },
  },
}));
