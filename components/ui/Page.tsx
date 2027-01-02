import { ViewTransition, type ReactNode } from "react";

export function Page({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="relative">
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        {footer}
      </div>
    </ViewTransition>
  );
}
