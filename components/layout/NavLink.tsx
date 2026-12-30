"use client";
import Link from "next/link";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string; current?: boolean };

/**
 * In-page anchors stay plain links, because the router ignores a repeat of the same hash.
 * A link to the page already open returns to its top.
 */
export function NavLink({ href, current, onClick, ...rest }: Props) {
  const aria = current ? ("page" as const) : undefined;
  if (href.startsWith("#")) return <a href={href} onClick={onClick} {...rest} />;
  return (
    <Link href={href} aria-current={aria} onClick={onClick} {...rest}
      onNavigate={current ? (e) => { e.preventDefault(); scrollTo({ top: 0 }); } : undefined} />
  );
}
