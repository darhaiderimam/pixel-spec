import { NextResponse } from "next/server";
import { CATALOGS, getCatalog, listCatalogSummaries } from "@/lib/catalogs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const platform = searchParams.get("platform");
  if (!platform) {
    return NextResponse.json({ catalogs: listCatalogSummaries() });
  }
  const catalog = getCatalog(platform);
  if (!catalog) {
    return NextResponse.json({ error: "Unknown platform" }, { status: 404 });
  }
  return NextResponse.json(catalog);
}

export async function POST() {
  // Full dump for tooling
  return NextResponse.json({ catalogs: CATALOGS });
}
