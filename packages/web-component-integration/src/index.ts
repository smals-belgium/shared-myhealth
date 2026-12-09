import type { SpecVersion } from './manifest/spec-version.js';

// Injected at build time from `package.json` (see `define` in vite.config.mts)
declare const LIB_VERSION: SpecVersion;
export const version = LIB_VERSION;

// Settings
export * from './setting/config-name.setting.js';
export * from './setting/host-settings.js';
export * from './setting/user-contact-info.js';
export * from './setting/user-language.setting.js';
export * from './setting/authentication-status.setting.js';

// Host events
export * from './event/refresh.event.js';
export * from './event/settings-change.event.js';
export * from './event/version-mismatch.event.js';

// Output events
export * from './event/document.payload.js';
export * from './event/download.event.js';
export * from './event/open.event.js';
export * from './event/print.event.js';
export * from './event/select.event.js';
export * from './event/share.event.js';
export * from './event/view.event.js';

// Services
export * from './service/contact-info-error.js';
export * from './service/host-event-target.js';
export * from './service/host-services.js';
export * from './service/offline-data-storage.js';

// Manifest definitions
export * from './manifest/family.js';
export * from './manifest/spec-version.js';

// Manifests
export * from './manifest/component-manifest.js';
export * from './manifest/module-manifest.js';

// Web component
export * from './web-component/web-component-with-signals.types.js';
export * from './web-component/web-component.base.js';
export * from './web-component/web-component.error.js';
export * from './web-component/web-component.types.js';

// Module
export * from './module/module.js';
export * from './module/module-bootstrap.js';
export * from './module/module-config.js';
export * from './module/module-pre-fetch.js';
