import { provide } from '@lit/context';
import { LitElement, unsafeCSS } from 'lit';
import { customElement, property } from 'lit/decorators.js';

import { navGroupRendererContext } from '../nav-list/nav-group.context';
import { NavItemsController } from '../nav-list/nav-items.controller';
import { NavList } from '../nav-list/nav-list';

import { menuGroupRenderer } from './nav-menu-group.renderer';
import appearance from './nav-menu.css?inline';

/**
 * @summary A navigation menu. The component takes care of the correct navigation and list semantics. As a developer,
 * you just need to provide links or buttons.
 * Like the native `optgroup` element, you can use `mh-nav-group` to create navigation subgroups.
 * The difference with `nav-list` is that the menu contains expandable/collapsible subgroups.
 * By default the menu behaves like an accordion: opening a group closes the others. Add `multiple` to opt out.
 * A group that opens is scrolled into view, so that its expanded content is fully visible.
 * @documentation https://smals-belgium.github.io/shared-myhealth/components/nav-menu
 * @status stable
 * @since 1.0
 * @alias menu, sidebar, side menu, drawer, hamburger menu, accordion menu, collapsible menu
 *
 * @dependency mh-icon
 * @dependency mh-nav-group
 * @dependency mh-nav-list
 *
 * @slot - Contains a list of navigation elements (links or buttons).
 * Technically there is no default slot, and behind the scenes the component creates a series of `nav-item-*` slots,
 * but you use it as if it were a regular default slot.
 *
 * @event mh-nav-group-open - Emitted by a group when it opens. Used by the menu to close the other groups.
 *
 * @cssproperty --mh-nav-item__color-border - The border color of the items.
 * @cssproperty --mh-nav-item__color-border__hover - The border color of the items on hover.
 * @cssproperty --mh-nav-item__color-border__focus - The border and outline color of the items when focused.
 * @cssproperty --mh-nav-item__color-fill - The background color of the items.
 * @cssproperty --mh-nav-item__color-fill__hover - The background color of the items on hover.
 * @cssproperty --mh-nav-item__color-fill__focus - The background color of the items when focused.
 * @cssproperty --mh-nav-item__color-fill__active - The background color of the items when pressed.
 */
@customElement('mh-nav-menu')
export class NavMenu extends LitElement {
  static override readonly styles = [...NavList.styles, unsafeCSS(appearance)];

  @provide({ context: navGroupRendererContext })
  protected readonly groupRenderer = menuGroupRenderer;

  /** Allow several groups to be open at the same time. By default, opening a group closes the others. */
  @property({ type: Boolean }) multiple = false;

  readonly #items = new NavItemsController(this);

  constructor() {
    super();

    this.addEventListener('mh-nav-group-open', ({ target }) => {
      if (target && !this.multiple) this.#closeOtherGroups(target);
    });
  }

  readonly #closeOtherGroups = (openGroup: EventTarget) =>
    this.querySelectorAll(':scope > mh-nav-group').forEach(group => {
      if (group !== openGroup)
        group.shadowRoot?.querySelector('details')?.removeAttribute('open');
    });

  override render() {
    return NavList.render(this.#items);
  }
}
