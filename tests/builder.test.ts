import { describe, expect, it } from "vitest";
import { assignPath, buildPayload, diffEventParams, dryRunPreview } from "@/lib/builder";
import { getCatalog } from "@/lib/catalogs";

describe("assignPath", () => {
  it("writes nested array paths", () => {
    const root: Record<string, unknown> = {};
    assignPath(root, "events[0].name", "purchase");
    assignPath(root, "events[0].params.value", 10);
    expect(root).toEqual({
      events: [{ name: "purchase", params: { value: 10 } }],
    });
  });
});

describe("buildPayload", () => {
  it("builds a Meta Purchase payload", () => {
    const built = buildPayload({
      platform: "meta_capi",
      eventId: "Purchase",
      values: {
        email: "buyer@example.com",
        value: "129.99",
        currency: "USD",
        content_ids: "sku_1,sku_2",
      },
    });
    expect(built.missingRequired).toEqual([]);
    expect(built.eventName).toBe("Purchase");
    const data = (built.payload.data as Array<Record<string, unknown>>)[0]!;
    expect(data.event_name).toBe("Purchase");
    expect(data.user_data).toEqual({ em: "buyer@example.com" });
    expect(data.custom_data).toEqual({
      value: 129.99,
      currency: "USD",
      content_ids: ["sku_1", "sku_2"],
    });
  });

  it("flags missing required Meta fields", () => {
    const built = buildPayload({
      platform: "meta_capi",
      eventId: "Lead",
      values: {},
    });
    expect(built.missingRequired).toContain("email");
  });

  it("builds a GA4 purchase payload", () => {
    const built = buildPayload({
      platform: "ga4",
      eventId: "purchase",
      values: {
        client_id: "555.666",
        transaction_id: "T_1",
        value: "20",
        currency: "USD",
        item_id: "SKU_1",
      },
    });
    expect(built.missingRequired).toEqual([]);
    expect(built.payload).toMatchObject({
      client_id: "555.666",
      events: [
        {
          name: "purchase",
          params: {
            transaction_id: "T_1",
            value: 20,
            currency: "USD",
            items: [{ item_id: "SKU_1" }],
          },
        },
      ],
    });
  });

  it("creates a dry-run preview without sending", () => {
    const built = buildPayload({
      platform: "meta_capi",
      eventId: "ViewContent",
      values: { content_ids: "sku_42" },
    });
    const preview = dryRunPreview("meta_capi", built, { pixelId: "123" });
    expect(preview.method).toBe("POST");
    expect(preview.url).toContain("/123/events");
    expect(preview.notes.some((n) => n.includes("Dry-run"))).toBe(true);
  });
});

describe("diffEventParams", () => {
  it("detects added and required changes", () => {
    const catalog = getCatalog("meta_capi")!;
    const lead = catalog.events.find((e) => e.id === "Lead")!;
    const after = [
      ...lead.params,
      {
        key: "fn",
        label: "First name",
        type: "string" as const,
        required: true,
      },
    ];
    after[0] = { ...after[0]!, required: false };
    const diff = diffEventParams(lead.params, after);
    expect(diff.added).toContain("fn");
    expect(diff.changedRequired).toContain("email");
  });
});
