import fs from 'node:fs';
import path from 'node:path';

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

/**
 * Describes the control for a documented CSS custom property: a select of
 * matching theme variables when the property fits a known family, otherwise a text input.
 */
function toCssProperty(prop, themeGroups) {
  const rawDefault = prop.default?.trim() ?? '',
    varDefault = /^var\((--mh-[a-z0-9-]+)\)$/u.exec(rawDefault)?.[1],
    group =
      (varDefault && groupOfVariable(varDefault)) || groupFromName(prop.name),
    options = group ? (themeGroups[group] ?? []) : [];

  return {
    name: prop.name,
    description: prop.description ?? '',
    rawDefault,
    kind: options.length ? 'select' : 'text',
    isColor: Boolean(group?.startsWith('color-')),
    options,
    defaultOption: varDefault && options.includes(varDefault) ? varDefault : '',
  };
}

function buildElement(decl, themeGroups) {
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
      toCssProperty(prop, themeGroups),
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
      dirMap.get(dir).push(buildElement(decl, themeGroups));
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
