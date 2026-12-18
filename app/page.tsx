import { Playground } from "@/components/Playground";

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <h1 className="brand-hero">Pixel Spec</h1>
        <p className="lede">
          Design Meta CAPI and GA4 event contracts, then generate the exact JSON
          payload and a dry-run request. A builder for tracking teams — not
          another copy checker.
        </p>
      </section>
      <Playground />
    </>
  );
}
