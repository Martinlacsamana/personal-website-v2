import Image from "next/image";
import { motion, type MotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type GlowPhotoProps = MotionProps & {
  src: string;
  alt: string;
  /** Size and aspect ratio of the frame. */
  className: string;
  /** Gradient stops and opacity of the glow behind the frame. */
  glowClassName: string;
};

export default function GlowPhoto({
  src,
  alt,
  className,
  glowClassName,
  ...motionProps
}: GlowPhotoProps) {
  return (
    <motion.div {...motionProps} className={cn("group relative", className)}>
      <div
        className={cn(
          "absolute -inset-1 rounded-2xl bg-gradient-to-br blur-md transition-opacity duration-500",
          glowClassName,
        )}
      />
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-foreground/10">
        <Image src={src} alt={alt} fill className="object-cover" />
      </div>
    </motion.div>
  );
}
