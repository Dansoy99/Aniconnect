import { describe, expect, it } from "vitest";
import { canTransition, nextActions } from "@/lib/orders";
import { haversineKm, slugify } from "@/lib/utils";
import { createPaymentIntent } from "@/lib/payments";
import { offlineDescription, offlineFarmingAnswer } from "@/lib/ai";

describe("order state machine", () => {
  it("allows the normal pickup workflow", () => { expect(canTransition("pending", "accepted")).toBe(true); expect(canTransition("accepted", "preparing")).toBe(true); expect(canTransition("preparing", "ready_for_pickup")).toBe(true); expect(canTransition("ready_for_pickup", "completed")).toBe(true); });
  it("prevents skipped or terminal transitions", () => { expect(canTransition("pending", "completed")).toBe(false); expect(canTransition("cancelled", "accepted")).toBe(false); expect(canTransition("completed", "preparing")).toBe(false); });
  it("scopes actions to actor and fulfilment", () => { expect(nextActions("pending", "farmer", "pickup")).toEqual(["accepted", "rejected"]); expect(nextActions("pending", "buyer", "pickup")).toEqual(["cancelled"]); expect(nextActions("preparing", "farmer", "pickup")).toEqual(["ready_for_pickup"]); expect(nextActions("preparing", "farmer", "farmer_delivery")).toEqual(["out_for_delivery"]); });
});
describe("marketplace utilities", () => { it("calculates a useful local distance", () => { expect(haversineKm(10.72, 122.56, 10.72, 122.56)).toBe(0); expect(haversineKm(10.72, 122.56, 10.82, 122.43)).toBeGreaterThan(10); }); it("creates bounded URL slugs", () => { expect(slugify("Bucari Native Tomatoes!")).toBe("bucari-native-tomatoes"); }); });
describe("honest service fallbacks", () => { it("never reports a GCash charge without a gateway", async () => { const result = await createPaymentIntent("gcash", "test"); expect(result.available).toBe(false); expect(result.status).toBe("unavailable"); }); it("keeps cash pending until manual handoff", async () => { expect((await createPaymentIntent("cash_on_pickup", "test")).status).toBe("pending"); }); it("labels expert limits in every assistant language", () => { for (const language of ["en", "fil", "hil"] as const) expect(offlineFarmingAnswer("tomato pests", language).length).toBeGreaterThan(150); }); it("creates a reviewable draft without verification claims", () => { const text = offlineDescription({ name: "Native Tomato", unit: "kg", harvestDate: "2026-06-01", location: "Leon" }); expect(text).toContain("review every claim"); expect(text).not.toContain("certified organic"); }); });
