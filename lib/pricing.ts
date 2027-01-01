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
 * Sale. While it runs every price is SALE_PERCENT_OFF percent below list,
 * rounded to a whole dollar. It has no end date by default: it runs until it
 * is switched off, and no countdown is shown.
 *
 * To end the sale, set SALE_PERCENT_OFF to 0 here, or set
 * NEXT_PUBLIC_SALE_ENDS_AT to a past date (any ISO 8601 timestamp) and
 * redeploy. Setting it to a future date instead turns this into a timed sale:
 * the countdown appears, and the moment the date passes every price falls
 * back to list and the banners disappear. /api/checkout checks the clock per
 * request, so the sale price can't be bought late.
 */
export const SALE_NAME = "New Year sale";
export const SALE_PERCENT_OFF = 15;
const saleEndsAt = Date.parse(process.env.NEXT_PUBLIC_SALE_ENDS_AT || "");
/** Sale end as epoch milliseconds; null when the sale has no end date. */
export const SALE_ENDS_AT: number | null = Number.isFinite(saleEndsAt)
  ? saleEndsAt
  : null;

/**
 * Whether the sale is running at `now` (epoch ms). Pass null when the clock
 * isn't known yet (prerender, hydration): a timed sale is then assumed to
 * still be on.
 */
export function saleActive(now: number | null): boolean {
  if (SALE_PERCENT_OFF <= 0) return false;
  return SALE_ENDS_AT === null || now === null || now < SALE_ENDS_AT;
}

/** Price outside the sale, shown struck through while it runs. */
export function listPriceUsd(deviceOnly: boolean): number {
  return deviceOnly ? BASE_PRICE_USD - DEVICE_ONLY_DISCOUNT_USD : BASE_PRICE_USD;
}

/** What the buyer actually pays at `now` (epoch ms, or null: see saleActive). */
export function unitPriceUsd(deviceOnly: boolean, now: number | null): number {
  const listPrice = listPriceUsd(deviceOnly);
  if (!saleActive(now)) return listPrice;
  return Math.round((listPrice * (100 - SALE_PERCENT_OFF)) / 100);
}

/** "$1,234" for whole-dollar amounts. */
export function formatUsd(dollars: number): string {
  return `$${dollars.toLocaleString("en-US")}`;
}

/** Time left until `endsAt`, as "6d 04h 12m 09s". */
export function formatSaleCountdown(now: number, endsAt: number): string {
  const total = Math.max(0, Math.floor((endsAt - now) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return `${days > 0 ? `${days}d ` : ""}${pad(hours)}h ${pad(minutes)}m ${pad(total % 60)}s`;
}
