import type { HostServices } from '../service/host-services.js';
import type { HostSettings } from '../setting/host-settings.js';

/**
 * A configuration object passed into the web component module bootstrap function.
 */
export type MyHealthModuleConfig = Readonly<{
  /**
   * Initial values for all settings provided by the host application.
   * To monitor changes on these settings, listen for `settings-change` events on `HostServices#events`.
   *
   * @see {@link HostSettings}
   * @see {@link HostEventTarget}
   * @see {@link SettingsChangeEvent}
   */
  settings: HostSettings;

  /** @see {@link HostServices} */
  services: HostServices;
}>;
