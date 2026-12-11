---
applyTo: '**/*.{js,mjs,cjs,ts}'
description: 'Avoid CodeQL "Incomplete string escaping or encoding" findings.'
---

# String escaping

- Never use `.replace()` with a string pattern to replace several occurrences; it only replaces the first. Use a global regex.
- When escaping a character with a backslash (for example `|` to `\|`), escape the backslash itself first.
- With dynamic replacement text, pass a replacer function (`.replace(pattern, () => text)`) so `$&` and `$1` aren't interpreted.
