import { anyMandatedProfileClaim } from './mandated-profile-claim.mock.js';
import type { MayActClaim } from './may-act-claim.js';

export const anyMayActClaim: MayActClaim = {
  sub: '',
  userProfile: { mandators: [anyMandatedProfileClaim] },
};

export const mayActClaimWith = (props: Partial<MayActClaim>) => ({
  ...anyMayActClaim,
  ...props,
});
