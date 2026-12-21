"use client";

import { useEffect } from "react";

import { useConsent } from "@/lib/consent";
import {
  captureReferral,
  forgetStoredReferral,
  persistReferral,
} from "@/lib/referral";

/** Remembers which partner sent the visitor; see lib/referral.ts. */
export default function ReferralCapture() {
  const consent = useConsent();

  useEffect(captureReferral, []);

  useEffect(() => {
    if (consent === "granted") persistReferral();
    else if (consent === "denied") forgetStoredReferral();
  }, [consent]);

  return null;
}
