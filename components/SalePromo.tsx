import {
  formatSaleCountdown,
  formatUsd,
  listPriceUsd,
  SALE_ENDS_AT,
  SALE_NAME,
  SALE_PERCENT_OFF,
  unitPriceUsd,
} from "@/lib/pricing";

/** Red sale-name tag. */
export function SaleTag() {
  return <span className="sale-tag">{SALE_NAME}</span>;
}

/** Oversized sale price next to the struck-through list price and the percent off. */
export function SalePrice({ deviceOnly = false }: { deviceOnly?: boolean }) {
  // Only rendered while the sale runs, so price it as on sale.
  const price = unitPriceUsd(deviceOnly, null);
  const listPrice = listPriceUsd(deviceOnly);

  return (
    <span className="sale-price">
      <span className="sale-price-now">{formatUsd(price)}</span>
      <span className="sale-price-meta">
        <span className="sale-price-was">{formatUsd(listPrice)}</span>
        <span className="sale-save">{SALE_PERCENT_OFF}% off</span>
      </span>
    </span>
  );
}

/** Quiet "Ends in 6d 04h 12m 09s" line. `now` is null until the browser
 *  clock is known; nothing is shown until then, or for a sale with no end
 *  date. */
export function SaleTimer({ now }: { now: number | null }) {
  if (now === null || SALE_ENDS_AT === null) return null;

  return (
    <span className="sale-timer" role="timer">
      Ends in{" "}
      <span className="sale-timer-value">{formatSaleCountdown(now, SALE_ENDS_AT)}</span>
    </span>
  );
}
