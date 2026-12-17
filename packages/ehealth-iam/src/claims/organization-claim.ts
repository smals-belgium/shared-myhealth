import type { OneOf } from '../types.js';

/**
 * An organization a user belongs to or represents.
 * Either an `enterprise` or a `hospital`.
 */
export type OrganizationClaim = {
  /** The name of the organization */
  name: string;
} & OneOf<{
  /** An enterprise organization; mutually exclusive with other org types */
  enterprise: EnterpriseClaim;

  /** A hospital organization; mutually exclusive with other org types */
  hospital: HospitalClaim;
}>;

/**
 * An enterprise a user belongs to or represents.
 * Identified by its `cbe` code.
 */
export type EnterpriseClaim = {
  /** The unique ID of the enterprise */
  cbe: string;

  /** The name of the enterprise */
  name: string;
};

/**
 * A hospital a user belongs to or represents.
 * Identified by its `nihii` code.
 */
export type HospitalClaim = {
  /** The unique ID of the hospital */
  nihii: string;

  /** The name of the hospital */
  name: string;
};
