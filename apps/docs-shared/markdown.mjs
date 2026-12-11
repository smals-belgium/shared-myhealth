import fs from 'node:fs';
import path from 'node:path';

import MarkdownIt from 'markdown-it';

const REPO_BLOB_URL =
  'https://github.com/smals-belgium/shared-myhealth/blob/main';
const workspaceRoot = path.join(import.meta.dirname, '..', '..');

/** GitHub-style heading slug, so anchors in package markdown keep working. */
function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
}

function stripOrderPrefix(name) {
  return name.replace(/^\d+-/, '').replace(/_/g, '-');
}

/**
 * Turns markdown files that live in a package into docs pages without copying
 * them into the docs app.
 *
 * Links between included files are rewritten to the generated page URLs; other
 * relative links (source files, other packages) point at the file on GitHub.
 *
 * @param {object} options
 * @param {string} options.packageDir Absolute path of the package.
 * @param {Array<{file: string, section: string, permalink?: string, title?: string}>} options.files
 *   `file` is relative to `packageDir`. `permalink` defaults to a slug of the
 *   file name and `title` to the first heading; the section groups pages in the navigation.
 * @returns {Array<{title: string, section: string, permalink: string, output: string, url: string, html: string, source: string, sourceUrl: string}>}
 */
export function loadMarkdownPages({ packageDir, files, downloads = [] }) {
  const downloadable = new Set(downloads.map(f => path.join(packageDir, f)));
  const entries = files.map(entry => {
    const absolute = path.join(packageDir, entry.file);
    const base = path.basename(entry.file, '.md');
    const slug = entry.permalink ?? stripOrderPrefix(base).toLowerCase();
    const dir = path.dirname(entry.file);
    const permalink = dir === '.' ? slug : `${path.basename(dir)}/${slug}`;
    return { ...entry, absolute, permalink: permalink.replace(/\/+$/, '') };
  });
  const byPath = new Map(entries.map(e => [e.absolute, e]));

  return entries.map(entry => {
    const md = new MarkdownIt({ html: true, linkify: true });

    md.core.ruler.push('heading-ids', state => {
      const used = new Set();
      state.tokens.forEach((token, i) => {
        if (token.type !== 'heading_open') return;
        let id = slugify(state.tokens[i + 1].content);
        for (let n = 1; used.has(id); n++)
          id = `${slugify(state.tokens[i + 1].content)}-${n}`;
        used.add(id);
        token.attrSet('id', id);
      });
    });

    // Wrap the leading title in the shared page banner, without touching the
    // markdown source.
    md.core.ruler.push('banner', state => {
      const open = state.tokens.findIndex(t => t.type === 'heading_open');
      if (open < 0 || Number(state.tokens[open].tag.slice(1)) > 2) return;
      const wrap = html => {
        const token = new state.Token('html_block', '', 0);
        token.content = html;
        return token;
      };
      state.tokens.splice(open + 3, 0, wrap('</div>\n'));
      state.tokens.splice(
        open,
        0,
        wrap('<div class="page-header mh-banner">\n'),
      );
    });

    md.core.ruler.push('rewrite-links', state => {
      for (const block of state.tokens) {
        for (const token of block.children ?? []) {
          if (token.type !== 'link_open') continue;
          const href = token.attrGet('href');
          if (!href || /^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(href)) continue;
          const [target, hash] = href.split('#');
          const resolved = path.resolve(path.dirname(entry.absolute), target);
          const linked = byPath.get(resolved);
          if (downloadable.has(resolved)) {
            token.attrSet(
              'href',
              path.posix.relative(
                entry.permalink,
                `downloads/${path.basename(resolved)}`,
              ),
            );
            token.attrSet('download', '');
            continue;
          }
          if (linked) {
            const rel = path.posix.relative(entry.permalink, linked.permalink);
            token.attrSet(
              'href',
              `${rel ? `${rel}/` : ''}${hash ? `#${hash}` : ''}` || '.',
            );
          } else {
            const inRepo = path
              .relative(workspaceRoot, resolved)
              .split(path.sep)
              .join('/');
            token.attrSet(
              'href',
              `${REPO_BLOB_URL}/${inRepo}${hash ? `#${hash}` : ''}`,
            );
          }
        }
      }
    });

    const source = fs.readFileSync(entry.absolute, 'utf8');
    const title =
      entry.title ?? /^#+\s+(.+)$/m.exec(source)?.[1].trim() ?? entry.permalink;
    return {
      title,
      section: entry.section,
      permalink: entry.permalink,
      output: entry.permalink ? `${entry.permalink}/index.html` : 'index.html',
      url: entry.permalink ? `/${entry.permalink}/` : '/',
      html: md.render(source),
      sourceUrl: `${REPO_BLOB_URL}/${path.relative(workspaceRoot, entry.absolute).split(path.sep).join('/')}`,
      source: path
        .relative(workspaceRoot, entry.absolute)
        .split(path.sep)
        .join('/'),
    };
  });
}
