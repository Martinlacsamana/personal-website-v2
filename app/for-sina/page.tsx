import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/ui/Page";
import { letter } from "@/content/letter";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "For Sina",
  description: "A note for Sina.",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function ForSina() {
  return (
    <Page>
      <div className="letter relative isolate min-h-svh overflow-hidden px-6">
        <div className="mx-auto max-w-[38rem] pt-8 pb-56">
          <Link href="/" className="control">{site.name}</Link>
          <article className="mt-16 space-y-6 font-serif text-xl leading-[1.7] text-ink-2 md:mt-24 md:text-[1.3125rem]">
            <h1 className="text-3xl text-ink">{letter.greeting}</h1>
            {letter.paragraphs.map((p) => <p key={p}>{p}</p>)}
            <p className="pt-4 text-right text-ink">{letter.signature}</p>
          </article>
        </div>
      </div>
    </Page>
  );
}
