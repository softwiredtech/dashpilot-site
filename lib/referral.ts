/**
 * Partner referrals. A partner links to us with `?utm_source=<partner>`, and
 * an order placed after that carries `referral: <partner>` in its Stripe
 * metadata. The list of partners is in lib/partners.ts.
 */
import { readConsent } from "@/lib/consent";
import { findPartner, REFERRAL_PARAM, type Partner } from "@/lib/partners";

type Referral = { partner: Partner; at: number };

const STORAGE_KEY = "dashkit-referral";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

// Lives as long as the page does (client-side navigation keeps it). Only
// consent moves it into localStorage, so without it nothing is stored.
let current: Referral | null = null;

function readStored(): Referral | null {
  if (readConsent() !== "granted") return null;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    const partner = findPartner(stored?.partner);
    if (!partner || !(Date.now() - stored.at < MAX_AGE_MS)) return null;
    return { partner, at: stored.at };
  } catch {
    return null;
  }
}

/** Notes the partner in the landing URL, if any. The latest partner wins. */
export function captureReferral() {
  const params = new URLSearchParams(window.location.search);
  const clicked = findPartner(params.get("utm_source"));
  if (clicked) {
    current = { partner: clicked, at: Date.now() };
    return;
  }
  // Back from a cancelled Stripe checkout: not a new click, so an already
  // stored referral keeps its original date.
  const returned = findPartner(params.get(REFERRAL_PARAM));
  if (returned && !current && !readStored()) {
    current = { partner: returned, at: Date.now() };
  }
}

export function persistReferral() {
  if (!current) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Still counts for this visit, just won't be remembered.
  }
}

export function forgetStoredReferral() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
}

/** The partner to credit for an order placed now. */
export function getReferral(): Partner | null {
  return (current ?? readStored())?.partner ?? null;
}
