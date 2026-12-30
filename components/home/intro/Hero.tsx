import Image from "next/image";
import Typewriter from "./Typewriter";

export default function Hero() {
  return (
    <div className="container px-4 pt-12 md:pt-16 lg:pt-12 pb-12">
      <div className="grid gap-6 md:gap-8 lg:gap-10 items-center justify-center text-center">
        <div className="space-y-3">
          <p className="text-sm font-semibold tracking-wide text-foreground opacity-80 sm:text-base">
            Introducing
          </p>
          <h1 className="text-4xl font-semibold tracking-tighter text-foreground opacity-80 sm:text-5xl">
            Martin Lacsamana
          </h1>
          <div className="mx-auto text-sm sm:text-lg max-w-3xl text-muted md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
            <Typewriter text="Field Engineer @ Cursor" typingSpeed={60} />
          </div>
        </div>

        <div className="flex flex-col justify-center items-center md:-mt-8 mb-2">
          <div className="relative w-full max-w-50 sm:max-w-sm aspect-square">
            <Image
              alt="Martin Lacsamana"
              className="rounded-md brightness-90 object-contain"
              src="https://personal-website-company-images.s3.us-west-1.amazonaws.com/MartinAvatarNoBackground.png"
              fill
              preload
              fetchPriority="high"
            />
          </div>
          <span className="text-xs text-muted mt-2">(AI-generated)</span>
        </div>
      </div>
    </div>
  );
}
