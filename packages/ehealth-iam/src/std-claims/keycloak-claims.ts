/**
 * Claims added by Keycloak protocol mappers. Not part of any standard.
 *
 * @see https://www.keycloak.org/docs/latest/server_admin/#protocol-mappers
 */
export type KeycloakClaims = {
  /**
   * Domains that are allowed to query this service ("Allowed Web Origins" mapper)
   *
   * @see https://www.keycloak.org/docs/latest/server_admin/#_allowed-origins
   */
  'allowed-origins'?: string[];

  /**
   * Client roles, by client id
   *
   * @see https://www.keycloak.org/docs/latest/server_admin/#_role_scope_mappings
   */
  resource_access?: Record<string, { roles: string[] }>;

  /**
   * Realm roles
   *
   * @see https://www.keycloak.org/docs/latest/server_admin/#_role_scope_mappings
   */
  realm_access?: { roles: string[] };
};
