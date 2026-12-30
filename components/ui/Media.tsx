import Image from "next/image";
import type { CoverArt, WorkImage } from "@/content/types";
import { Cover } from "./Cover";

type Props = { image?: WorkImage; cover?: CoverArt; sizes: string; href?: string; className?: string };

/** The shared frame for every work image. With `href` it duplicates the entry's main link for pointer users. */
export function Media({ image, cover = "orbit", sizes, href, className = "aspect-[3/2]" }: Props) {
  const img = image && (
    <Image src={image.src} alt={image.alt} fill sizes={sizes} quality={85} className="frame-media"
      style={image.focus ? { objectPosition: image.focus } : undefined} />
  );
  const inner = !image ? <Cover art={cover} /> : image.kind === "screenshot" ? <span className="frame-inset">{img}</span> : img;
  return (
    <div className={`frame ${className}`} data-kind={image?.kind ?? "cover"}>
      {inner}
      {href && <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className="absolute inset-0 z-[3]" />}
    </div>
  );
}
