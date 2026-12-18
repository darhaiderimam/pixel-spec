"use client";

import { useMemo, useState, useTransition } from "react";
import { CATALOGS } from "@/lib/catalogs";
import type { BuiltPayload, DryRunPreview, Platform } from "@/lib/types";

type BuildResponse = {
  built?: BuiltPayload;
  dryRun?: DryRunPreview;
  error?: string;
};

export function Playground() {
  const [platform, setPlatform] = useState<Platform>("meta_capi");
  const catalog = useMemo(
    () => CATALOGS.find((c) => c.id === platform)!,
    [platform],
  );
  const [eventId, setEventId] = useState(catalog.events[0]!.id);
  const event = catalog.events.find((e) => e.id === eventId) ?? catalog.events[0]!;
  const [values, setValues] = useState<Record<string, string>>({});
  const [pixelId, setPixelId] = useState("");
  const [measurementId, setMeasurementId] = useState("");
  const [built, setBuilt] = useState<BuiltPayload | null>(null);
  const [dryRun, setDryRun] = useState<DryRunPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function switchPlatform(next: Platform) {
    const nextCatalog = CATALOGS.find((c) => c.id === next)!;
    setPlatform(next);
    setEventId(nextCatalog.events[0]!.id);
    setValues({});
    setBuilt(null);
    setDryRun(null);
    setError(null);
  }

  function switchEvent(nextId: string) {
    setEventId(nextId);
    setValues({});
    setBuilt(null);
    setDryRun(null);
    setError(null);
  }

  function loadExamples() {
    const next: Record<string, string> = {};
    for (const param of event.params) {
      if (param.example != null) next[param.key] = String(param.example);
    }
    setValues(next);
  }

  function build() {
    setError(null);
    setCopied(false);
    startTransition(async () => {
      try {
        const res = await fetch("/api/build", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platform,
            eventId: event.id,
            values,
            pixelId: pixelId || undefined,
            measurementId: measurementId || undefined,
            includeDryRun: true,
          }),
        });
        const data = (await res.json()) as BuildResponse;
        if (!res.ok || data.error) {
          setError(data.error ?? "Build failed");
          setBuilt(null);
          setDryRun(null);
          return;
        }
        setBuilt(data.built ?? null);
        setDryRun(data.dryRun ?? null);
      } catch {
        setError("Could not reach the build API.");
      }
    });
  }

  async function copyPayload() {
    if (!built) return;
    await navigator.clipboard.writeText(JSON.stringify(built.payload, null, 2));
    setCopied(true);
  }

  return (
    <div className="workspace">
      <section className="panel">
        <h2>Catalog studio</h2>
        {error ? <div className="error-banner">{error}</div> : null}
        <div className="form-grid">
          <div className="row">
            <label>
              Platform
              <select
                value={platform}
                onChange={(e) => switchPlatform(e.target.value as Platform)}
              >
                {CATALOGS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} · {c.version}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Event
              <select value={event.id} onChange={(e) => switchEvent(e.target.value)}>
                {catalog.events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="hint">{event.description}</p>

          {platform === "meta_capi" ? (
            <label>
              Pixel ID (preview)
              <input
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                placeholder="YOUR_PIXEL_ID"
              />
            </label>
          ) : (
            <label>
              Measurement ID (preview)
              <input
                value={measurementId}
                onChange={(e) => setMeasurementId(e.target.value)}
                placeholder="G-XXXXXXXX"
              />
            </label>
          )}

          {event.params.map((param) => (
            <label key={param.key}>
              <span>
                {param.label}{" "}
                {param.required ? <span className="req">*</span> : null}
                {param.path ? <span className="hint"> · {param.path}</span> : null}
              </span>
              <input
                value={values[param.key] ?? ""}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [param.key]: e.target.value }))
                }
                placeholder={param.example != null ? String(param.example) : param.type}
              />
              {param.description ? (
                <span className="hint">{param.description}</span>
              ) : null}
            </label>
          ))}

          <div className="actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={build}
              disabled={pending}
            >
              {pending ? "Building…" : "Build payload"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={loadExamples}>
              Fill examples
            </button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Payload + dry-run</h2>
        {built ? (
          <>
            <div className="status-row">
              {built.missingRequired.length === 0 ? (
                <span className="chip ok">Required fields complete</span>
              ) : (
                <span className="chip warn">
                  Missing: {built.missingRequired.join(", ")}
                </span>
              )}
              <span className="chip">
                {built.eventName} · {built.catalogVersion}
              </span>
              {built.filledOptional.length ? (
                <span className="chip">
                  Optional filled: {built.filledOptional.length}
                </span>
              ) : null}
            </div>
            <pre className="payload-pane">
              {JSON.stringify(built.payload, null, 2)}
            </pre>
            <div className="actions" style={{ marginTop: "0.75rem" }}>
              <button type="button" className="btn btn-ghost" onClick={copyPayload}>
                {copied ? "Copied" : "Copy JSON"}
              </button>
            </div>
            {dryRun ? (
              <>
                <h2 style={{ marginTop: "1.25rem" }}>Request preview</h2>
                <pre className="payload-pane">
                  {`${dryRun.method} ${dryRun.url}\n\n`}
                  {JSON.stringify({ headers: dryRun.headers, body: dryRun.body }, null, 2)}
                </pre>
                <ul className="notes">
                  {dryRun.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </>
        ) : (
          <p className="hint">
            Pick a platform event, fill params, then build. You get a copyable
            payload and a dry-run HTTP preview — nothing is sent to Meta or Google.
          </p>
        )}
      </section>
    </div>
  );
}
