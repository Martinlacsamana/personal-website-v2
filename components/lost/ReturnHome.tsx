"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { sceneStore } from "@/components/scene/store";
import { Arrow } from "@/components/ui/Icon";

const aim = (homeward: boolean) => () => sceneStore.set({ homeward });

export function ReturnHome() {
  const router = useRouter();
  useEffect(() => () => sceneStore.set({ homeward: false, departing: false }), []);
  return (
    <Link href="/" className="button" onPointerEnter={aim(true)} onPointerLeave={aim(false)} onFocus={aim(true)} onBlur={aim(false)}
      onNavigate={(e) => {
        const s = sceneStore.get();
        if (s.paused || s.status !== "live") return;
        e.preventDefault();
        sceneStore.set({ departing: true });
        setTimeout(() => router.push("/"), 700);
      }}>
      Return to Earth <Arrow dir="right" />
    </Link>
  );
}
