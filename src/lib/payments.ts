export type PaymentMethod = "cash_on_pickup" | "bank_transfer" | "gcash" | "maya";
export type PaymentIntent = { available: boolean; status: "pending" | "requires_action" | "unavailable"; message: string; checkoutUrl?: string };

/**
 * Provider-neutral boundary. No method is reported as paid here: settlement must
 * come from a signed gateway webhook or an authorised manual reconciliation.
 */
export async function createPaymentIntent(method: PaymentMethod, _orderId: string): Promise<PaymentIntent> {
  if (method === "cash_on_pickup") {
    return { available: true, status: "pending", message: "Pay the farmer in cash when you pick up the order." };
  }
  if (method === "bank_transfer") {
    return { available: true, status: "requires_action", message: "Manual bank transfer. The farmer must confirm receipt before this becomes paid." };
  }
  if (process.env.PAYMENT_GATEWAY && process.env.PAYMENT_GATEWAY_SECRET) {
    return { available: false, status: "unavailable", message: "The gateway adapter is configured but requires its signed webhook contract before launch." };
  }
  return { available: false, status: "unavailable", message: `${method === "gcash" ? "GCash" : "Maya"} needs an authorized payment gateway. No online charge was made.` };
}

export function allowedCheckoutMethods(): PaymentMethod[] {
  return ["cash_on_pickup", "bank_transfer"];
}
