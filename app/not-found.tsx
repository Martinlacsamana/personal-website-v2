import type { Metadata } from "next";
import { ReturnHome } from "@/components/lost/ReturnHome";
import { Page } from "@/components/ui/Page";

export const metadata: Metadata = { title: "Lost in space", alternates: { canonical: null } };

export default function NotFound() {
  return (
    <Page>
      <section className="shell lost">
        <div className="lost-copy" data-hero="">
          <p className="lost-code"><span className="sr-only">Error </span>404</p>
          <h1 className="display text-[clamp(2rem,1.4rem+2.2vw,3.25rem)]">Lost in space</h1>
          <p className="mt-4 mb-7 max-w-[30ch] text-lead text-ink-2">This page doesn’t exist, or it drifted off course.</p>
          <ReturnHome />
        </div>
        <div className="lost-sky" aria-hidden="true"><p className="lost-hint label">Drag to turn the ship</p></div>
      </section>
    </Page>
  );
}
