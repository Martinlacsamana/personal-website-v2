"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import AudioPlayer from "./AudioPlayer";
import FloatingAudioPlayer from "./FloatingAudioPlayer";
import LinksMenu from "./LinksMenu";
import { LOGO, TRACK } from "./content";
import { useAudioPlayer } from "./useAudioPlayer";
import { useMediaQuery } from "./useMediaQuery";
import { useScrolledPast } from "./useScrolledPast";

const MOBILE_QUERY = "(max-width: 767px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const SCROLL_ENTER = 40;
const SCROLL_LEAVE = 20;

function HomeLink({ pill }: { pill: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "btn btn-ghost transition-opacity",
        pill ? "h-auto min-h-0 px-2 py-0.5 hover:opacity-80" : "whitespace-nowrap text-xl/6 font-light",
      )}
    >
      {pill ? <Image src={LOGO.src} alt={LOGO.alt} width={120} height={40} className="h-9 w-auto" priority /> : "Martin"}
    </Link>
  );
}

export default function Navbar() {
  const reduceMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const scrolled = useScrolledPast(SCROLL_ENTER, SCROLL_LEAVE);
  const { audioRef, isPlaying, toggle, restart } = useAudioPlayer();

  const pill = isMobile || scrolled;

  return (
    <>
      <audio ref={audioRef} src={TRACK.src} onEnded={restart} preload="metadata" />
      <div
        className={cn("pointer-events-none sticky top-0 z-50 flex w-full justify-center", pill && "px-3 pt-2 sm:px-4")}
      >
        <nav
          aria-label="Main"
          className={cn(
            "pointer-events-auto flex min-h-0 w-full items-center justify-between gap-4 border text-foreground",
            !reduceMotion && "transition-nav duration-300 ease-out",
            pill
              ? "max-w-3xl rounded-full border-foreground/15 bg-foreground/10 px-4 py-1.5 shadow-lg shadow-background/25 backdrop-blur-xl sm:px-6"
              : "navbar max-w-full rounded-none border-transparent bg-background opacity-80 backdrop-blur-sm",
          )}
        >
          <div className="flex-1">
            <HomeLink pill={pill} />
          </div>

          <AudioPlayer isPlaying={isPlaying} onToggle={toggle} visible={!pill} />

          <div className="flex flex-1 justify-end whitespace-nowrap font-extralight">
            <ul className={cn("menu menu-horizontal px-1", pill && "menu-sm py-0")}>
              <li tabIndex={0} className="rounded-lg hover:bg-foreground/10 hover:text-foreground">
                <Link href="/background">About Me</Link>
              </li>
              <LinksMenu pill={pill} />
            </ul>
          </div>
        </nav>
      </div>
      <FloatingAudioPlayer isPlaying={isPlaying} onToggle={toggle} visible={pill} />
    </>
  );
}
