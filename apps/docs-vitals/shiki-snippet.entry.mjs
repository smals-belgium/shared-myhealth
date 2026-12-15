// The lint import resolver doesn't understand these packages' subpath exports.
/* eslint-disable import/no-unresolved */
import html from '@shikijs/langs/html';
import { createHighlighterCoreSync } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

import { myhealthTheme } from '../docs-shared/shiki-theme.mjs';

const highlighter = createHighlighterCoreSync({
  themes: [myhealthTheme],
  langs: [html],
  engine: createJavaScriptRegexEngine(),
});

/** Highlights an HTML snippet with the same theme as the API reference code blocks. */
export const highlightHtml = code =>
  highlighter.codeToHtml(code, { lang: 'html', theme: 'myhealth-light' });
