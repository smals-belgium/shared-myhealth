/**
 * User's language as ISO-2.
 * This overrides OIDC standards, but obviously the country side of the locale is always `BE`.
 * The language can only be one of the three national languages or international English.
 */
export type LocaleClaim = 'de' | 'en' | 'fr' | 'nl';
