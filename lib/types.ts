export type Platform = "meta_capi" | "ga4";

export type ParamType = "string" | "number" | "boolean" | "currency" | "email" | "phone";

export interface EventParam {
  key: string;
  label: string;
  type: ParamType;
  required: boolean;
  description?: string;
  example?: string | number | boolean;
  /** Nested path for Meta user_data / custom_data etc. */
  path?: string;
}

export interface EventDefinition {
  id: string;
  name: string;
  description: string;
  params: EventParam[];
}

export interface Catalog {
  id: Platform;
  label: string;
  version: string;
  endpoint: string;
  method: "POST";
  authHint: string;
  events: EventDefinition[];
}

export interface BuildRequest {
  platform: Platform;
  eventId: string;
  values: Record<string, string>;
  /** Optional overrides for dry-run preview */
  pixelId?: string;
  accessTokenMasked?: boolean;
}

export interface BuiltPayload {
  platform: Platform;
  eventId: string;
  eventName: string;
  catalogVersion: string;
  payload: Record<string, unknown>;
  missingRequired: string[];
  filledOptional: string[];
}

export interface DryRunPreview {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
  notes: string[];
}
