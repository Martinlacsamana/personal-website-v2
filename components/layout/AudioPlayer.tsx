import { cn } from "@/lib/utils";
import AudioPlayerContent, { playerButtonClass, type AudioPlayerProps } from "./AudioPlayerContent";

export default function AudioPlayer({ isPlaying, onToggle, visible }: AudioPlayerProps) {
  if (!visible) return null;

  return (
    <button
      onClick={onToggle}
      className={cn(
        playerButtonClass,
        "group relative hidden gap-2 bg-foreground/6 px-2.5 py-1.5 backdrop-blur-md transition-all duration-200 hover:bg-foreground/11 sm:flex",
      )}
    >
      <AudioPlayerContent variant="inline" isPlaying={isPlaying} />
    </button>
  );
}
