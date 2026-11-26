export type VehicleVariant = {
  code: string;
  name: string;
  description: string;
  /** Path under /public, e.g. "/images/cars/model3-highland.png". */
  image?: string;
  /** Shown greyed out and not orderable yet. */
  comingSoon?: boolean;
  /** Orderable, but flagged in the picker with PARTIAL_SUPPORT_NOTE. */
  partialSupport?: boolean;
};

/** What "partial support" means for a variant, shown wherever it's flagged. */
export const PARTIAL_SUPPORT_NOTE =
  "The car dashboard is supported. Controls and automations are limited on this variant.";

export type VehicleModel = {
  code: string;
  name: string;
  variants: VehicleVariant[];
};

/**
 * Sentinel "model" code for a device without a harness. Lives alongside the
 * real models so the picker can treat it as a step-1 choice that has no
 * step-2 variant.
 */
export const DEVICE_ONLY = "device_only";

export const VEHICLE_MODELS: VehicleModel[] = [
  {
    code: "model_3",
    name: "Model 3",
    variants: [
      {
        code: "no_heat_pump",
        name: "Without Heat-Pump [2018–2020]",
        description:
          "Manufactured from 2018 until late 2020 with a piano-black center console.",
        comingSoon: true,
      },
      {
        code: "pre_facelift",
        name: "Pre-Facelift [With Heat-Pump]",
        description:
          "Manufactured from early 2021 until late 2023 before turning into the Highland.",
      },
      {
        code: "highland_premium",
        name: "Facelift / Highland [Premium]",
        description:
          "Manufactured from late 2023 onward, with leather seats and an RGB strip.",
        partialSupport: true,
      },
      {
        code: "standard",
        name: "Model 3 Standard [Fabric Seats]",
        description:
          "Manufactured after October 2025 without leather seats and no RGB strip.",
      },
    ],
  },
  {
    code: "model_y",
    name: "Model Y",
    variants: [
      {
        code: "pre_facelift",
        name: "Pre-Facelift [With Heat-Pump]",
        description:
          "Manufactured from early 2021 until early 2025 before turning into the Juniper.",
      },
      {
        code: "juniper_premium",
        name: "Facelift / Juniper [Premium]",
        description:
          "Manufactured since early 2025, featuring leather seats and an RGB strip (NOT the Long Base 6-seater).",
        partialSupport: true,
      },
      {
        code: "standard",
        name: "Model Y Standard [Fabric Seats]",
        description:
          "Manufactured after October 2025 without leather seats and no RGB strip.",
        comingSoon: true,
      },
      {
        code: "six_seater_yl",
        name: "6-Seater YL [YYY]",
        description:
          "Manufactured from mid 2025 onward, also known as Long Base (NOT the standard Juniper).",
        comingSoon: true,
      },
    ],
  },
];

export function findVehicle(modelCode: unknown, variantCode: unknown) {
  const model = VEHICLE_MODELS.find((m) => m.code === modelCode);
  const variant = model?.variants.find((v) => v.code === variantCode);
  return model && variant ? { model, variant } : null;
}
