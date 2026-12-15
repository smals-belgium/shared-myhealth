import { getTsProgram, typeParserPlugin } from '@wc-toolkit/type-parser';

// Exposes `@childof <tag>[, <tag>…]` as a `childOf` array on the declaration so docs can nest
// building-block elements under the component they belong to.
function childOfPlugin() {
  return {
    name: 'child-of',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node)) return;
      const parents = ts
        .getJSDocTags(node)
        .filter(t => t.tagName.text === 'childof')
        .flatMap(t =>
          (typeof t.comment === 'string' ? t.comment : '').split(/[\s,]+/),
        )
        .filter(Boolean);
      if (!parents.length) return;
      const decl = moduleDoc.declarations?.find(
        d => d.name === node.name?.text,
      );
      if (decl) decl.childOf = parents;
    },
  };
}

// Exposes `@alias <name>[, <name>…]` as an `aliases` array on the declaration. These are
// alternative names for the component (e.g. "switch" for the slide toggle) used by docs search.
function aliasPlugin() {
  return {
    name: 'alias',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node)) return;
      const aliases = ts
        .getJSDocTags(node)
        .filter(t => t.tagName.text === 'alias')
        .flatMap(t =>
          (typeof t.comment === 'string' ? t.comment : '').split(/\s*,\s*/),
        )
        .map(a => a.trim())
        .filter(Boolean);
      if (!aliases.length) return;
      const decl = moduleDoc.declarations?.find(
        d => d.name === node.name?.text,
      );
      if (decl) decl.aliases = aliases;
    },
  };
}

// Exposes `@status <stable|experimental|…>` as a `status` string on the declaration so docs can
// flag components that are not stable yet.
function statusPlugin() {
  return {
    name: 'status',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node)) return;
      const tag = ts.getJSDocTags(node).find(t => t.tagName.text === 'status');
      if (!tag || typeof tag.comment !== 'string') return;
      const decl = moduleDoc.declarations?.find(
        d => d.name === node.name?.text,
      );
      if (decl) decl.status = tag.comment.trim();
    },
  };
}

// Exposes `@group <name>` on a class member as a `group` string on the manifest member. Docs use it
// to separate properties without a visual impact (e.g. `a11y`, `form`) from the main controls.
function groupPlugin() {
  return {
    name: 'group',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node)) return;
      const decl = moduleDoc.declarations?.find(
        d => d.name === node.name?.text,
      );
      if (!decl) return;
      for (const member of node.members) {
        const group = ts
          .getJSDocTags(member)
          .find(t => t.tagName.text === 'group');
        const name = member.name?.getText();
        if (!group || !name || typeof group.comment !== 'string') continue;
        const entry = decl.members?.find(m => m.name === name && !m.static);
        if (entry) entry.group = group.comment.trim();
      }
    },
  };
}

export default {
  globs: ['src/**/*.ts'],
  exclude: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
  outdir: './dist',
  litelement: true,

  overrideModuleCreation({ ts, globs }) {
    const program = getTsProgram(ts, globs, 'tsconfig.lib.json');
    return program
      .getSourceFiles()
      .filter(sf => globs.find(glob => sf.fileName.includes(glob)));
  },

  plugins: [
    typeParserPlugin(),
    childOfPlugin(),
    aliasPlugin(),
    groupPlugin(),
    statusPlugin(),
  ],
};
