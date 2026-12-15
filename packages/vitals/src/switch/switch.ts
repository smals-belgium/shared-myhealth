import { LitElement, PropertyValueMap, html, unsafeCSS } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import styles from './switch.css?inline';

/**
 * @summary A switch allows users to toggle an option on or off.
 * @documentation https://smals-belgium.github.io/shared-myhealth/components/switch
 * @status stable
 * @since 1.0
 * @alias slide toggle, toggle, toggle switch, on/off
 *
 * @slot - The switch's label. Rendered on the end side by default.
 * @slot start - Content rendered on the start side of the toggle.
 * @slot end - Content rendered on the end side of the toggle.
 *
 * @event blur - Emitted when the control loses focus.
 * @event focus - Emitted when the control gains focus.
 * @event change - Emitted when the control's checked state changes.
 *
 * @csspart base - The native `label` that wraps the `input`.
 * @csspart label - The actual label content.
 * @csspart input - The native checkbox input.
 * @csspart track - The toggle track container.
 * @csspart thumb - The toggle thumb (sliding element).
 *
 * @cssstate checked - Applied when the control is checked.
 * @cssstate disabled - Applied when the control is disabled.
 * @cssstate invalid - Applied when the control is invalid.
 *
 */
@customElement('mh-switch')
export class Switch extends LitElement {
  static override readonly styles = unsafeCSS(styles);
  static formAssociated = true;
  readonly internals = this.attachInternals();

  @query('[part="input"]') el?: HTMLInputElement;

  /**
   * @group a11y
   */
  @property() override title = '';

  /**
   * @group form
   */
  @property({ reflect: true }) name?: string;
  /**
   * @group form
   */
  @property({ reflect: true }) value?: string;

  @property({ type: Boolean, reflect: true }) checked = false;
  @property({ type: Boolean, reflect: true }) disabled = false;
  /**
   * @group form
   */
  @property({ type: Boolean, reflect: true }) required = false;

  // Captures the HTML-declared defaults once; used to restore state on form reset.
  #defaultChecked: boolean | undefined;

  override readonly click = () => this.el?.click();
  override readonly focus = () => this.el?.focus();
  override readonly blur = () => this.el?.blur();

  override connectedCallback() {
    super.connectedCallback();
    this.#defaultChecked ??= this.checked;
  }

  formResetCallback() {
    this.checked = this.#defaultChecked ?? false;
    this.internals.setFormValue(this.checked ? (this.value ?? null) : null);
  }

  override updated(changed: PropertyValueMap<this>) {
    if (changed.has('checked') && this.checked)
      this.internals.setFormValue(this.value ?? null);
  }

  #onChange() {
    if (this.el) this.checked = this.el.checked;
    this.internals.setFormValue(this.checked ? (this.value ?? null) : null);
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #getIcon() {
    if (this.disabled) return '';
    const iconName = this.checked ? 'check' : 'remove';
    return html`<mh-icon
      name=${iconName}
      aria-hidden="true"
    ></mh-icon>`;
  }

  override render() {
    return html`
      <label part="base">
        <input
          part="input"
          type="checkbox"
          title=${this.title}
          name=${ifDefined(this.name)}
          .value=${ifDefined(this.value)}
          .checked=${this.checked}
          .disabled=${this.disabled}
          .required=${this.required}
          aria-checked=${this.checked ? 'true' : 'false'}
          @change=${this.#onChange}
        />
        <slot
          name="start"
          part="label"
        ></slot>
        <span part="track">
          <span part="thumb">${this.#getIcon()}</span>
        </span>
        <slot
          name="end"
          part="label"
        >
          <slot part="label"></slot>
        </slot>
      </label>
    `;
  }
}
