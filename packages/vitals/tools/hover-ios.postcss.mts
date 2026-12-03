import { AcceptedPlugin, Rule } from 'postcss';

// Touch devices (notably iOS) apply :hover on touch/scroll and keep it "sticky".
// Restrict every hover rule to devices that can actually hover.
export const hoverIOS: AcceptedPlugin = {
  postcssPlugin: 'mh-hover-only',
  Rule(rule: Rule & { __mhHover?: boolean }, { AtRule }) {
    if (
      rule.__mhHover ||
      !rule.selectors?.some((s: string) => s.includes(':hover'))
    )
      return;

    if (
      rule.parent?.type === 'atrule' &&
      rule.parent.params === '(hover: hover)'
    )
      return;

    // A :not(:hover) in the source code would be dropped when we apply this media query, so we disallow it.
    const negated = rule.selectors.find(s =>
      /:not\((?:[^()]|\([^()]*\))*:hover/.test(s),
    );
    if (negated) {
      throw rule.error(
        `":hover" must not be used inside ":not()" (${negated}): the rule would not apply on touch devices. ` +
          'Order the rules so hover overrides the base state instead.',
      );
    }

    const hover = rule.selectors.filter(s => s.includes(':hover'));
    const rest = rule.selectors.filter(s => !s.includes(':hover'));
    const wrapper = new AtRule({ name: 'media', params: '(hover: hover)' });
    const clone = rule.clone({ selectors: hover });

    clone.__mhHover = true;
    wrapper.append(clone);
    rule.after(wrapper);

    if (rest.length) rule.selectors = rest;
    else rule.remove();
  },
};
