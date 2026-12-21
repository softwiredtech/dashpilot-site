import { NextRequest, NextResponse } from "next/server";

import { findVehicle } from "@/app/order/vehicles";
import { ORDERS_OPEN } from "@/lib/flags";
import {
  findCountry,
  IMPORT_CHARGES_MAX_PERCENT,
  INTL_COUNTRIES_PROSE,
  shippingUsd as shippingUsdFor,
  type Country,
} from "@/lib/markets";
import { findPartner, REFERRAL_PARAM } from "@/lib/partners";
import { CURRENCY, saleActive, SALE_NAME, unitPriceUsd } from "@/lib/pricing";
import { getStripe } from "@/lib/stripe";
import {
  parseEuVat,
  qualifiesForReverseCharge,
  type ParsedEuVat,
} from "@/lib/vat";

/**
 * One Stripe TaxRate per EU destination country, created lazily and reused.
 * The in-memory cache avoids a list call per checkout; on a cold start we
 * re-find existing rates by metadata instead of creating duplicates. If a
 * country's rate changes in lib/markets.ts the old TaxRate no longer matches
 * on percentage, so a fresh one is created and the stale one is left unused.
 */
const taxRateIdByCountry = new Map<string, string>();

async function getVatTaxRateId(country: Country): Promise<string> {
  const cached = taxRateIdByCountry.get(country.code);
  if (cached) return cached;

  const existing = await getStripe().taxRates.list({ active: true, limit: 100 });
  let rate = existing.data.find(
    (r) =>
      r.metadata?.dashkit_country === country.code &&
      r.percentage === country.vatRate
  );

  rate ??= await getStripe().taxRates.create({
    display_name: "VAT",
    percentage: country.vatRate!,
    country: country.code,
    inclusive: false,
    metadata: { dashkit_country: country.code },
  });

  taxRateIdByCountry.set(country.code, rate.id);
  return rate.id;
}

/**
 * Check a VAT number against VIES, the EU's official registry. Granting the
 * reverse charge on an invalid number would leave us owing the VAT, so an
 * explicitly invalid number is rejected ("invalid"). VIES member-state
 * services go down routinely though, and losing a sale to their downtime is
 * worse than a manual check afterwards — outages return "unavailable" and the
 * order proceeds, flagged in the session metadata for follow-up.
 */
async function checkVies(
  vat: ParsedEuVat
): Promise<"valid" | "invalid" | "unavailable"> {
  try {
    const res = await fetch(
      "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryCode: vat.viesCountry,
          vatNumber: vat.number,
        }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return "unavailable";
    const data = await res.json();
    if (data.valid === true || data.isValid === true) return "valid";
    // VIES reports its own outages inside a 200 response.
    if (data.userError && data.userError !== "VALID" && data.userError !== "INVALID") {
      return "unavailable";
    }
    return "invalid";
  } catch {
    return "unavailable";
  }
}

export async function POST(req: NextRequest) {
  if (!ORDERS_OPEN) {
    return NextResponse.json(
      { error: "Ordering is currently closed." },
      { status: 503 }
    );
  }

  try {
    const {
      name,
      email,
      phone,
      is_company,
      shipping_country,
      shipping_zip,
      shipping_city,
      shipping_address,
      billing_country,
      billing_zip,
      billing_city,
      billing_address,
      tax_number,
      device_only,
      model,
      variant,
      referral,
    } = await req.json();
    const partner = findPartner(referral);
    const deviceOnly = device_only === true;

    if (
      !name ||
      !email ||
      !phone ||
      !shipping_country ||
      !shipping_zip ||
      !shipping_city ||
      !shipping_address ||
      !billing_country ||
      !billing_zip ||
      !billing_city ||
      !billing_address ||
      (!deviceOnly && (!model || !variant))
    ) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    const country = findCountry(shipping_country);
    if (!country || !findCountry(billing_country)) {
      return NextResponse.json(
        {
          error:
            `We currently only ship to the EU, ${INTL_COUNTRIES_PROSE}.`,
        },
        { status: 400 }
      );
    }

    // Device-only orders ship without a harness, so there is no vehicle to
    // validate; every other order must map to a harness we can actually ship.
    const vehicle = deviceOnly ? null : findVehicle(model, variant);

    if (!deviceOnly && !vehicle) {
      return NextResponse.json(
        {
          error:
            "We don't have a harness for that vehicle yet. Please get in touch and we'll help you out.",
        },
        { status: 400 }
      );
    }

    if (vehicle?.variant.comingSoon) {
      return NextResponse.json(
        {
          error:
            "The harness for that variant is coming soon and can't be ordered yet.",
        },
        { status: 400 }
      );
    }

    // Priced by the server's clock at the moment of checkout, so the sale
    // price stops being available the second the sale ends.
    const now = Date.now();
    const onSale = saleActive(now);
    const priceUsd = unitPriceUsd(deviceOnly, now);
    const shippingUsd = shippingUsdFor(country);
    const origin = req.nextUrl.origin;

    // EU orders get the destination country's VAT on both the device and the
    // shipping — unless the buyer is a company with a VAT number from another
    // member state, in which case the intra-community reverse charge applies
    // and 0% is charged. Orders to all other countries are charged net — import duties are
    // collected from the customer by the carrier.
    const euVat =
      is_company && tax_number && country.market === "EU"
        ? parseEuVat(tax_number)
        : null;
    const reverseCharge = qualifiesForReverseCharge(euVat);

    let viesStatus: "valid" | "invalid" | "unavailable" | null = null;
    if (reverseCharge) {
      viesStatus = await checkVies(euVat!);
      if (viesStatus === "invalid") {
        return NextResponse.json(
          {
            error:
              "That VAT number isn't registered in VIES, so we can't apply the reverse charge. Please double-check it, or remove the country prefix to order with VAT.",
          },
          { status: 400 }
        );
      }
    }

    const taxRates =
      country.market === "EU" && !reverseCharge
        ? [await getVatTaxRateId(country)]
        : undefined;

    const session = await getStripe().checkout.sessions.create({
      payment_method_types: ["card"],
      customer_email: email,
      line_items: [
        {
          price_data: {
            currency: CURRENCY,
            product_data: {
              name: deviceOnly ? "DashKit (device only)" : "DashKit",
              description: `Dual CAN-FD device + DashPilot app (${
                vehicle
                  ? `Tesla ${vehicle.model.name} · ${vehicle.variant.name} harness`
                  : "no harness"
              })${
                vehicle?.variant.partialSupport
                  ? " · Partial support: dashboard supported, controls and automations limited"
                  : ""
              }${
                onSale ? ` · ${SALE_NAME}` : ""
              }${
                reverseCharge
                  ? " · Reverse charge: VAT to be accounted for by the recipient (Art. 196 EU VAT Directive)"
                  : ""
              }${
                country.market !== "EU"
                  ? ` · Import tariffs, duties and taxes NOT included: payable by you on delivery (can be ${IMPORT_CHARGES_MAX_PERCENT}% or more of the order value)`
                  : ""
              }`,
            },
            unit_amount: priceUsd * 100, // Stripe expects the amount in cents
          },
          quantity: 1,
          ...(taxRates && { tax_rates: taxRates }),
        },
        {
          price_data: {
            currency: CURRENCY,
            product_data: {
              name: `Shipping (${country.name})`,
            },
            unit_amount: shippingUsd * 100,
          },
          quantity: 1,
          ...(taxRates && { tax_rates: taxRates }),
        },
      ],
      mode: "payment",
      success_url: `${origin}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/order/cancelled${
        partner ? `?${REFERRAL_PARAM}=${partner}` : ""
      }`,
      // Session metadata isn't copied to the payment, which is what the
      // Dashboard's payment list and exports show.
      ...(partner && { payment_intent_data: { metadata: { referral: partner } } }),
      metadata: {
        order_type: "developer_early_access",
        customer_name: name,
        is_company: is_company ? "true" : "false",
        phone,
        shipping_country,
        shipping_zip,
        shipping_city,
        shipping_address,
        billing_country,
        billing_zip,
        billing_city,
        billing_address,
        ...(tax_number && { tax_number }),
        ...(reverseCharge && {
          reverse_charge: "true",
          // "unavailable" means VIES was down and the number needs a manual
          // check before invoicing.
          vat_vies_status: viesStatus!,
        }),
        device_only: deviceOnly ? "true" : "false",
        ...(onSale && { sale: SALE_NAME }),
        ...(partner && { referral: partner }),
        ...(vehicle
          ? {
              vehicle_model: vehicle.model.code,
              vehicle_variant: vehicle.variant.code,
              harness: `Tesla ${vehicle.model.name}, ${vehicle.variant.name}`,
            }
          : { harness: "none" }),
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    return NextResponse.json(
      { error: "Could not create the payment session." },
      { status: 500 }
    );
  }
}
