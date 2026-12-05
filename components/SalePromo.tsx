import {
  formatUsd,
  listPriceUsd,
  SALE_ENDS_AT,
  SALE_NAME,
  unitPriceUsd,
} from "@/lib/pricing";

/** Red "December sale" tag. */
export function SaleTag() {
  return <span className="sale-tag">{SALE_NAME}</span>;
}

/** Oversized sale price next to the struck-through list price and saving. */
export function SalePrice({ deviceOnly = false }: { deviceOnly?: boolean }) {
  // Only rendered while the sale runs, so price it inside the sale window.
  const price = unitPriceUsd(deviceOnly, SALE_ENDS_AT - 1);
  const listPrice = listPriceUsd(deviceOnly);

  return (
    <span className="sale-price">
      <span className="sale-price-now">{formatUsd(price)}</span>
      <span className="sale-price-meta">
        <span className="sale-price-was">{formatUsd(listPrice)}</span>
        <span className="sale-save">Save {formatUsd(listPrice - price)}</span>
      </span>
    </span>
  );
}
