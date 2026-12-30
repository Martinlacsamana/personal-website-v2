"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { DEPART_SECONDS, sceneStore } from "@/components/scene/store";
import { Arrow } from "@/components/ui/Icon";

const aim = (homeward: boolean) => () => sceneStore.set({ homeward });

export function ReturnHome() {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Link href="/" prefetch className="button button-quiet" onPointerEnter={aim(true)} onPointerLeave={aim(false)} onFocus={aim(true)} onBlur={aim(false)}
      onNavigate={(e) => {
        const s = sceneStore.get();
        if (s.paused || s.status !== "live") return;
        e.preventDefault();
        if (s.departing) return;
        sceneStore.set({ departing: true });
        timer.current = setTimeout(() => router.push("/"), DEPART_SECONDS * 1000);
      }}>
      Return to Earth <Arrow dir="right" />
    </Link>
  );
}
