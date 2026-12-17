import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { format, resolveConfig } from 'prettier';
import ts from 'typescript';

import { loadMarkdownPages } from './markdown.mjs';

const workspaceRoot = path.join(import.meta.dirname, '..', '..');

/** `settings-change.event` -> `settingsChange event` */
function prettify(name) {
  return name
    .split('.')
    .map(part => part.replace(/-(\w)/g, (_, c) => c.toUpperCase()))
    .join(' ');
}

/**
 * Source files that make up the public API: everything the barrel re-exports.
 * The barrel itself is included too, for any declarations it has of its own.
 */
function publicEntryPoints(barrel) {
  const files = [...fs.readFileSync(barrel, 'utf8').matchAll(REEXPORT)]
    .map(([, target]) =>
      path.resolve(path.dirname(barrel), target.replace(/\.js$/, '.ts')),
    )
    .filter(file => fs.existsSync(file));
  return [...new Set(files), barrel];
}

const REEXPORT =
  /^export\s+(?:type\s+)?(?:\*|\{[^}]*\})\s+from\s+'(\.[^']+)'/gm;

/**
 * TypeDoc renders type parameters, parameter types and return types as inline
 * code under their own headings. Turn those lines into code blocks, like the
 * signatures.
 */
function typesToCodeBlocks(markdown) {
  // Inline markdown to plain text: code spans are literal, the rest is unescaped.
  const plain = line =>
    line
      .replace(/\\`/g, '\uE000')
      .replace(/\[((?:[^\]\\]|\\.)*)\]\([^)]*\)/g, '$1')
      .split(/(`+)(.+?)\1(?!`)/)
      .map((part, i) => {
        const position = i % 3;
        if (position === 0) return part.replace(/\\(.)/g, '$1');
        if (position === 1) return '';
        return part.replace(/^ (.*) $/, '$1');
      })
      .join('')
      .replace(/\uE000/g, '`')
      .replace(/\*extends\*/g, 'extends');
  const lines = markdown.split('\n');
  const result = [];
  let inFence = false;
  let sectionLevel = 0;
  let expectType = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('```')) inFence = !inFence;
    const heading = !inFence && /^(#+) (.*)$/.exec(line);
    if (heading) {
      const [, hashes, text] = heading;
      const level = hashes.length;
      if (/^(Parameters|Type Parameters|Returns)$/.test(text)) {
        sectionLevel = level;
        expectType = text === 'Returns';
      } else if (sectionLevel && (level > sectionLevel || level === 6)) {
        // TypeDoc caps heading depth at 6, so items can share the section's level.
        expectType = true;
      } else {
        sectionLevel = 0;
        expectType = false;
      }
    } else if (!inFence && expectType && line.trim()) {
      expectType = false;
      const block = [line];
      while (lines[i + 1]?.trim()) block.push(lines[++i]);
      // TypeDoc indents union members; they belong at the start of the line.
      result.push(
        '```ts',
        ...block.map(line => plain(line).replace(/^ {2}\|/, '|')),
        '```',
      );
      continue;
    }
    result.push(line);
  }
  return result.join('\n');
}

/**
 * TypeScript loses the identity of aliases like `type A = Readonly<{ … }>` in
 * unions and type predicates, so TypeDoc prints their expanded body. Collect
 * the non-generic aliases, so those bodies can be swapped back for their name.
 */
function collectAliases(markdowns) {
  const aliases = [];
  for (const markdown of markdowns) {
    for (const [, name, body] of markdown.matchAll(
      /^```ts\ntype (\w+) = ([\s\S]*?);\n```/gm,
    )) {
      const chars = [...body.replace(/[\s;,]/g, '')];
      if (chars.length < 20) continue;
      const pattern = chars
        .map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('[\\s;,]*');
      aliases.push({
        name,
        length: chars.length,
        pattern: new RegExp(pattern),
      });
    }
  }
  return aliases.sort((a, b) => b.length - a.length);
}

function useAliasNames(markdown, aliases) {
  return markdown.replace(/^```ts\n([\s\S]*?)\n```/gm, (block, code) => {
    if (/^(export )?type \w+ =/.test(code)) return block;
    let result = code;
    for (const { name, pattern } of aliases) {
      result = result.replace(new RegExp(pattern, 'g'), () => name);
    }
    // A union of plain names fits on one line.
    const lines = result.split('\n');
    if (lines.length > 1 && lines.every(l => /^\s*\|\s*[\w.]+;?$/.test(l))) {
      result = lines.map(l => l.replace(/^\s*\|\s*|;$/g, '')).join(' | ');
    }
    return `\`\`\`ts\n${result}\n\`\`\``;
  });
}

/**
 * TypeDoc prints the checker's view of an alias (a branded `string & {…}` becomes
 * `string & object`). Replace each alias signature with the declaration as
 * written in the source, minus comments, formatted with the repo's Prettier config.
 */
async function useSourceDeclarations(markdown) {
  const pattern =
    /^### (\w+)\n\n```ts\ntype \1\b[\s\S]*?\n```\n\nDefined in: \[[^\]]*\]\([^)]*\/blob\/main\/([^#)]+)#L\d+\)/gm;
  let result = markdown;
  for (const [match, name, file] of markdown.matchAll(pattern)) {
    const absolute = path.join(workspaceRoot, file);
    if (!fs.existsSync(absolute)) continue;
    const source = ts.createSourceFile(
      absolute,
      fs.readFileSync(absolute, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    const node = source.statements.find(
      statement =>
        ts.isTypeAliasDeclaration(statement) && statement.name.text === name,
    );
    if (!node) continue;
    // Keep the author's line breaks; Prettier then only normalises the style.
    const printed = node
      .getText(source)
      .replace(/\/\*[\s\S]*?\*\/\s*/g, '')
      .replace(/^\s*\/\/.*\n/gm, '')
      // blank lines only separated documented members
      .replace(/\n\s*\n/g, '\n')
      .replace(/^export /, '');
    const formatted = await format(printed, {
      ...(await resolveConfig(absolute)),
      parser: 'typescript',
    });
    const declaration = `\`\`\`ts\n${formatted.trim()}\n\`\`\``;
    result = result.replace(match, () =>
      match.replace(/```ts\n[\s\S]*?\n```/, () => declaration),
    );
  }
  return result;
}

/**
 * TypeDoc lists `const f = g<T>` (an instantiation expression) under Variables.
 * Move constants of function type to the Functions section, as signatures.
 */
function constFunctionsToFunctions(markdown) {
  const section = /^## Variables\n\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(
    markdown,
  );
  if (!section) return markdown;
  const blocks = section[1].trim().split(/\n\*\*\*\n\n/);
  const kept = [];
  const moved = [];
  for (const block of blocks) {
    const head =
      /^### (\w+)\n\n```ts\nconst \1: \(([^)]*)\) =>\s*([\s\S]*?);\n```/.exec(
        block,
      );
    if (!head) {
      kept.push(block);
      continue;
    }
    const [signature, name, params, returns] = head;
    const flat = returns
      .replace(/^\s*\|\s*/, '')
      .replace(/\s*\n\s*\|\s*/g, ' | ');
    moved.push(
      block.replace(
        signature,
        () =>
          `### ${name}()\n\n\`\`\`ts\nfunction ${name}(${params}): ${flat};\n\`\`\``,
      ),
    );
  }
  if (!moved.length) return markdown;
  const join = list => list.join('\n\n***\n\n');
  const without = markdown.replace(section[0], () =>
    kept.length ? `## Variables\n\n${join(kept)}\n\n` : '',
  );
  const functions = /^## Functions\n\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(
    without,
  );
  if (functions) {
    return without.replace(
      functions[0],
      () =>
        `## Functions\n\n${functions[1].trimEnd()}\n\n***\n\n${join(moved)}\n\n`,
    );
  }
  return `${without.trimEnd()}\n\n## Functions\n\n${join(moved)}\n`;
}

/** Escapes backslashes first, then pipes, so the result is a valid table cell. */
const escapeCell = text => text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

const MAPPED = /^(Pick|Omit|Required|Partial|OneOf|NoneOf|NoneOrOneOf)$/;

/** Intersections built with Pick/Omit/Required/Partial/OneOf; Record is left alone. */
function isComposedType(node) {
  let intersection = false;
  let mapped = false;
  let record = false;
  (function walk(n) {
    if (ts.isIntersectionTypeNode(n)) intersection = true;
    if (ts.isTypeReferenceNode(n)) {
      const name = n.typeName.getText();
      if (MAPPED.test(name)) mapped = true;
      if (name === 'Record') record = true;
    }
    ts.forEachChild(n, walk);
  })(node.type);
  return intersection && mapped && !record;
}

/**
 * Composed aliases are hard to read as written. Replace TypeDoc's partial
 * "Type Declaration" with the resolved properties, as computed by the
 * checker, including where each one comes from.
 */
function resolveComposedTypes(markdown, program) {
  const checker = program.getTypeChecker();
  const pattern =
    /^### (\w+)\n\n```ts\ntype \1\b[\s\S]*?\n```\n\nDefined in: \[[^\]]*\]\([^)]*\/blob\/main\/([^#)]+)#L\d+\)/gm;
  let result = markdown;
  for (const [match, name, file] of markdown.matchAll(pattern)) {
    const source = program.getSourceFile(path.join(workspaceRoot, file));
    const node = source?.statements.find(
      statement =>
        ts.isTypeAliasDeclaration(statement) && statement.name.text === name,
    );
    if (!node || !isComposedType(node)) continue;

    const type = checker.getTypeAtLocation(node.name);
    const rows = checker
      .getPropertiesOfType(type)
      .map(property => {
        const declaration = property.declarations?.[0];
        const owner = declaration?.parent;
        const own =
          declaration?.getSourceFile() === source &&
          declaration.pos >= node.pos &&
          declaration.end <= node.end;
        let owning = owner;
        while (
          owning &&
          !ts.isTypeAliasDeclaration(owning) &&
          !ts.isInterfaceDeclaration(owning)
        )
          owning = owning.parent;
        const origin = own ? '' : owning?.name.getText();
        const optional = property.flags & ts.SymbolFlags.Optional;
        const propertyType = checker.getTypeOfSymbolAtLocation(property, node);
        const text = checker.typeToString(
          optional ? checker.getNonNullableType(propertyType) : propertyType,
          node,
          ts.TypeFormatFlags.NoTruncation,
        );
        // Inherited docs can be long (RFC quotes); keep the first sentence.
        const docs = ts.displayPartsToString(
          property.getDocumentationComment(checker),
        );
        const description = (
          own ? docs : docs.split(/(?<=[.!?])\s+(?=[A-Z])/)[0]
        ).replace(/\s*\n\s*/g, ' ');
        return {
          property: `\`${property.name}${optional ? '?' : ''}\``,
          type: `\`${escapeCell(text)}\``,
          from: origin ? `\`${origin}\`` : '',
          description: escapeCell(description),
        };
      })
      .sort((a, b) => a.property.localeCompare(b.property));
    if (!rows.length) continue;

    // The "From" column is only useful when some property is inherited.
    const columns = [
      ['Property', 'property'],
      ['Type', 'type'],
      ...(rows.some(row => row.from) ? [['From', 'from']] : []),
      ['Description', 'description'],
    ];
    const line = cells => `| ${cells.join(' | ')} |`;
    const table = `#### Properties\n\n${[
      line(columns.map(([title]) => title)),
      line(columns.map(() => '---')),
      ...rows.map(row => line(columns.map(([, key]) => row[key]))),
    ].join('\n')}\n\n`;
    const start = result.indexOf(match);
    const rest = result.slice(start + match.length);
    const end = rest.search(/^\*\*\*$|^## |(?![\s\S])/m);
    const body = rest
      .slice(0, end)
      .replace(/^#### Type Declaration\n[\s\S]*/m, '')
      .trimEnd();
    result = `${result.slice(0, start + match.length)}${body}\n\n${table}${rest.slice(end)}`;
  }
  return result;
}

/** Replaces TypeDoc's flat module list with one list per nav group. */
function writeGroupedIndex(file, entries) {
  const groups = new Map();
  for (const entry of entries) {
    if (entry.section === 'General') continue;
    groups.set(entry.section, [...(groups.get(entry.section) ?? []), entry]);
  }
  const rank = label => (label === 'Utilities' ? 1 : 0);
  const lists = [...groups]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([label, items]) => {
      const links = items
        .sort((a, b) => a.title.localeCompare(b.title))
        .map(item => `- [${item.title}](${item.file.replace(/^api\//, '')})`);
      return `## ${label.replace(/^\w/, c => c.toUpperCase())}\n\n${links.join('\n')}`;
    });
  const heading = /^# .*$/m.exec(fs.readFileSync(file, 'utf8'))[0];
  fs.writeFileSync(file, `${heading}\n\n${lists.join('\n\n')}\n`);
}

const kebab = name => name.replace(/([a-z\d])([A-Z])/g, '$1-$2').toLowerCase();

/**
 * Examples taken from the source docs rarely say which file they belong to.
 * Infer a title from a leading `// file.ext` comment (which is then dropped)
 * or from what the example exports; snippets without a clear home stay untitled.
 */
function titleExamples(markdown) {
  return markdown.replace(
    /^```(ts|js)\n([\s\S]*?)\n```$/gm,
    (match, lang, code) => {
      const comment = /^\/\/ ?([\w.-]+\.\w+)\n+/.exec(code);
      let title = comment?.[1];
      if (comment) code = code.slice(comment[0].length);
      title ??=
        /^export class (\w+)/m.exec(code)?.[1] &&
        `${kebab(/^export class (\w+)/m.exec(code)[1])}.${lang}`;
      title ??= /^export const (bootstrap|preFetch)\b/m.test(code)
        ? `index.${lang}`
        : undefined;
      title ??= /^export const manifest\b/m.test(code)
        ? `manifest.${lang}`
        : undefined;
      title ??= /^const (bootstrap|preFetch) =/m.exec(code)?.[1];
      if (title && !title.includes('.')) title = `${kebab(title)}.${lang}`;
      return title ? `\`\`\`${lang} title="${title}"\n${code}\n\`\`\`` : match;
    },
  );
}

/**
 * Code blocks can't contain markdown links, so link type names in the
 * highlighted HTML to the page that documents them.
 */
function linkSymbols(pages) {
  const targets = new Map();
  for (const page of pages) {
    for (const [, id, name] of page.html.matchAll(
      /<h3 id="([^"]+)">(\w+)<\/h3>/g,
    )) {
      if (!targets.has(name)) targets.set(name, { page, id });
    }
  }
  return pages.map(page => ({
    ...page,
    html: page.html.replace(/<pre class="shiki[\s\S]*?<\/pre>/g, block =>
      block.replace(
        /(>(?:type|interface|class|enum)<\/span>)?(<span style="color:#0097A7">)( ?)(\w+)(<\/span>)/g,
        (match, declaration, open, space, name, close) => {
          const target = targets.get(name);
          if (declaration || !target) return match;
          const from = page.permalink;
          const href = `${path.posix.relative(from, target.page.permalink) || '.'}/#${target.id}`;
          return `${open}${space}<a class="type-link" href="${href}">${name}</a>${close}`;
        },
      ),
    ),
  }));
}

/**
 * Generates API reference pages for a package with TypeDoc and renders them
 * like the other markdown pages. The generated markdown lives in a temp dir
 * and is never committed.
 *
 * @param {object} options
 * @param {string} options.slug Site slug, used for the temp dir.
 * @param {string} options.packageDir Absolute path of the package.
 * @param {string} [options.entryPoint] Relative to `packageDir`.
 * @param {string} [options.tsconfig] Relative to `packageDir`.
 * @param {Record<string, string>} [options.groupLabels] Nav labels by source directory name.
 * @returns one page per public source file, grouped by directory.
 */
export async function loadApiPages({
  slug,
  packageDir,
  entryPoint = 'src/index.ts',
  tsconfig = 'tsconfig.lib.json',
  groupLabels = {},
}) {
  const root = path.join(os.tmpdir(), 'myhealth-docs-api', slug);
  const out = path.join(root, 'api');
  fs.rmSync(root, { recursive: true, force: true });

  execFileSync(
    process.execPath,
    [
      path.join(workspaceRoot, 'node_modules', 'typedoc', 'bin', 'typedoc'),
      '--plugin',
      'typedoc-plugin-markdown',
      '--entryPoints',
      ...publicEntryPoints(path.join(packageDir, entryPoint)),
      '--outputFileStrategy',
      'modules',
      '--excludeReferences',
      '--useCodeBlocks',
      '--tsconfig',
      path.join(packageDir, tsconfig),
      '--out',
      out,
      '--readme',
      'none',
      '--entryFileName',
      'index',
      '--hidePageHeader',
      '--hideBreadcrumbs',
      '--gitRevision',
      'main',
      '--logLevel',
      'Error',
    ],
    { cwd: workspaceRoot, stdio: 'inherit' },
  );

  const files = fs
    .readdirSync(out, { recursive: true })
    .map(f => f.split(path.sep).join('/'))
    .filter(f => f.endsWith('.md'))
    .sort();

  const config = ts.getParsedCommandLineOfConfigFile(
    path.join(packageDir, tsconfig),
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
  );
  const program = ts.createProgram(config.fileNames, config.options);

  const aliases = collectAliases(
    files.map(f => fs.readFileSync(path.join(out, f), 'utf8')),
  );

  // Module pages are titled after their source file; skip modules without content.
  const entries = [];
  for (const f of files) {
    const file = path.join(out, f);
    const text = fs.readFileSync(file, 'utf8');
    if (f === 'index.md') {
      entries.push({
        file: `api/${f}`,
        generated: true,
        section: 'General',
        permalink: '',
        title: 'API reference',
      });
      continue;
    }
    const body = text.replace(/^# .*$/m, '').trim();
    if (!body) continue;
    const name = path.posix.basename(f, '.md').replace(/-\d+$/, '');
    const title = name === 'index' ? 'package' : prettify(name);
    fs.writeFileSync(
      file,
      titleExamples(
        useAliasNames(
          typesToCodeBlocks(
            resolveComposedTypes(
              await useSourceDeclarations(
                constFunctionsToFunctions(
                  text.replace(/^# .*$/m, `# ${title}`),
                ),
              ),
              program,
            ),
          ),
          aliases,
        ),
      ),
    );
    const dir = path.posix.dirname(f);
    const group = dir === '.' ? 'Utilities' : dir.replace(/-/g, ' ');
    entries.push({
      file: `api/${f}`,
      generated: true,
      section: groupLabels[group] ?? group,
      title,
    });
  }

  writeGroupedIndex(path.join(out, 'index.md'), entries);

  const pages = linkSymbols(
    await loadMarkdownPages({ packageDir: root, files: entries }),
  );

  const rank = p =>
    p.section === 'General' ? 0 : p.section === 'Utilities' ? 2 : 1;
  return pages
    .map(p => ({
      ...p,
      navTitle: p.title,
      symbol: p.section !== 'General',
    }))
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        a.section.localeCompare(b.section) ||
        a.navTitle.localeCompare(b.navTitle),
    );
}
