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

const indent = text =>
  text
    .split('\n')
    .map(line => (line ? `  ${line}` : line))
    .join('\n');

/** Removes Lit's comment markers and the template's common indentation from the element's light DOM. */
function slotContent(target) {
  const lines = target.innerHTML
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .map(line => line.trimEnd());
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  const margin = Math.min(
    ...lines
      .filter(line => line.trim())
      .map(line => /^ */.exec(line)[0].length),
  );
  return lines.map(line => line.slice(margin)).join('\n');
}

/** One attribute stays on the tag line; more are listed one per line. Content goes on its own lines. */
function formatSnippet(tag, attrs, content) {
  const open =
    attrs.length > 1
      ? `<${tag}\n${attrs.map(attr => `  ${attr}`).join('\n')}\n>`
      : `<${tag}${attrs.length ? ` ${attrs[0]}` : ''}>`;
  return content
    ? `${open}\n${indent(content)}\n</${tag}>`
    : `${open}</${tag}>`;
}

/** @param {HTMLElement} target */
function buildSnippet(target) {
  const tag = target.tagName.toLowerCase(),
    section = target.closest('.element-section');
  if (!section) return;

  const inputs = section.querySelectorAll('.property-input'),
    attrs = [],
    styles = [];

  for (const input of inputs) {
    const prop = input.dataset.property,
      { kind } = input.dataset,
      defaultValue = input.dataset.defaultValue ?? '';

    if (kind === 'boolean') {
      if (input.checked) attrs.push(prop);
      continue;
    }
    const { value } = input;
    if (!value || value === defaultValue) continue;
    if (kind === 'css-var') styles.push(`${prop}: var(${value})`);
    else if (kind === 'css-text') styles.push(`${prop}: ${value}`);
    else attrs.push(`${prop}="${value.replaceAll('"', '&quot;')}"`);
  }

  const markup = formatSnippet(tag, attrs, slotContent(target)),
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
  announceChange(input, prop, kind === 'boolean' ? input.checked : input.value);
}

function announceChange(input, prop, value) {
  const status = input
    .closest('.controls-panel')
    ?.querySelector('.controls-status');
  if (!status) return;
  status.textContent = `Last change: ${prop} = ${value === '' ? '(empty)' : value}`;
}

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

// Open the dialog preview from its explicit trigger button in docs canvas.
document.querySelectorAll('[data-dialog-open]').forEach(button => {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(
      button.getAttribute('data-dialog-open'),
    );
    dialog?.open?.();
  });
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
  document
    .querySelectorAll('[data-kind="css-var"]')
    .forEach(input => syncSwatch(input));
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
