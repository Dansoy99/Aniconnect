export const ORDER_STATUSES = [
  "pending",
  "accepted",
  "rejected",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "completed",
  "cancelled",
  "disputed",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const transitions: Record<string, string[]> = {
  pending: ["accepted", "rejected", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready_for_pickup", "out_for_delivery", "cancelled"],
  ready_for_pickup: ["completed", "disputed"],
  out_for_delivery: ["completed", "disputed"],
  completed: ["disputed"],
  rejected: [],
  cancelled: [],
  disputed: ["completed", "cancelled"],
};

export function canTransition(from: string, to: string) {
  return transitions[from]?.includes(to) ?? false;
}

export function nextActions(status: string, actor: "buyer" | "farmer", fulfilment: string) {
  if (actor === "farmer") {
    if (status === "pending") return ["accepted", "rejected"];
    if (status === "accepted") return ["preparing"];
    if (status === "preparing") return [fulfilment === "pickup" ? "ready_for_pickup" : "out_for_delivery"];
  }
  if (actor === "buyer") {
    if (["ready_for_pickup", "out_for_delivery"].includes(status)) return ["completed", "disputed"];
    if (["pending", "accepted"].includes(status)) return ["cancelled"];
  }
  return [];
}
