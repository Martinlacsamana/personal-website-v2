import type { Metadata } from "next";
import { ReturnHome } from "@/components/lost/ReturnHome";
import { Page } from "@/components/ui/Page";

export const metadata: Metadata = { title: "Lost in space", robots: { index: false }, alternates: { canonical: null } };

export default function NotFound() {
  return (
    <Page shot="lost">
      <section className="shell lost">
        <div className="w-fit max-w-full" data-hero="">
          <p className="label mb-4">404</p>
          <h1 className="display text-[clamp(2.75rem,1.5rem+4.5vw,5.5rem)]">Lost in space</h1>
          <p className="mt-5 mb-8 max-w-[30ch] text-lead text-ink-2">This page doesn’t exist, or it drifted off course.</p>
          <ReturnHome />
        </div>
      </section>
    </Page>
  );
}
