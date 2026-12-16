import fs from 'node:fs';
import path from 'node:path';

import postcss from 'postcss';
import valueParser from 'postcss-value-parser';

/** @typedef {'boolean' | 'number' | 'select' | 'text'} ControlKind */

/** Parse string literal options from a parsedType string like "'a' | 'b'" */
function parseOptions(parsedTypeText) {
  const regex = /'([^']+)'/g;
  const options = [];
  let match = regex.exec(parsedTypeText);
  while (match) {
    options.push(match[1]);
    match = regex.exec(parsedTypeText);
  }
  return options;
}

function cleanDefault(raw) {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/** @returns {ControlKind} */
function inferControlKind(member) {
  const parsed = member.parsedType?.text ?? '';
  const type = member.type?.text ?? '';
  const def = cleanDefault(member.default);

  if (type === 'boolean' || def === 'true' || def === 'false') return 'boolean';
  if (type === 'number' || /^\d+(?:\.\d+)?$/.test(def)) return 'number';
  if (parsed.includes("'")) return 'select';
  if (type.includes('|') && /'[^']+'/.test(type)) return 'select';

  return 'text';
}

function toProperty(member) {
  if (member.kind !== 'field') return null;
  if (member.readonly) return null;
  // Only public, instance, decorated (`@property`) members are component
  // properties; the analyzer gives those an `attribute` entry.
  if (member.privacy === 'private' || member.privacy === 'protected')
    return null;
  if (member.static || member.name.startsWith('#')) return null;
  if (member.attribute === undefined) return null;

  const parsedText = member.parsedType?.text ?? '';
  const options = parseOptions(parsedText);

  return {
    name: member.name,
    attribute: member.attribute ?? member.name,
    kind: inferControlKind(member),
    type: member.type?.text ?? 'unknown',
    parsedType: parsedText,
    defaultValue: cleanDefault(member.default),
    description: member.description ?? '',
    options,
    reflects: member.reflects ?? false,
    group: member.group ?? '',
  };
}

/** Theme variable families offered as options for a custom property control. */
const THEME_GROUPS = {
  'color-type': /^color-[a-z]+-type/u,
  'color-fill': /^color-[a-z]+-fill/u,
  'color-border': /^color-[a-z]+-border/u,
  space: /^space-/u,
  radius: /^border-radius/u,
  'border-width': /^border-width-/u,
  height: /^form-control-height-/u,
};

/** Reads the `--mh-*` variables the theme defines, grouped by family. */
function loadThemeGroups(themeCssPath) {
  if (!fs.existsSync(themeCssPath)) return {};
  const css = fs.readFileSync(themeCssPath, 'utf8'),
    names = [
      ...new Set([...css.matchAll(/(--mh-[a-z0-9-]+)\s*:/gu)].map(m => m[1])),
    ];
  return Object.fromEntries(
    Object.entries(THEME_GROUPS).map(([group, regex]) => [
      group,
      names.filter(name => regex.test(name.slice('--mh-'.length))),
    ]),
  );
}

function groupOfVariable(name) {
  const bare = name.replace(/^--mh-/u, '');
  return (
    Object.entries(THEME_GROUPS).find(([, regex]) => regex.test(bare))?.[0] ??
    null
  );
}

/** Guesses the variable family from the property name, for properties without a `var(--mh-…)` default. */
function groupFromName(name) {
  const suffix = name.replace(/^--mh-[a-z-]+?__/u, '');
  if (suffix.startsWith('color') || suffix.endsWith('color')) {
    if (/border|focus/u.test(suffix)) return 'color-border';
    if (/type|icon|close|chevron|indicator/u.test(suffix)) return 'color-type';
    return 'color-fill';
  }
  if (suffix === 'size-space') return 'space';
  if (suffix === 'size-border-radius') return 'radius';
  if (suffix === 'size-height') return 'height';
  return null;
}

/** Collapses the whitespace of a (possibly multi-line) CSS value. */
const tidyValue = value =>
  value
    .replace(/\s+/gu, ' ')
    .replace(/\(\s+/gu, '(')
    .replace(/\s+\)/gu, ')')
    .trim();

/** Fallback of every `var(--mh-…, fallback)` in a value; the first one per token is kept. */
function collectFallbacks(value, into) {
  valueParser(value).walk(node => {
    if (node.type !== 'function' || node.value !== 'var') return;
    const [name, ...rest] = node.nodes,
      comma = rest.findIndex(n => n.type === 'div' && n.value === ',');
    if (!name?.value.startsWith('--mh-') || comma === -1) return;
    const fallback = tidyValue(valueParser.stringify(rest.slice(comma + 1)));
    if (fallback && !into.has(name.value)) into.set(name.value, fallback);
  });
}

/**
 * How a selector applies to a component in its default state: -1 when it does not, otherwise a
 * specificity rank. `:host` and selectors targeting the shadow content apply; `:host([attr='x'])`
 * only when `x` is the attribute's default, and `:host(mh-tag)` only for one of the folder's tags.
 */
function defaultSpecificity(selector, info) {
  let rank = -1;
  for (const part of selector.split(',').map(s => s.trim())) {
    if (part === ':host') rank = Math.max(rank, 0);
    else if (!/^:host\(.*\)$/u.test(part)) rank = Math.max(rank, 0);
    else {
      const inner = part.slice(':host('.length, -1).trim(),
        attr = /^\[([a-z-]+)\s*=\s*['"]?([^'"\]]+?)['"]?\]$/u.exec(inner);
      if (info.tags.has(inner) || (attr && info.attrs[attr[1]] === attr[2]))
        rank = Math.max(rank, 1);
    }
  }
  return rank;
}

/** Substitutes private and context variables so a default ends up as a plain value or theme variable. */
function resolveValue(value, scope, depth = 0) {
  if (depth > 8) return value;
  const parsed = valueParser(value);
  parsed.walk(node => {
    if (node.type !== 'function' || node.value !== 'var') return;
    const [name, ...rest] = node.nodes,
      comma = rest.findIndex(n => n.type === 'div' && n.value === ','),
      fallback =
        comma === -1
          ? ''
          : tidyValue(valueParser.stringify(rest.slice(comma + 1)));
    let resolved;
    if (scope.has(name.value)) resolved = scope.get(name.value);
    else if (name.value.startsWith('--__') || name.value.includes('__'))
      resolved = fallback;
    if (resolved === undefined || resolved === '') return;
    node.type = 'word';
    node.value = resolveValue(resolved, scope, depth + 1);
  });
  return tidyValue(parsed.toString());
}

/**
 * Reads the default of every public custom property from a component folder's CSS (plus the
 * shared `core` CSS), so the docs never duplicate it. Only rules that apply to the component in its
 * default state count: the token's declaration, or the fallback in `var(--mh-token, fallback)`
 * (private variable pattern), with private and context variables resolved.
 */
function readCssDefaults(dirs, info) {
  const scope = new Map(),
    ranks = new Map(),
    fallbacks = new Map();
  for (const dir of dirs) {
    const files = fs
      .readdirSync(dir, { recursive: true })
      .filter(file => file.endsWith('.css'))
      .sort();
    for (const file of files) {
      postcss
        .parse(fs.readFileSync(path.join(dir, file), 'utf8'))
        .walkDecls(decl => {
          const rule = decl.parent;
          if (rule?.type !== 'rule') return;
          const rank = defaultSpecificity(rule.selector, info);
          if (rank < 0) return;
          collectFallbacks(decl.value, fallbacks);
          const hostOnly = rule.selector
            .split(',')
            .every(part => /^:host(\(.*\))?$/u.test(part.trim()));
          if (
            decl.prop.startsWith('--') &&
            hostOnly &&
            rank >= (ranks.get(decl.prop) ?? -1)
          ) {
            scope.set(decl.prop, tidyValue(decl.value));
            ranks.set(decl.prop, rank);
          }
        });
    }
  }
  const defaults = new Map();
  for (const token of new Set([...fallbacks.keys(), ...scope.keys()])) {
    if (!token.startsWith('--mh-') || !token.includes('__')) continue;
    const raw = scope.get(token) ?? fallbacks.get(token);
    defaults.set(token, resolveValue(raw, scope));
  }
  return defaults;
}

/**
 * Default CSS values per component folder, keyed by token. `folders` maps a folder to its tags and
 * the default of each attribute, which decide which attribute-scoped rules apply by default.
 */
function loadCssDefaults(srcDir, folders) {
  if (!fs.existsSync(srcDir)) return new Map();
  const coreDir = path.join(srcDir, 'core');
  return new Map(
    [...folders].map(([name, info]) => [
      name,
      readCssDefaults(
        [path.join(srcDir, name), coreDir].filter(
          (dir, i, all) => fs.existsSync(dir) && all.indexOf(dir) === i,
        ),
        info,
      ),
    ]),
  );
}

/** Tags and attribute defaults of every component folder, from the manifest. */
function loadFolderInfo(manifest) {
  const folders = new Map();
  for (const mod of manifest.modules) {
    for (const decl of mod.declarations ?? []) {
      if (!decl.tagName) continue;
      const parts = mod.path.split('/'),
        dir = parts.length >= 2 ? parts[1] : parts[0];
      if (!folders.has(dir)) folders.set(dir, { tags: new Set(), attrs: {} });
      const info = folders.get(dir);
      info.tags.add(decl.tagName);
      for (const member of decl.members ?? [])
        if (member.attribute && member.default !== undefined)
          info.attrs[member.attribute] ??= cleanDefault(member.default);
    }
  }
  return folders;
}

/** The default from the component's own CSS, else from any other component folder. */
function cssDefaultOf(token, dir, cssDefaults) {
  return (
    cssDefaults.get(dir)?.get(token) ??
    [...cssDefaults.values()].find(defaults => defaults.has(token))?.get(token)
  );
}

/**
 * Describes the control for a documented CSS custom property: a select of
 * matching theme variables when the property fits a known family, otherwise a text input.
 */
function toCssProperty(prop, themeGroups, cssDefault) {
  const rawDefault = cssDefault ?? prop.default?.trim() ?? '',
    varDefault = /^var\((--mh-[a-z0-9-]+)\)$/u.exec(rawDefault)?.[1],
    group =
      (varDefault && groupOfVariable(varDefault)) || groupFromName(prop.name),
    options = group ? (themeGroups[group] ?? []) : [],
    defaultOption =
      varDefault && options.includes(varDefault) ? varDefault : '';

  return {
    name: prop.name,
    description: prop.description ?? '',
    rawDefault,
    kind: options.length && (!rawDefault || defaultOption) ? 'select' : 'text',
    isColor: Boolean(group?.startsWith('color-')),
    options,
    defaultOption,
  };
}

function buildElement(decl, themeGroups, dir, cssDefaults) {
  const allProperties = (decl.members ?? []).map(toProperty).filter(Boolean);
  // Properties tagged with `@group` have no visual impact; they are kept
  // separately and not shown as controls for now.
  const properties = allProperties.filter(p => !p.group);
  const groupedProperties = allProperties.filter(p => p.group);

  return {
    tag: decl.tagName,
    childOf: decl.childOf,
    aliases: decl.aliases ?? [],
    status: decl.status ?? '',
    className: decl.name,
    description: decl.description ?? '',
    properties,
    groupedProperties,
    slots: (decl.slots ?? []).filter(s => s.name !== undefined),
    events: (decl.events ?? []).filter(e => e.description),
    eventNames: (decl.events ?? [])
      .filter(e => e.description)
      .map(e => e.name)
      .filter(name => /^[a-z][a-z0-9-]*$/.test(name ?? '')),
    cssParts: decl.cssParts ?? [],
    cssProperties: (decl.cssProperties ?? []).map(prop =>
      toCssProperty(
        prop,
        themeGroups,
        cssDefaultOf(prop.name, dir, cssDefaults),
      ),
    ),
  };
}

export default function () {
  const rootDir = path.join(import.meta.dirname, '..', '..', '..', '..');
  const manifestPath = path.join(
    rootDir,
    'packages',
    'vitals',
    'dist',
    'custom-elements.json',
  );

  if (!fs.existsSync(manifestPath)) {
    console.warn(
      '[docs] custom-elements.json not found — run generate-manifest first.',
    );
    return { generatedAt: new Date().toISOString(), components: [] };
  }

  const themeGroups = loadThemeGroups(
    path.join(rootDir, 'packages', 'vitals', 'dist', 'theme.css'),
  );
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const cssDefaults = loadCssDefaults(
    path.join(rootDir, 'packages', 'vitals', 'src'),
    loadFolderInfo(manifest),
  );

  // Group declarations by component directory
  const dirMap = new Map();

  for (const mod of manifest.modules) {
    for (const decl of mod.declarations ?? []) {
      if (!decl.tagName) continue;

      // Extract component dir from module path: "src/button/button.ts" → "button"
      const parts = mod.path.split('/');
      const dir = parts.length >= 2 ? parts[1] : parts[0];

      if (!dirMap.has(dir)) {
        dirMap.set(dir, []);
      }
      dirMap.get(dir).push(buildElement(decl, themeGroups, dir, cssDefaults));
    }
  }

  // Child elements are documented on each parent's page
  const dirOfTag = new Map();
  for (const [dir, elements] of dirMap) {
    for (const el of elements) dirOfTag.set(el.tag, dir);
  }
  for (const [dir, elements] of [...dirMap]) {
    // Only handle a child from its home folder, so it isn't copied again from a parent it was already added to
    for (const el of elements.filter(
      e => e.childOf?.length && dirOfTag.get(e.tag) === dir,
    )) {
      const parentDirs = new Set(
        el.childOf.map(tag => dirOfTag.get(tag)).filter(Boolean),
      );
      for (const parentDir of parentDirs) {
        if (parentDir !== dir) dirMap.get(parentDir).push(el);
      }
      if (parentDirs.size && !parentDirs.has(dir)) {
        elements.splice(elements.indexOf(el), 1);
      }
    }
    if (!elements.length) dirMap.delete(dir);
  }

  const components = [];

  for (const [dir, allElements] of dirMap) {
    // Child components are not shown for now; they are still attached above so they can be reinstated later
    const elements = allElements.filter(e => !e.childOf?.length);
    const summary = elements[0]?.description || `Documentation for ${dir}.`;

    const tags = elements.filter(e => !e.childOf?.length).map(e => e.tag);
    const aliases = [...new Set(elements.flatMap(e => e.aliases))];

    components.push({
      name: dir,
      slug: dir,
      summary,
      elements,
      tags,
      primary:
        elements.find(e => e.tag === `mh-${dir}`) ??
        elements.find(e => !e.childOf),
      aliases,
      experimental: elements.some(
        e => !e.childOf?.length && e.status === 'experimental',
      ),
      searchText: [dir, ...tags, ...aliases].join(' ').toLowerCase(),
      sourceDir: `packages/vitals/src/${dir}`,
    });
  }

  components.sort((a, b) => a.name.localeCompare(b.name));

  return {
    generatedAt: new Date().toISOString(),
    components,
  };
}
