import type { UserProfileClaim } from '../claims/user-profile-claim.js';

import type { MandatedProfile } from './mandated-profile.js';

/**
 * The profile information returned by the GET /profiles endpoint gives us all information about mandators and children
 * **except** their `subjectId`s, which are their relevant identifiers for token exchanging.
 */
export type ProfileResponse<ServiceName extends string = string> = Omit<
  UserProfileClaim,
  'organizations'
> & {
  /** Citizens that have mandated the user to act on their behalf */
  mandators?: MandatedProfile<ServiceName>[];

  /** The use can act on behalf of his/her children */
  children?: MandatedProfile<ServiceName>[];
};
