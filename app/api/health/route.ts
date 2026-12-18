import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "pixel-spec",
    version: "1.0.0",
  });
}
