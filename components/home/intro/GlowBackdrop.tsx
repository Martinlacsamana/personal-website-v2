import { cn } from "@/lib/utils";
import styles from "./GlowBackdrop.module.css";

type GlowBackdropProps = {
  placement: "hero" | "showcase";
};

const glows = [styles.cyan, styles.pink, styles.purple];

/** Three soft brand-colored glows behind the content of a positioned parent. */
export default function GlowBackdrop({ placement }: GlowBackdropProps) {
  return (
    <div className={cn("absolute inset-0 z-0", styles[placement])}>
      {glows.map((glow) => (
        <div key={glow} className={cn(styles.glow, glow)} />
      ))}
    </div>
  );
}
