"use client";

import Link from "next/link";

import { ORDERS_OPEN } from "@/lib/flags";
import { saleActive } from "@/lib/pricing";
import { useNow } from "@/lib/useNow";

import { SalePrice, SaleTag, SaleTimer } from "./SalePromo";

/** Sale banner linking to /order, shown above a hero title: sale tag, big
 *  sale price against the struck-through list price, and a live countdown
 *  when the sale has an end date. Renders nothing once the sale ends or
 *  ordering closes. */
export default function OfferPill({ location }: { location: string }) {
  const now = useNow();
  // Until the browser clock is known (null), the sale is assumed to still
  // be on, matching the prerendered page.
  if (!saleActive(now) || !ORDERS_OPEN) return null;

  return (
    <Link
      href="/order"
      className="sale-banner"
      data-event="offer-pill"
      data-event-location={location}
    >
      <span className="sale-head">
        <SaleTag />
        <SaleTimer now={now} />
      </span>
      <SalePrice />
    </Link>
  );
}
