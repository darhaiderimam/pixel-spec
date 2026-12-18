import { NextResponse } from "next/server";
import { buildPayload, dryRunPreview } from "@/lib/builder";
import type { BuildRequest, Platform } from "@/lib/types";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Body must be a JSON object" }, { status: 400 });
  }

  const payload = body as Partial<BuildRequest> & {
    measurementId?: string;
    includeDryRun?: boolean;
  };

  if (!payload.platform || !payload.eventId) {
    return NextResponse.json(
      { error: "platform and eventId are required" },
      { status: 400 },
    );
  }

  try {
    const built = buildPayload({
      platform: payload.platform as Platform,
      eventId: payload.eventId,
      values: payload.values ?? {},
      pixelId: payload.pixelId,
    });

    const dryRun =
      payload.includeDryRun === false
        ? undefined
        : dryRunPreview(payload.platform as Platform, built, {
            pixelId: payload.pixelId,
            measurementId: payload.measurementId,
          });

    return NextResponse.json({ built, dryRun });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Build failed" },
      { status: 400 },
    );
  }
}
