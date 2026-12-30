"use client";
import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

type Props = Omit<ComponentProps<"a">, "href"> & {
  href: string;
  current?: boolean;
  /** Closes the menu holding this link. In-page jumps wait until it has closed. */
  dismiss?: () => void;
};

/**
 * In-page anchors stay plain links, because the router ignores a repeat of the same hash.
 * A link to the page already open returns to its top.
 */
export function NavLink({ href, current, dismiss, ...rest }: Props) {
  if (href.startsWith("#")) {
    const jump = (e: MouseEvent) => {
      if (!dismiss) return;
      // Firefox loses the scroll position when a dialog closes during the same jump.
      e.preventDefault();
      dismiss();
      setTimeout(() => {
        if (location.hash === href) document.getElementById(href.slice(1))?.scrollIntoView();
        else location.hash = href;
      }, 100);
    };
    return <a href={href} onClick={jump} {...rest} />;
  }
  return (
    <Link href={href} aria-current={current ? "page" : undefined} onClick={dismiss} {...rest}
      onNavigate={current ? (e) => {
        e.preventDefault();
        if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
        scrollTo({ top: 0 });
      } : undefined} />
  );
}
