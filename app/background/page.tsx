import { AboutHero } from "@/components/about/AboutHero";
import { Love } from "@/components/about/Love";
import { Roots } from "@/components/about/Roots";
import { Footer } from "@/components/layout/Footer";
import { Page } from "@/components/ui/Page";
import { about } from "@/content/about";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { serif } from "./font";

export const metadata = pageMetadata({ title: `${about.title} | ${site.name}`, description: about.description, path: "/background" });

export default function About() {
  return (
    <Page footer={<Footer />}>
      <div className={`${serif.variable} page-serif`}>
        <AboutHero />
        <Love />
        <Roots />
      </div>
    </Page>
  );
}
