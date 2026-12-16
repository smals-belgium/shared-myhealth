/**
 * Interactive controls for the docs component canvas.
 *
 * Listens for change/input events on `.property-input` elements and
 * sets the corresponding property on the target web component.
 * Also keeps a live code snippet in sync.
 */

const shikiUrl = new URL(
  '../assets/vendor/shiki-snippet.js',
  document.currentScript.src,
);
let highlightHtml = null;

const escapeAttr = value => value.replaceAll('"', '&quot;');

const formatAttr = ({ name, value }) =>
  value === '' ? name : `${name}="${escapeAttr(value)}"`;

// Code area is 846px wide at 13px monospace (~7.8px per character); rounded down
const MAX_LINE_LENGTH = 100;

/** The collapsed text of a node that has no element children, otherwise null. */
function textOnly(node) {
  if ([...node.childNodes].some(child => child.nodeType === Node.ELEMENT_NODE))
    return null;
  return node.textContent.replace(/\s+/g, ' ').trim();
}

/**
 * One attribute stays on the tag line; more are listed one per line.
 * Text-only content shares the line when there is at most one attribute and it fits.
 */
function formatElement(tag, attrs, children, depth, text = null) {
  const pad = '  '.repeat(depth),
    open =
      attrs.length > 1
        ? [`${pad}<${tag}`, ...attrs.map(attr => `${pad}  ${attr}`), `${pad}>`]
        : [`${pad}<${tag}${attrs.length ? ` ${attrs[0]}` : ''}>`];
  if (!children.length) {
    open[open.length - 1] += `</${tag}>`;
    return open;
  }
  if (text && attrs.length <= 1) {
    const line = `${open[0]}${text}</${tag}>`;
    if (line.length <= MAX_LINE_LENGTH) return [line];
  }
  return [...open, ...children, `${pad}</${tag}>`];
}

/** Serializes the authored markup of a node's children, one tag or text run per line. */
function formatChildren(node, depth) {
  const lines = [];
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent.replace(/\s+/g, ' ').trim();
      if (text) lines.push(`${'  '.repeat(depth)}${text}`);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      lines.push(
        ...formatElement(
          child.localName,
          [...child.attributes].map(formatAttr),
          formatChildren(child, depth + 1),
          depth,
          textOnly(child),
        ),
      );
    }
  }
  return lines;
}

/** The preview's authored markup (the page keeps a copy in a `<template>`, so reflected attributes don't leak in). */
function sourceRoot(section, targetId) {
  const source = section.querySelector('.snippet-source');
  return source?.content.getElementById(targetId) ?? null;
}

/** @param {HTMLElement} target */
function buildSnippet(target) {
  const tag = target.tagName.toLowerCase(),
    section = target.closest('.element-section');
  if (!section) return;

  const inputs = [...section.querySelectorAll('.property-input')],
    attrs = [],
    styles = [],
    controlled = new Set();

  for (const input of inputs) {
    const prop = input.dataset.property,
      { kind } = input.dataset,
      defaultValue = input.dataset.defaultValue ?? '';

    // The control state replaces the authored attribute, once the control is upgraded and in sync with it
    if (!kind.startsWith('css') && ('checked' in input || 'value' in input))
      controlled.add(prop);
    if (kind === 'boolean') {
      if (input.checked) attrs.push(prop);
      continue;
    }
    const { value } = input;
    if (!value || value === defaultValue) continue;
    if (kind === 'css-var') styles.push(`${prop}: var(${value})`);
    else if (kind === 'css-text') styles.push(`${prop}: ${value}`);
    else attrs.push(`${prop}="${escapeAttr(value)}"`);
  }

  const root = sourceRoot(section, target.id),
    authored = root
      ? [...root.attributes]
          .filter(({ name }) => name !== 'id' && !controlled.has(name))
          .map(formatAttr)
      : [],
    authoredNames = new Set(authored.map(attr => attr.split('=')[0])),
    markup = formatElement(
      tag,
      [
        ...authored,
        ...attrs.filter(attr => !authoredNames.has(attr.split('=')[0])),
      ],
      root ? formatChildren(root, 1) : [],
      0,
      root ? textOnly(root) : null,
    ).join('\n'),
    code = styles.length
      ? `<style>\n  ${tag} {\n${styles.map(rule => `    ${rule};`).join('\n')}\n  }\n</style>\n\n${markup}`
      : markup,
    body = section.querySelector('.snippet-body');
  if (!body) return;
  if (highlightHtml) body.innerHTML = highlightHtml(code);
  else {
    const pre = document.createElement('pre'),
      codeEl = document.createElement('code');
    codeEl.textContent = code;
    pre.append(codeEl);
    body.replaceChildren(pre);
  }
}

/** Colour selects show a bar of the chosen colour in the toggle button instead of a label. */
function syncSwatch(input) {
  const swatch = input.querySelector?.('.swatch--selected');
  if (swatch)
    swatch.style.background = input.value
      ? `var(${input.value})`
      : 'transparent';
}

/** @param {HTMLElement} input */
function applyProperty(input) {
  const targetId = input.dataset.target,
    prop = input.dataset.property,
    { kind } = input.dataset;
  if (!targetId || !prop) return;

  const target = document.getElementById(targetId);
  if (!target) return;

  if (kind === 'css-var') syncSwatch(input);
  if (kind === 'css-var' || kind === 'css-text') {
    const { value } = input,
      isDefault = !value || value === (input.dataset.defaultValue ?? '');
    if (isDefault) target.style.removeProperty(prop);
    else
      target.style.setProperty(
        prop,
        kind === 'css-var' ? `var(${value})` : value,
      );
  } else if (kind === 'boolean') target[prop] = input.checked;
  else if (kind === 'number') target[prop] = Number(input.value);
  else {
    const { value } = input;
    target[prop] = value || undefined;
  }

  buildSnippet(target);
  logEntry(
    input.closest('.element-section'),
    kind === 'css-var' || kind === 'css-text' ? 'css' : 'property',
    prop,
    [['value', kind === 'boolean' ? input.checked : input.value]],
  );
}

const MAX_LOG_ENTRIES = 50;
const LAST_LABELS = {
  property: 'Last property change',
  css: 'Last CSS token change',
  event: 'Last event',
};
const LOG_LABELS = {
  property: 'Property',
  css: 'Style',
  event: 'Event',
};

const logSpan = (className, text) => {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
};

/** Short, readable rendering of an event or property value. */
function describeValue(value) {
  if (value instanceof Element) return `<${value.localName}>`;
  if (typeof value === 'string')
    return JSON.stringify(value.length > 40 ? `${value.slice(0, 40)}…` : value);
  if (value && typeof value === 'object') {
    try {
      const json = JSON.stringify(value);
      return json.length > 60 ? `${json.slice(0, 60)}…` : json;
    } catch {
      return Object.prototype.toString.call(value);
    }
  }
  return String(value === '' ? '""' : value);
}

/** Appends an entry (newest first) to the events log of an element section. */
function logEntry(section, kind, name, details) {
  const log = section?.querySelector('.events-log');
  if (!log) return;
  log.querySelector('.events-empty')?.remove();

  const item = document.createElement('li'),
    code = document.createElement('code');
  item.className = `events-entry events-entry--${kind}`;
  code.append(logSpan('log-name', name));
  for (const [key, value] of details) {
    code.append(
      logSpan('log-punct', ' '),
      logSpan('log-key', key),
      logSpan('log-punct', '='),
      logSpan('log-value', describeValue(value)),
    );
  }
  item.append(logSpan('events-kind', LOG_LABELS[kind]), code);
  log.prepend(item);
  // The collapsed panel shows the latest entry next to its title.
  section
    .querySelector('.events-last')
    ?.replaceChildren(
      logSpan('events-last-label', LAST_LABELS[kind]),
      code.cloneNode(true),
    );
  while (log.children.length > MAX_LOG_ENTRIES) log.lastElementChild.remove();
}

/** The distinguishing information of an event: its own fields, custom detail and, for change, the new state. */
function eventDetails(event, root) {
  const details = [];
  if (event.target !== root && event.target instanceof Element)
    details.push(['from', event.target]);
  for (const key of Object.keys(event))
    if (key !== 'isTrusted') details.push([key, event[key]]);
  if (event instanceof CustomEvent && event.detail != null)
    details.push(['detail', event.detail]);
  if ('newState' in event) details.push(['newState', event.newState]);
  if (event.type === 'change') {
    for (const key of ['value', 'checked', 'selected']) {
      if (event.target === root && root[key] !== undefined)
        details.push([key, root[key]]);
    }
  }
  return details;
}

/** Logs each documented event the previewed component emits. */
function bindEventLogs() {
  document.querySelectorAll('.events-panel').forEach(panel => {
    const root = document.getElementById(panel.dataset.target),
      section = panel.closest('.element-section');
    if (!root) return;
    for (const name of (panel.dataset.events ?? '').split(',')) {
      if (!name) continue;
      // Capture so non-bubbling events (focus, blur) from inside the preview are seen too.
      root.addEventListener(
        name,
        event => {
          logEntry(section, 'event', event.type, eventDetails(event, root));
        },
        true,
      );
    }
  });
}

document.addEventListener('click', event => {
  const clear = event.target.closest?.('.events-clear');
  if (!clear) return;
  const log = clear.closest('.events-panel')?.querySelector('.events-log');
  if (!log) return;
  const empty = document.createElement('li');
  empty.className = 'events-empty';
  empty.textContent =
    'No events yet: use the controls or interact with the component.';
  log.replaceChildren(empty);
  clear
    .closest('.events-panel')
    ?.querySelector('.events-last')
    ?.replaceChildren();
});

// Bind all controls
document.addEventListener('change', e => {
  if (e.target.classList?.contains('property-input')) applyProperty(e.target);
});

document.addEventListener('input', e => {
  if (
    e.target.classList?.contains('property-input') &&
    ['text', 'number', 'css-text'].includes(e.target.dataset.kind)
  )
    applyProperty(e.target);
});

// "Theme" toggle: swaps the plain white canvas for the MyHealth gradient.
document.addEventListener('click', event => {
  const toggle = event.target.closest?.('.canvas-background-toggle');
  if (!toggle) return;
  const colored = toggle.getAttribute('aria-pressed') !== 'true';
  toggle.setAttribute('aria-pressed', String(colored));
  toggle.closest('.canvas')?.classList.toggle('canvas--colored', colored);
});

// Build initial snippets for all previews on page load
function buildAllSnippets() {
  document.querySelectorAll('.element-section').forEach(section => {
    const target =
      section.querySelector('.canvas-inner > [id^="preview-"]') ||
      (() => {
        const id = section.querySelector('.property-input')?.dataset?.target;
        return id ? document.getElementById(id) : null;
      })();
    if (target) buildSnippet(target);
  });
}

/** Initialises the property controls from the attributes the preview markup sets, so they show what is rendered. */
function syncAuthoredValues() {
  document
    .querySelectorAll('.property-input:not([data-kind^="css"])')
    .forEach(input => {
      const section = input.closest('.element-section'),
        prop = input.dataset.property,
        attr = section
          ? sourceRoot(section, input.dataset.target)?.getAttribute(prop)
          : null;
      if (attr === null || attr === undefined) return;
      if (input.dataset.kind === 'boolean') input.checked = attr !== 'false';
      else input.value = attr;
    });
}

/** Selects the theme variable (or fills in the value) a custom property currently resolves to, when no default is documented. */
function resolveCssDefaults() {
  const root = getComputedStyle(document.documentElement);
  document.querySelectorAll('[data-resolve-default="true"]').forEach(input => {
    const target = document.getElementById(input.dataset.target),
      current = target
        ? getComputedStyle(target)
            .getPropertyValue(input.dataset.property)
            .trim()
        : '';
    if (!current) return;
    if (input.dataset.kind === 'css-text') {
      input.value = current;
      input.dataset.defaultValue = current;
      return;
    }
    const match = [...input.querySelectorAll('mh-option')].find(
      option =>
        option.value && root.getPropertyValue(option.value).trim() === current,
    );
    if (!match) return;
    input.value = match.value;
    input.dataset.defaultValue = match.value;
    syncSwatch(input);
  });
}

window.addEventListener('load', () => {
  bindEventLogs();
  document
    .querySelectorAll('[data-kind="css-var"]')
    .forEach(input => syncSwatch(input));
  syncAuthoredValues();
  resolveCssDefaults();
  buildAllSnippets();
});
buildAllSnippets();
import(shikiUrl)
  .then(module => {
    highlightHtml = module.highlightHtml;
    buildAllSnippets();
  })
  .catch(() => {
    // Keep the plain-text snippets when the highlighter can't load.
  });
