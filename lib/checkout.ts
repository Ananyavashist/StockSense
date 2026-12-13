import type { DeliveryDraft } from "./types";

export const emptyDelivery: DeliveryDraft = {
  name: "",
  email: "",
  phoneNumber: "",
  street: "",
  city: "",
  state: "",
  zipCode: "",
};

const TAX_RATE = 0.0825;
const SHIPPING_CENTS = 699;
const FREE_SHIPPING_AT = 3500;

export function shippingCents(subtotal: number) {
  if (subtotal === 0 || subtotal >= FREE_SHIPPING_AT) return 0;
  return SHIPPING_CENTS;
}

export function taxCents(subtotal: number) {
  return Math.round(subtotal * TAX_RATE);
}

export function orderTotalCents(subtotal: number) {
  return subtotal + shippingCents(subtotal) + taxCents(subtotal);
}

export function deliveryIsComplete(draft: DeliveryDraft) {
  return Boolean(
    draft.name.trim() &&
      draft.email.includes("@") &&
      draft.phoneNumber.trim() &&
      draft.street.trim() &&
      draft.city.trim() &&
      draft.state.trim() &&
      draft.zipCode.trim(),
  );
}
