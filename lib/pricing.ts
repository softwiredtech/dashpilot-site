/**
 * DashKit unit pricing, in whole US dollars net of VAT. Shared by the order
 * form (preview) and /api/checkout (what Stripe actually charges) so the two
 * can't drift apart.
 */

/** Currency everything is displayed and charged in (Stripe's lowercase code). */
export const CURRENCY = "usd";

/** Full price: device + plug-and-play harness. */
export const BASE_PRICE_USD = Number(process.env.NEXT_PUBLIC_PRICE_USD) || 149;

/** Knocked off the price when the buyer skips the harness, sale or not. */
export const DEVICE_ONLY_DISCOUNT_USD = 12;

/**
 * Time-limited sale. While it runs the full kit costs SALE_PRICE_USD instead
 * of BASE_PRICE_USD; the moment SALE_ENDS_AT passes, every price falls back
 * to the list price and the banners disappear. /api/checkout
 * checks the clock per request, so the sale price can't be bought late.
 *
 * No sale is configured: the December sale ($99) was ended on 2026-12-14. To
 * run one again set NEXT_PUBLIC_SALE_ENDS_AT to a future ISO 8601 timestamp.
 */
export const SALE_NAME = "December sale";
export const SALE_PRICE_USD = 99;
const saleEndsAt = Date.parse(process.env.NEXT_PUBLIC_SALE_ENDS_AT || "");
/** Sale end as epoch milliseconds; 0 when no (parseable) end date is set. */
export const SALE_ENDS_AT = Number.isFinite(saleEndsAt) ? saleEndsAt : 0;

/** Whether the sale is running at `now` (epoch ms). */
export function saleActive(now: number): boolean {
  return SALE_ENDS_AT > 0 && now < SALE_ENDS_AT && SALE_PRICE_USD < BASE_PRICE_USD;
}

/** Price outside the sale, shown struck through while it runs. */
export function listPriceUsd(deviceOnly: boolean): number {
  return deviceOnly ? BASE_PRICE_USD - DEVICE_ONLY_DISCOUNT_USD : BASE_PRICE_USD;
}

/** What the buyer actually pays at `now` (epoch ms). */
export function unitPriceUsd(deviceOnly: boolean, now: number): number {
  if (!saleActive(now)) return listPriceUsd(deviceOnly);
  return deviceOnly ? SALE_PRICE_USD - DEVICE_ONLY_DISCOUNT_USD : SALE_PRICE_USD;
}

/** "$1,234" for whole-dollar amounts. */
export function formatUsd(dollars: number): string {
  return `$${dollars.toLocaleString("en-US")}`;
}
