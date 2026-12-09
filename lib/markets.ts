/**
 * Countries DashKit developer early access ships to, and how each is priced.
 *
 * - EU countries: the net price is charged plus the destination country's
 *   standard VAT rate (OSS-style destination taxation). VAT also applies to
 *   shipping, as tax follows the goods.
 * - Everywhere else we ship ("INTL"): the net price is charged with no tax
 *   collected. Import duties/taxes are the customer's responsibility on
 *   delivery.
 *
 * INTL countries are picked for predictable customs on a consumer parcel sent
 * duties-unpaid: a reliable carrier network, a routine pay-on-delivery import
 * process, and no import licence needed for a low-power Bluetooth device.
 *
 * VAT rates are standard rates as of July 2026. They change rarely but do
 * change (e.g. Estonia 2025, Romania 2025) — review this table when a member
 * state announces a rate change.
 */

/**
 * Rough typical ceiling, in percent of the order value, for the import
 * tariffs, duties and taxes a customer outside the EU may be charged on
 * delivery. Shown as "N% or more": flat carrier clearance fees can push a
 * small order past it (e.g. Norway: 25% VAT plus the carrier's fee). An
 * estimate shown as a warning, not something we calculate or collect.
 */
export const IMPORT_CHARGES_MAX_PERCENT = 30;

export type Market = "EU" | "INTL";

export type Country = {
  /** ISO 3166-1 alpha-2, what Stripe expects. */
  code: string;
  name: string;
  market: Market;
  /** Standard VAT rate in percent. Only set for EU countries. */
  vatRate?: number;
  /**
   * Set on non-EU European countries that ship at the EU rate. They are still
   * INTL for tax: no VAT collected, import charges paid on delivery.
   */
  euShippingRate?: true;
};

/** Flat shipping per market, in USD (net — VAT is added on top for EU). */
export const SHIPPING_USD: Record<Market, number> = {
  EU: 12,
  INTL: 20,
};

/** Flat shipping for a country, in USD. */
export function shippingUsd(country: Country): number {
  return SHIPPING_USD[country.euShippingRate ? "EU" : country.market];
}

/** Alphabetical by name: this is the order the checkout dropdowns show. */
export const COUNTRIES: Country[] = [
  { code: "AU", name: "Australia", market: "INTL" },
  { code: "AT", name: "Austria", market: "EU", vatRate: 20 },
  { code: "BE", name: "Belgium", market: "EU", vatRate: 21 },
  { code: "BG", name: "Bulgaria", market: "EU", vatRate: 20 },
  { code: "CA", name: "Canada", market: "INTL" },
  { code: "HR", name: "Croatia", market: "EU", vatRate: 25 },
  { code: "CY", name: "Cyprus", market: "EU", vatRate: 19 },
  { code: "CZ", name: "Czechia", market: "EU", vatRate: 21 },
  { code: "DK", name: "Denmark", market: "EU", vatRate: 25 },
  { code: "EE", name: "Estonia", market: "EU", vatRate: 24 },
  { code: "FI", name: "Finland", market: "EU", vatRate: 25.5 },
  { code: "FR", name: "France", market: "EU", vatRate: 20 },
  { code: "DE", name: "Germany", market: "EU", vatRate: 19 },
  { code: "GR", name: "Greece", market: "EU", vatRate: 24 },
  { code: "HK", name: "Hong Kong", market: "INTL" },
  { code: "HU", name: "Hungary", market: "EU", vatRate: 27 },
  { code: "IS", name: "Iceland", market: "INTL", euShippingRate: true },
  { code: "IE", name: "Ireland", market: "EU", vatRate: 23 },
  { code: "IT", name: "Italy", market: "EU", vatRate: 22 },
  { code: "JP", name: "Japan", market: "INTL" },
  { code: "LV", name: "Latvia", market: "EU", vatRate: 21 },
  { code: "LI", name: "Liechtenstein", market: "INTL", euShippingRate: true },
  { code: "LT", name: "Lithuania", market: "EU", vatRate: 21 },
  { code: "LU", name: "Luxembourg", market: "EU", vatRate: 17 },
  { code: "MT", name: "Malta", market: "EU", vatRate: 18 },
  { code: "NL", name: "Netherlands", market: "EU", vatRate: 21 },
  { code: "NZ", name: "New Zealand", market: "INTL" },
  { code: "NO", name: "Norway", market: "INTL", euShippingRate: true },
  { code: "PL", name: "Poland", market: "EU", vatRate: 23 },
  { code: "PT", name: "Portugal", market: "EU", vatRate: 23 },
  { code: "RO", name: "Romania", market: "EU", vatRate: 21 },
  { code: "SG", name: "Singapore", market: "INTL" },
  { code: "SK", name: "Slovakia", market: "EU", vatRate: 23 },
  { code: "SI", name: "Slovenia", market: "EU", vatRate: 22 },
  { code: "KR", name: "South Korea", market: "INTL" },
  { code: "ES", name: "Spain", market: "EU", vatRate: 21 },
  { code: "SE", name: "Sweden", market: "EU", vatRate: 25 },
  { code: "CH", name: "Switzerland", market: "INTL", euShippingRate: true },
  { code: "TR", name: "Turkey", market: "INTL", euShippingRate: true },
  { code: "GB", name: "United Kingdom", market: "INTL" },
  { code: "US", name: "United States", market: "INTL" },
];

export function findCountry(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}

/** "A, B and C" */
function joinNames(names: string[]): string {
  return names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const withArticle = (c: Country) =>
  c.name.startsWith("United ") ? `the ${c.name}` : c.name;

const INTL = COUNTRIES.filter((c) => c.market === "INTL");

/**
 * Country lists as prose ("Australia, Canada, ... and the United States"), for
 * the terms and error messages. Derived from COUNTRIES so the copy cannot
 * drift from the checkout list.
 */
/** Every non-EU country we ship to. */
export const INTL_COUNTRIES_PROSE = joinNames(INTL.map(withArticle));
/** The EU plus the non-EU countries that ship at the EU rate. */
export const EU_RATE_COUNTRIES_PROSE = joinNames([
  "the EU",
  ...INTL.filter((c) => c.euShippingRate).map(withArticle),
]);
/** Non-EU countries that ship at the international rate. */
export const INTL_RATE_COUNTRIES_PROSE = joinNames(
  INTL.filter((c) => !c.euShippingRate).map(withArticle)
);
