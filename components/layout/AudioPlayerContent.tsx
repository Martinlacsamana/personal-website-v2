import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { clsx } from "clsx";
import { TRACK } from "./content";

export type AudioPlayerProps = {
  isPlaying: boolean;
  onToggle: () => void;
  shown: boolean;
};

/** Classes shared by the inline and floating player buttons. */
export const playerButtonClass =
  "cursor-pointer select-none items-center rounded-full border border-foreground/10 hover:scale-102 active:scale-98";

const variants = {
  inline: {
    cover: "h-7 w-7",
    coverSizes: "28px",
    text: "flex max-w-40 items-center gap-1.5",
    leading: "leading-none",
    iconFrame: "h-6 w-6 transition-colors group-hover:bg-foreground/20",
    icon: "h-3 w-3",
    playNudge: "translate-x-px",
  },
  floating: {
    cover: "h-8 w-8",
    coverSizes: "32px",
    text: "flex flex-col",
    leading: "leading-tight",
    iconFrame: "h-7 w-7",
    icon: "h-3.5 w-3.5",
    playNudge: "translate-x-nudge",
  },
};

type AudioPlayerContentProps = {
  variant: keyof typeof variants;
  isPlaying: boolean;
};

/** Cover, track details, and play or pause icon inside a player button. */
export default function AudioPlayerContent({ variant, isPlaying }: AudioPlayerContentProps) {
  const styles = variants[variant];
  const iconClass = clsx("fill-foreground text-foreground", styles.icon);

  return (
    <>
      <div className={clsx("relative shrink-0 overflow-hidden rounded-full", styles.cover)}>
        <Image src={TRACK.cover} alt={TRACK.coverAlt} fill className="object-cover" sizes={styles.coverSizes} />
      </div>

      <div className={clsx("overflow-hidden", styles.text)}>
        <span className={clsx("truncate text-xs font-medium tracking-tight text-foreground/90", styles.leading)}>
          {TRACK.title}
        </span>
        <span className={clsx("truncate text-2xs font-light text-foreground/40", styles.leading)}>{TRACK.artist}</span>
      </div>

      <div
        className={clsx(
          "flex shrink-0 items-center justify-center rounded-full bg-foreground/10",
          styles.iconFrame,
        )}
      >
        {isPlaying ? <Pause className={iconClass} /> : <Play className={clsx(iconClass, styles.playNudge)} />}
      </div>
    </>
  );
}
