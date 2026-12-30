import Hero from "@/components/about/Hero";
import PersonalityIntro from "@/components/about/PersonalityIntro";
import LeadingWithLove from "@/components/about/LeadingWithLove";
import MyRoots from "@/components/about/MyRoots";
import ChildhoodPhoto from "@/components/about/ChildhoodPhoto";

export default function Background() {
  return (
    <div className="bg-background">
      <Hero />
      <PersonalityIntro />
      <LeadingWithLove />
      <MyRoots />
      <ChildhoodPhoto />
    </div>
  );
}
