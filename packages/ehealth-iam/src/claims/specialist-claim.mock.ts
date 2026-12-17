import type { SpecialistClaim } from './specialist-claim.js';

export const anySpecialistClaim: SpecialistClaim = {
  nihii11: '',
};

export const specialistClaimWith = (
  props: Partial<SpecialistClaim>,
): SpecialistClaim => ({
  ...anySpecialistClaim,
  ...props,
});
