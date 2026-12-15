import type { Switch } from './switch';

export * from './switch';

declare global {
  interface HTMLElementTagNameMap {
    'mh-switch': Switch;
  }
}
