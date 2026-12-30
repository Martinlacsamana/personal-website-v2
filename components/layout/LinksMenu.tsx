import Image from "next/image";
import { clsx } from "clsx";
import { linkTarget, menuLinks } from "./content";

type LinksMenuProps = {
  /** Match the floating pill navbar (glass border and blur). */
  pill: boolean;
};

export default function LinksMenu({ pill }: LinksMenuProps) {
  return (
    <div className="dropdown dropdown-end dropdown-hover">
      <li
        tabIndex={0}
        className={clsx(
          "rounded-lg",
          pill ? "hover:bg-foreground/10" : "hover:bg-surface",
        )}
      >
        <a className="cursor-pointer">Links</a>
      </li>
      <ul
        tabIndex={0}
        className={clsx(
          "dropdown-content menu z-1 w-52 p-2",
          pill
            ? "rounded-2xl border border-foreground/15 bg-background/80 shadow-lg shadow-background/25 backdrop-blur-xl menu-link-hover:bg-foreground/10 menu-link-focus:bg-foreground/10"
            : "rounded-box bg-background shadow-sm menu-link-hover:bg-surface-raised",
        )}
      >
        {menuLinks.map(({ label, href, icon, iconAlt }) => (
          <li key={label}>
            <a className="flex items-center" href={href} {...linkTarget(href)}>
              <Image src={icon} alt={iconAlt} width={20} height={20} />
              <p>{label}</p>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
