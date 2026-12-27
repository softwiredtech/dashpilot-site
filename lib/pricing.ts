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
 * Time-limited sale. While it runs every price is SALE_PERCENT_OFF percent
 * below list, rounded to a whole dollar; the moment SALE_ENDS_AT passes,
 * every price falls back to the list price and the banners and countdown
 * disappear. /api/checkout checks the clock per request, so the sale price
 * can't be bought late.
 *
 * To end the sale early set NEXT_PUBLIC_SALE_ENDS_AT to a past date; to
 * extend it, to a later one (any ISO 8601 timestamp).
 */
export const SALE_NAME = "End of Year sale";
export const SALE_PERCENT_OFF = 10;
const saleEndsAt = Date.parse(
  process.env.NEXT_PUBLIC_SALE_ENDS_AT || "2026-12-31T23:59:59+01:00"
);
/** Sale end as epoch milliseconds; 0 when the configured date is unparseable. */
export const SALE_ENDS_AT = Number.isFinite(saleEndsAt) ? saleEndsAt : 0;

/** Whether the sale is running at `now` (epoch ms). */
export function saleActive(now: number): boolean {
  return SALE_ENDS_AT > 0 && now < SALE_ENDS_AT && SALE_PERCENT_OFF > 0;
}

/** Price outside the sale, shown struck through while it runs. */
export function listPriceUsd(deviceOnly: boolean): number {
  return deviceOnly ? BASE_PRICE_USD - DEVICE_ONLY_DISCOUNT_USD : BASE_PRICE_USD;
}

/** What the buyer actually pays at `now` (epoch ms). */
export function unitPriceUsd(deviceOnly: boolean, now: number): number {
  const listPrice = listPriceUsd(deviceOnly);
  if (!saleActive(now)) return listPrice;
  return Math.round((listPrice * (100 - SALE_PERCENT_OFF)) / 100);
}

/** "$1,234" for whole-dollar amounts. */
export function formatUsd(dollars: number): string {
  return `$${dollars.toLocaleString("en-US")}`;
}

/** Time left until the sale ends, as "6d 04h 12m 09s". */
export function formatSaleCountdown(now: number): string {
  const total = Math.max(0, Math.floor((SALE_ENDS_AT - now) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return `${days > 0 ? `${days}d ` : ""}${pad(hours)}h ${pad(minutes)}m ${pad(total % 60)}s`;
}
