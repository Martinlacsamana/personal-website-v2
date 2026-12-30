"use client";
import Image from "next/image";
import { Icon } from "@/components/ui/Icon";
import { useAudio } from "./AudioProvider";

export type Track = { title: string; artist: string; cover: string };

export function AudioButton({ track, showTitle = "wide" }: { track: Track; showTitle?: "wide" | "always" }) {
  const { status, toggle } = useAudio();
  const name = `${track.title} by ${track.artist}`;
  const playing = status === "playing";
  const label = status === "error" ? `${name} is unavailable` : `${playing ? "Pause" : "Play"} ${name}`;
  return (
    <button type="button" onClick={toggle} disabled={status === "error"} aria-label={label} aria-busy={status === "loading"}
      title={label} className="control gap-2.5 aria-busy:opacity-60">
      <Image src={track.cover} alt="" width={28} height={28} className="size-7 rounded-full" />
      <span className={showTitle === "always" ? "text-left" : "hidden text-left xl:inline"}>
        <span className="text-ink">{track.title}</span>
        <span className="text-ink-3"> · {status === "error" ? "Unavailable" : track.artist}</span>
      </span>
      <span className="grid w-4 place-items-center">
        {playing ? <span className="levels" aria-hidden="true"><i /><i /><i /></span> : <Icon name="play" className="text-xs" />}
      </span>
    </button>
  );
}
