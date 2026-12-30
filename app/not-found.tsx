import type { Metadata } from "next";
import { ReturnHome } from "@/components/lost/ReturnHome";
import { Page } from "@/components/ui/Page";

export const metadata: Metadata = { title: "Lost in space", robots: { index: false } };

export default function NotFound() {
  return (
    <Page shot="lost">
      <section className="shell flex min-h-svh flex-col justify-end pt-[55svh] pb-24 md:pb-32">
        <p className="label mb-5">404</p>
        <h1 className="display text-[clamp(3rem,1.5rem+5vw,6rem)]">Lost in space</h1>
        <p className="mt-6 mb-10 max-w-[32ch] text-lead text-ink-2">This page doesn’t exist, or it drifted off course.</p>
        <div><ReturnHome /></div>
      </section>
    </Page>
  );
}
