import { AboutHero } from "@/components/about/AboutHero";
import { Love } from "@/components/about/Love";
import { Roots } from "@/components/about/Roots";
import { Theater } from "@/components/about/Theater";
import { Footer } from "@/components/layout/Footer";
import { NIGHT } from "@/components/scene/phases";
import { Page } from "@/components/ui/Page";
import { about } from "@/content/about";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({ title: `${about.title} | ${site.name}`, description: about.description, path: "/background" });

/** Where each beat of the flight falls along the staged passages, in slots of scroll. */
const MARKS: [number, number][] = [
  [0, NIGHT.open], [0.95, NIGHT.love], [1.1, NIGHT.kind[0]], [1.6, NIGHT.kind[1]], [2.1, NIGHT.kind[2]],
  [3.4, NIGHT.window], [4.6, NIGHT.roots], [5.3, NIGHT.hint], [6, NIGHT.dawn], [7.2, NIGHT.sunrise],
];

export default function About() {
  return (
    <Page footer={<Footer />}>
      <Theater marks={MARKS}>
        <AboutHero />
        <Love />
        <Roots />
      </Theater>
    </Page>
  );
}
