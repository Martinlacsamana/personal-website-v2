import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionProps = {
  id?: string;
  /** Vertical padding and any other classes for the outer wrapper. */
  className?: string;
  contentClassName?: string;
  children: ReactNode;
};

export default function Section({ id, className, contentClassName, children }: SectionProps) {
  return (
    <div
      id={id}
      className={cn(
        "flex w-full flex-col items-center justify-center bg-background px-4",
        className,
      )}
    >
      <div className={cn("mx-auto w-full max-w-4xl", contentClassName)}>{children}</div>
    </div>
  );
}
