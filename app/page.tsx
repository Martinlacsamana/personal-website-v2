import { Experience } from "@/components/home/Experience";
import { Hero } from "@/components/home/Hero";
import { Impact } from "@/components/home/Impact";
import { Projects } from "@/components/home/Projects";
import { Technologies } from "@/components/home/Technologies";
import { Transmission } from "@/components/home/Transmission";
import { Writing } from "@/components/home/Writing";
import { Footer } from "@/components/layout/Footer";
import { beat, gap, PHASES } from "@/components/scene/phases";
import { Page } from "@/components/ui/Page";
import { transmission } from "@/content/intro";

export default function Home() {
  return (
    <Page shot="flight" footer={<Footer arrival />}>
      <Hero next={transmission.lines.length ? "intro" : "impact"} />
      <div className="gap-window lane:block lane:h-[30svh]" {...gap} {...beat(PHASES.ascent / 2)} aria-hidden="true" />
      <Transmission />
      <Impact />
      <Experience />
      <Projects />
      <Writing />
      <Technologies />
    </Page>
  );
}
