import { html } from 'lit';
import { customElement, property } from 'lit/decorators.js';

import {
  popoverTriggerController,
  PopoverTargetAction,
} from '../core/controller/popover-trigger.controller';

import { ButtonBase } from './base';

/**
 * @summary Buttons represent actions the user can take, such as submitting a form, opening a dialog, or navigating to
 *  another page.
 * @documentation https://smals-belgium.github.io/shared-myhealth/components/button
 * @status stable
 * @since 1.0
 * @alias btn, action, submit
 *
 * @dependency mh-spinner
 *
 * @event click - Emitted when the button is clicked.
 * @event blur - Emitted when the button loses focus.
 * @event focus - Emitted when the button gains focus.
 *
 * @slot - The button's label.
 * @slot start - An element, such as `<mh-icon>`, placed before the label.
 * @slot end - An element, such as `<mh-icon>`, placed after the label.
 *
 * @csspart base - The component's base wrapper.
 * @csspart start - The container that wraps the `start` slot.
 * @csspart main - The button's main content; usually a label, but it can be just an icon as well.
 * @csspart end - The container that wraps the `end` slot.
 * @csspart spinner - The spinner that shows when the button is in the loading state.
 *
 * @cssstate loading - Applied when the button is in the loading state.
 *
 * @cssproperty --mh-button__layout-align - The alignment of the button contents with respect to the container.
 * @cssproperty --mh-button__size-border-radius - Corner radius, fully rounded by default.
 * @cssproperty --mh-button__size-border-width - Width of the border (for outlined appearance).
 * @cssproperty --mh-button__size-gap - Gap between the start, main and end content.
 * @cssproperty --mh-button__size-height - Height of the button.
 * @cssproperty --mh-button__size-inset - Inline padding, as a `padding-inline` value (`start end` when two values).
 * @cssproperty --mh-button__size-type-weight - Font weight of the text; slightly bolder than copy by default.
 * @cssproperty --mh-button__size-outline-offset - Offset of the focus outline.
 * @cssproperty --mh-button__size-outline-width - Width of the focus outline.
 * @cssproperty --mh-button__style-outline - Line style of the focus outline.
 * @cssproperty --mh-button__color-outline - Color of the focus outline.
 * @cssproperty --mh-button__color-type - The text color. Defaults vary by appearance.
 * @cssproperty --mh-button__color-type__hover - The text color on hover.
 * @cssproperty --mh-button__color-type__active - The text color when pressed.
 * @cssproperty --mh-button__color-type__disabled - The text color when disabled.
 * @cssproperty --mh-button__color-fill - The background color. Defaults vary by appearance.
 * @cssproperty --mh-button__color-fill__hover - The background color on hover.
 * @cssproperty --mh-button__color-fill__focus - The background color when focused.
 * @cssproperty --mh-button__color-fill__active - The background color when pressed.
 * @cssproperty --mh-button__color-fill__disabled - The background color when disabled.
 * @cssproperty --mh-button__color-border - The border color. Defaults vary by appearance.
 * @cssproperty --mh-button__color-border__hover - The border color on hover.
 * @cssproperty --mh-button__color-border__active - The border color when pressed.
 * @cssproperty --mh-button__color-border__disabled - The border color when disabled.
 */
@customElement('mh-button')
export class Button extends ButtonBase {
  static formAssociated = true;
  readonly internals = this.attachInternals();

  /**
   * The type of button. Note that the default value is `button` instead of `submit`, which is opposite of how native
   * `<button>` elements behave. When the type is `submit`, the button will submit the surrounding form.
   * @group form
   */
  @property() type: HTMLButtonElement['type'] = 'button';

  /** Draws the button in a loading state. */
  @property({ type: Boolean, reflect: true }) loading = false;

  /** Disables the button. */
  @property({ type: Boolean }) disabled = false;

  /**
   * @group form
   */
  @property({ attribute: 'popovertarget' }) popoverTarget?: string;
  /**
   * @group form
   */
  @property({ attribute: 'popovertargetaction' })
  popoverTargetAction: PopoverTargetAction = 'toggle';

  override firstUpdated() {
    this.addController(
      popoverTriggerController(this, this.el as HTMLButtonElement),
    );
  }

  #onClick = () => {
    const { form } = this.internals;
    if (!form) return;

    if (this.type === 'reset') form.reset();
    if (this.type === 'submit') form.requestSubmit();
  };

  override render() {
    return html`
      <button
        part="base"
        ?disabled=${this.disabled}
        type=${this.type}
        title=${this.title}
        @click=${this.#onClick}
      >
        <slot
          name="start"
          part="start"
        ></slot>
        <slot part="main"></slot>
        <slot
          name="end"
          part="end"
        ></slot>
        ${this.loading ? html`<mh-spinner part="spinner"></mh-spinner>` : ''}
      </button>
    `;
  }
}
