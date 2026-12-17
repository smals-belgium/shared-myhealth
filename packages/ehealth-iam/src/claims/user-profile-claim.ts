import type { NoneOrOneOf } from '../types.js';

import type { OrganizationClaim } from './organization-claim.js';
import type { SpecialistClaim } from './specialist-claim.js';

/**
 * Information of a user in eHealth.
 *  - if he's a regular citizen: just ID and name
 *  - if he's a specialist: has a `dentist` or `physician` property
 *  - if he represents an organization: that organization in a singleton tuple
 */
export type UserProfileClaim = {
  /** Social security identification number */
  ssin: string;

  /** User's first name */
  firstName: string;

  /** User's last name */
  lastName: string;
} & NoneOrOneOf<{
  /** User is a dentist; mutually exclusive with physician and organizations */
  dentist: SpecialistClaim;

  /** User is a physician; mutually exclusive with dentist and organizations */
  physician: SpecialistClaim;

  /** A singleton tuple of the organization the user belongs to; mutually exclusive with dentist and physician */
  organizations: [OrganizationClaim];
}>;
