import { ChangeDetectionStrategy, Component } from '@angular/core';

import { BUTTON } from '@smals-belgium-shared/vitals-ng/button';
import { SWITCH } from '@smals-belgium-shared/vitals-ng/switch';

@Component({
  imports: [BUTTON, SWITCH],
  template: ` <form id="form">
    <h2>Switch</h2>
    settings:
    <br />
    <mh-switch
      name="settings"
      value="notifications"
      >Enable notifications</mh-switch
    >
    <br />
    <mh-switch
      name="settings"
      value="darkmode"
      checked
      >Dark mode</mh-switch
    >
    <br />
    <mh-switch
      style="width: 100%"
      name="settings"
      value="analytics"
    >
      <span mh-switch-slot="start">Analytics</span>
    </mh-switch>
    <br />
    <mh-switch
      name="settings"
      value="newsletter"
      checked
      disabled
      >Newsletter subscription</mh-switch
    >
    <br />

    <mh-switch
      style="width: 100%"
      name="settings"
      value="newsletter"
      disabled
    >
      <span mh-switch-slot="start">Newsletter subscription</span>
    </mh-switch>
    <br />

    <footer>
      <mh-button type="submit">submit</mh-button>
      <mh-button
        type="reset"
        appearance="outlined"
        >reset</mh-button
      >
    </footer>
  </form>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchSandbox {}
