/**
 * Partners whose referrals we credit, by the utm_source in their links
 * (lowercase). Shared by the browser and /api/checkout, which ignores any
 * referral not listed here.
 */
export const PARTNERS = ["xenon"] as const;

export type Partner = (typeof PARTNERS)[number];

/**
 * Carries the referral back from a cancelled Stripe checkout. Deliberately not
 * utm_source, which Umami would count as another visit from the partner.
 */
export const REFERRAL_PARAM = "ref";

export function findPartner(value: unknown): Partner | null {
  if (typeof value !== "string") return null;
  const source = value.trim().toLowerCase();
  return PARTNERS.find((p) => p === source) ?? null;
}
