import type { MandatedProfileClaim } from './mandated-profile-claim.js';

export const anyMandatedProfileClaim: MandatedProfileClaim = {
  ssin: '',
};

export const mandatedProfileClaimWith = (
  props: Partial<MandatedProfileClaim>,
) => ({
  ...anyMandatedProfileClaim,
  ...props,
});
