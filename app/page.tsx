import Carousel from "@/components/home/intro/Carousel";
import Terminal from "@/components/home/intro/Terminal";
import GlowBackdrop from "@/components/home/intro/GlowBackdrop";
import MealsCallout from "@/components/home/intro/MealsCallout";
import Hero from "@/components/home/intro/Hero";
import Experiences from "@/components/home/work/Experiences";
import Projects from "@/components/home/work/Projects";

export default function Home() {
  return (
    <div className="flex flex-col items-center overflow-hidden bg-background">
      <div className="relative w-full overflow-hidden">
        <GlowBackdrop placement="hero" />
        <div className="flex flex-col items-center relative z-10">
          <Hero />
          <Terminal />
        </div>
      </div>

      {/* Left unclipped so the glows spill into the experience section. */}
      <div className="relative w-full md:h-screen flex flex-col items-center">
        <GlowBackdrop placement="showcase" />
        <div className="-mt-4 pb-16">
          <Carousel />
        </div>
        <MealsCallout />
      </div>

      <Experiences />
      <Projects />
    </div>
  );
}
