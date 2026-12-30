import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Page } from "@/components/ui/Page";
import { letter } from "@/content/letter";
import { site } from "@/content/site";

const title = "For Sina";
const description = "A note for Sina.";

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: { title, description, images: [] },
  twitter: { card: "summary", title, description, images: [] },
};

export default function ForSina() {
  return (
    <Page>
      <div className="letter min-h-svh px-6">
        <div className="mx-auto max-w-[38rem] pt-24 pb-24 md:pt-40">
          <article className="space-y-6 font-serif text-[1.1875rem] leading-[1.7] md:text-[1.3125rem]">
            <h1 className="text-3xl text-ink">{letter.greeting}</h1>
            {letter.paragraphs.map((p) => <p key={p}>{p}</p>)}
            <p className="pt-4 text-right text-ink">{letter.signature}</p>
          </article>
          <Link href="/" className="group mt-20 inline-flex min-h-11 items-center gap-2 text-small text-ink-3 transition-colors hover:text-ink">
            <Icon name="right" className="rotate-180 transition-transform group-hover:-translate-x-0.5" />{site.name}
          </Link>
        </div>
      </div>
    </Page>
  );
}
