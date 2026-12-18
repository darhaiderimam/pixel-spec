import { getCatalog } from "@/lib/catalogs";
import type {
  BuildRequest,
  BuiltPayload,
  DryRunPreview,
  EventDefinition,
  EventParam,
  Platform,
} from "@/lib/types";

function coerce(param: EventParam, raw: string): string | number | boolean | string[] {
  const trimmed = raw.trim();
  if (param.type === "number") {
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : trimmed;
  }
  if (param.type === "boolean") {
    return ["1", "true", "yes", "on"].includes(trimmed.toLowerCase());
  }
  if (param.key === "content_ids" || param.path?.endsWith("content_ids")) {
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return trimmed;
}

/** Set a dotted path including array indexes like events[0].params.value */
export function assignPath(root: Record<string, unknown>, path: string, value: unknown) {
  const tokens: Array<string | number> = [];
  path.replace(/([^[.\]]+)|\[(\d+)\]/g, (_, key: string, index: string) => {
    if (key) tokens.push(key);
    if (index !== undefined) tokens.push(Number(index));
    return "";
  });

  let cursor: unknown = root;
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const token = tokens[i]!;
    const next = tokens[i + 1]!;
    const container = cursor as Record<string | number, unknown>;
    if (container[token as string | number] == null) {
      container[token as string | number] = typeof next === "number" ? [] : {};
    }
    cursor = container[token as string | number];
  }
  const last = tokens[tokens.length - 1]!;
  (cursor as Record<string | number, unknown>)[last as string | number] = value;
}

function buildMetaPayload(event: EventDefinition, values: Record<string, string>, pixelId?: string) {
  const eventTime = Math.floor(Date.now() / 1000);
  const user_data: Record<string, unknown> = {};
  const custom_data: Record<string, unknown> = {};
  let event_source_url: string | undefined;

  const missingRequired: string[] = [];
  const filledOptional: string[] = [];

  for (const param of event.params) {
    const raw = values[param.key]?.trim() ?? "";
    if (!raw) {
      if (param.required) missingRequired.push(param.key);
      continue;
    }
    if (!param.required) filledOptional.push(param.key);
    const value = coerce(param, raw);
    const path = param.path ?? param.key;
    if (path.startsWith("user_data.")) {
      user_data[path.slice("user_data.".length)] = value;
    } else if (path.startsWith("custom_data.")) {
      custom_data[path.slice("custom_data.".length)] = value;
    } else if (path === "event_source_url") {
      event_source_url = String(value);
    }
  }

  const eventPayload: Record<string, unknown> = {
    event_name: event.name,
    event_time: eventTime,
    action_source: "website",
    user_data,
  };
  if (Object.keys(custom_data).length) eventPayload.custom_data = custom_data;
  if (event_source_url) eventPayload.event_source_url = event_source_url;

  return {
    payload: {
      data: [eventPayload],
      ...(pixelId ? { partner_agent: "pixel-spec" } : {}),
    },
    missingRequired,
    filledOptional,
  };
}

function buildGa4Payload(event: EventDefinition, values: Record<string, string>) {
  const root: Record<string, unknown> = {};
  const missingRequired: string[] = [];
  const filledOptional: string[] = [];

  // Always set event name shell
  assignPath(root, "events[0].name", event.name);

  for (const param of event.params) {
    const raw = values[param.key]?.trim() ?? "";
    if (!raw) {
      if (param.required) missingRequired.push(param.key);
      continue;
    }
    if (!param.required) filledOptional.push(param.key);
    const value = coerce(param, raw);
    assignPath(root, param.path ?? param.key, value);
  }

  return { payload: root, missingRequired, filledOptional };
}

export function buildPayload(input: BuildRequest): BuiltPayload {
  const catalog = getCatalog(input.platform);
  if (!catalog) {
    throw new Error(`Unknown platform: ${input.platform}`);
  }
  const event = catalog.events.find((e) => e.id === input.eventId);
  if (!event) {
    throw new Error(`Unknown event "${input.eventId}" for ${input.platform}`);
  }

  const built =
    input.platform === "meta_capi"
      ? buildMetaPayload(event, input.values, input.pixelId)
      : buildGa4Payload(event, input.values);

  return {
    platform: input.platform,
    eventId: event.id,
    eventName: event.name,
    catalogVersion: catalog.version,
    payload: built.payload,
    missingRequired: built.missingRequired,
    filledOptional: built.filledOptional,
  };
}

export function dryRunPreview(
  platform: Platform,
  built: BuiltPayload,
  opts?: { pixelId?: string; measurementId?: string },
): DryRunPreview {
  const catalog = getCatalog(platform)!;
  const notes: string[] = [
    "Dry-run only — nothing is sent to Meta or Google.",
    catalog.authHint,
  ];

  if (platform === "meta_capi") {
    const pixelId = opts?.pixelId?.trim() || "YOUR_PIXEL_ID";
    const url = catalog.endpoint.replace("{pixel_id}", pixelId);
    if (!opts?.pixelId?.trim()) notes.push("Replace YOUR_PIXEL_ID before calling Graph API.");
    notes.push("Hash user_data.em / user_data.ph with SHA-256 before production send.");
    return {
      method: "POST",
      url,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer YOUR_ACCESS_TOKEN",
      },
      body: built.payload,
      notes,
    };
  }

  const measurementId = opts?.measurementId?.trim() || "G-XXXXXXXX";
  const url = catalog.endpoint
    .replace("{measurement_id}", measurementId)
    .replace("{api_secret}", "YOUR_API_SECRET");
  if (!opts?.measurementId?.trim()) notes.push("Replace G-XXXXXXXX and YOUR_API_SECRET.");
  return {
    method: "POST",
    url,
    headers: { "Content-Type": "application/json" },
    body: built.payload,
    notes,
  };
}

/** Simple schema diff between two event param lists (same event id). */
export function diffEventParams(
  before: EventParam[],
  after: EventParam[],
): { added: string[]; removed: string[]; changedRequired: string[] } {
  const beforeMap = new Map(before.map((p) => [p.key, p]));
  const afterMap = new Map(after.map((p) => [p.key, p]));
  const added = [...afterMap.keys()].filter((k) => !beforeMap.has(k));
  const removed = [...beforeMap.keys()].filter((k) => !afterMap.has(k));
  const changedRequired = [...afterMap.keys()].filter((k) => {
    const a = beforeMap.get(k);
    const b = afterMap.get(k);
    return a && b && a.required !== b.required;
  });
  return { added, removed, changedRequired };
}
