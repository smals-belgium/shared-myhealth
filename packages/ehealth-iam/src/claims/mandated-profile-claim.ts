import type { MandatedProfile } from '../models/mandated-profile.js';

/**
 * Same as an normal MandatedProfile response object,
 * but as a claim it only carries the SSIN and optional serviceNames.
 */
export type MandatedProfileClaim = Pick<MandatedProfile, 'ssin'> &
  Partial<Pick<MandatedProfile, 'serviceNames'>>;
