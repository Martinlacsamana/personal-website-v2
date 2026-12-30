import { ViewTransition, type ReactNode } from "react";
import type { ShotName } from "@/components/scene/phases";
import { SceneShot } from "@/components/scene/SceneShot";

export function Page({ shot, children, footer }: { shot?: ShotName; children: ReactNode; footer?: ReactNode }) {
  return (
    <>
      {shot && <SceneShot shot={shot} />}
      <ViewTransition enter="page" exit="page" default="none">
        <div className="relative">
          <main id="main" tabIndex={-1} className="outline-none">{children}</main>
          {footer}
        </div>
      </ViewTransition>
    </>
  );
}
