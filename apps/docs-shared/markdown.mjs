import fs from 'node:fs';
import path from 'node:path';

import { fromHighlighter } from '@shikijs/markdown-it';
import MarkdownIt from 'markdown-it';
import { createHighlighter } from 'shiki';

import { myhealthTheme } from './shiki-theme.mjs';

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
 *   `generated` pages (e.g. TypeDoc output) have no source link.
 * @returns {Array<{title: string, section: string, permalink: string, output: string, url: string, html: string, source: string, sourceUrl: string}>}
 */
export async function loadMarkdownPages({ packageDir, files, downloads = [] }) {
  const highlighter = await createHighlighter({
    themes: [myhealthTheme],
    langs: ['ts', 'js', 'html', 'css', 'json', 'shell'],
  });
  const downloadable = new Set(downloads.map(f => path.join(packageDir, f)));
  const entries = files.map(entry => {
    const absolute = path.join(packageDir, entry.file);
    const base = path.basename(entry.file, '.md');
    const slug = entry.permalink ?? stripOrderPrefix(base).toLowerCase();
    const dir = path.dirname(entry.file);
    const permalink =
      dir === '.' ? slug : `${dir.split(path.sep).join('/')}/${slug}`;
    return { ...entry, absolute, permalink: permalink.replace(/\/+$/, '') };
  });
  const byPath = new Map(entries.map(e => [e.absolute, e]));

  return entries.map(entry => {
    const md = new MarkdownIt({ html: true, linkify: true });
    md.use(
      fromHighlighter(highlighter, {
        theme: 'myhealth-light',
        fallbackLanguage: 'text',
      }),
    );

    // ```ts title="index.ts" renders the title as a card header.
    const renderFence = md.renderer.rules.fence;
    md.renderer.rules.fence = (tokens, idx, options, env, self) => {
      const html = renderFence(tokens, idx, options, env, self);
      const title = /\btitle=(?:"([^"]*)"|'([^']*)')/.exec(tokens[idx].info);
      const text = title?.[1] ?? title?.[2];
      return text
        ? `<figure class="code-block">\n<figcaption>${md.utils.escapeHtml(text)}</figcaption>\n${html}</figure>\n`
        : html;
    };

    // Scrollable wrapper so wide tables don't overflow the content column.
    md.renderer.rules.table_open = () => '<div class="table-wrap">\n<table>\n';
    md.renderer.rules.table_close = () => '</table>\n</div>\n';

    md.core.ruler.push('heading-ids', state => {
      const used = new Set();
      state.tokens.forEach((token, i) => {
        if (token.type !== 'heading_open') return;
        let id = slugify(state.tokens[i + 1].content);
        for (let n = 1; used.has(id); n++)
          id = `${slugify(state.tokens[i + 1].content)}-${n}`;
        used.add(id);
        token.attrSet('id', id);

        if (entry.generated) return;
        const inline = state.tokens[i + 1];
        const anchor = new state.Token('html_inline', '', 0);
        anchor.content = `<a class="heading-anchor" href="#${id}" aria-label="Link to section: ${md.utils.escapeHtml(inline.content)}"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 9.5a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-.7.7"/><path d="M9.5 6.5a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l.7-.7"/></svg></a>`;
        inline.children.push(anchor);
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
      sourceUrl: entry.generated
        ? null
        : `${REPO_BLOB_URL}/${path.relative(workspaceRoot, entry.absolute).split(path.sep).join('/')}`,
      source: entry.generated
        ? null
        : path
            .relative(workspaceRoot, entry.absolute)
            .split(path.sep)
            .join('/'),
    };
  });
}
