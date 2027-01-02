"use client";
import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from "react";

type Status = "idle" | "loading" | "playing" | "error";
type Audio = { status: Status; toggle: () => void; pause: () => void };
const AudioContext = createContext<Audio>({ status: "idle", toggle: () => {}, pause: () => {} });
export const useAudio = () => use(AudioContext);

/** One audio element for the whole visit, so music carries across pages. */
export function AudioProvider({ src, children }: { src: string; children: ReactNode }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  const toggle = useCallback(() => {
    const audio = ref.current;
    if (!audio) return;
    if (!audio.paused) return audio.pause();
    if (audio.error) audio.load();
    setStatus("loading");
    audio.play().catch((err: DOMException) => {
      if (err.name !== "AbortError") setStatus("error");
    });
  }, []);

  const pause = useCallback(() => ref.current?.pause(), []);

  const value = useMemo(() => ({ status, toggle, pause }), [status, toggle, pause]);
  return (
    <AudioContext value={value}>
      {children}
      <audio ref={ref} src={src} preload="none" loop
        onPlaying={() => setStatus("playing")}
        onPause={() => setStatus((s) => (s === "error" ? s : "idle"))}
        onError={() => setStatus("error")} />
    </AudioContext>
  );
}
