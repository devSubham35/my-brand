export const FREE_SHIPPING_THRESHOLD_PAISE = 49_900;
export const STANDARD_SHIPPING_PAISE = 4_900;

export function calculateShippingPaise(
  subtotalPaise: number,
  settings: {
    freeShippingThresholdPaise?: number;
    standardShippingPaise?: number;
  } = {},
): number {
  return subtotalPaise >= (settings.freeShippingThresholdPaise ?? FREE_SHIPPING_THRESHOLD_PAISE)
    ? 0
    : (settings.standardShippingPaise ?? STANDARD_SHIPPING_PAISE);
}
