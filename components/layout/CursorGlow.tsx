"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";

/** Distance from the pointer to the glow's top-left corner. */
const GLOW_OFFSET = 56;

const GLOW_SPRING = { type: "spring", damping: 20, stiffness: 700, mass: 0.5 } as const;

// Hover support is read once and not watched for changes.
const subscribeNever = () => () => {};
const readCanHover = () => window.matchMedia("(hover: hover)").matches;

export default function CursorGlow() {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const canHover = useSyncExternalStore(subscribeNever, readCanHover, () => false);

  useEffect(() => {
    if (!canHover) return;

    const onMouseMove = (event: MouseEvent) => setPointer({ x: event.clientX, y: event.clientY });
    window.addEventListener("mousemove", onMouseMove);
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, [canHover]);

  if (!canHover) return null;

  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-50 h-14 w-14 rounded-full bg-foreground/70 blur-2xl"
      animate={{ x: pointer.x - GLOW_OFFSET, y: pointer.y - GLOW_OFFSET }}
      transition={GLOW_SPRING}
    />
  );
}
