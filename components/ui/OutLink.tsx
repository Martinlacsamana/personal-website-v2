import type { ComponentProps } from "react";

/** A link that opens web pages in a new tab and leaves email links alone. */
export function OutLink({ href, children, ...rest }: ComponentProps<"a"> & { href: string }) {
  if (!href.startsWith("http")) return <a href={href} {...rest}>{children}</a>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
