import Image from "next/image";
import { cn } from "@/lib/utils";
import { LOGO, footerLinks, linkTarget } from "./content";

function Divider() {
  return <hr className="w-1/6 border-t border-muted" />;
}

export default function Footer() {
  return (
    <footer className="bg-background pb-8 pt-24 shadow-md">
      <div className="container mx-auto text-center text-muted">
        <div className="mb-6 flex justify-center">
          <Image src={LOGO.src} alt={LOGO.alt} width={240} height={80} className="h-24 w-auto opacity-80" />
        </div>
        <div className="flex items-center justify-center">
          <Divider />
          <div className="flex space-x-8 px-8">
            {footerLinks.map(({ href, icon, iconAlt, iconClass }) => (
              <a key={href} href={href} {...linkTarget(href)}>
                <img
                  src={icon}
                  alt={iconAlt}
                  className={cn(iconClass, "transition-all duration-300 hover:brightness-100")}
                />
              </a>
            ))}
          </div>
          <Divider />
        </div>

        <div className="mt-4">
          <p className="text-sm text-subtle">© {new Date().getFullYear()} Martin Lacsamana. All rights reserved.</p>
          <p className="mt-2 text-sm">Built using NextJS & TypeScript. No templates were harmed in the making.</p>
        </div>
      </div>
    </footer>
  );
}
