import { cn } from "@/lib/utils";
import AudioPlayerContent, { playerButtonClass, type AudioPlayerProps } from "./AudioPlayerContent";

export default function FloatingAudioPlayer({ isPlaying, onToggle, visible }: AudioPlayerProps) {
  return (
    <button
      onClick={onToggle}
      className={cn(
        playerButtonClass,
        "fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-3 bg-background/70 px-3 py-2 shadow-lg shadow-background/30 backdrop-blur-xl",
        "transition-fade-move duration-500 ease-out",
        "sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0",
        visible ? "sm:translate-y-0 sm:opacity-100" : "sm:pointer-events-none sm:translate-y-4 sm:opacity-0",
      )}
    >
      <AudioPlayerContent variant="floating" isPlaying={isPlaying} />
    </button>
  );
}
