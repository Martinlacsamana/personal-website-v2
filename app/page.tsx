import { Accomplishments } from "@/components/home/Accomplishments";
import { Experience } from "@/components/home/Experience";
import { Hero } from "@/components/home/Hero";
import { Impact } from "@/components/home/Impact";
import { Technologies } from "@/components/home/Technologies";
import { Transmission } from "@/components/home/Transmission";
import { Writing } from "@/components/home/Writing";
import { Footer } from "@/components/layout/Footer";
import { beat, gap, PHASES } from "@/components/scene/phases";
import { Page } from "@/components/ui/Page";
import { accomplishments } from "@/content/accomplishments";
import { transmission } from "@/content/intro";

export default function Home() {
  return (
    <Page footer={<Footer arrival />}>
      <Hero next={transmission.lines.length ? "intro" : "impact"} />
      <div className="h-[40svh] lane:hidden" aria-hidden="true" />
      <Transmission />
      <Impact />
      <Experience />
      <div className="gap-window" {...gap} {...beat(PHASES.cutoff - 0.04)} aria-hidden="true" />
      <Accomplishments />
      <Writing />
      {!accomplishments.length && <Technologies />}
    </Page>
  );
}
