import type {
  EnterpriseClaim,
  HospitalClaim,
  OrganizationClaim,
} from './organization-claim.js';

export const anyEnterpriseClaim: EnterpriseClaim = {
  cbe: '',
  name: '',
};

export const enterpriseClaimWith = (
  props: Partial<EnterpriseClaim>,
): OrganizationClaim => ({
  name: props.name ?? '',
  enterprise: {
    ...anyEnterpriseClaim,
    ...props,
  },
});

export const anyHospitalClaim: HospitalClaim = {
  name: '',
  nihii: '',
};

export const hospitalClaimWith = (
  props: Partial<HospitalClaim>,
): OrganizationClaim => ({
  name: props.name ?? '',
  hospital: {
    ...anyHospitalClaim,
    ...props,
  },
});

export const anyOrganizationClaim: OrganizationClaim = {
  name: '',
  hospital: anyHospitalClaim,
};
