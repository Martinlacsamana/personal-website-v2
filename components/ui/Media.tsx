import Image from "next/image";
import type { WorkImage } from "@/content/types";
import { Cover } from "./Cover";

type Props = {
  image?: WorkImage;
  sizes: string;
  href?: string;
  className?: string;
  /** Sets the picture on a shared lit stage in the site's tones, returning its own colors on hover. */
  toned?: boolean;
};

/** Maps any picture onto the palette of the flight: night blue through dusk to amber. */
export function ToneFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <filter id="tone" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.05 0.16 0.42 0.78 0.96" />
          <feFuncG type="table" tableValues="0.07 0.17 0.32 0.55 0.82" />
          <feFuncB type="table" tableValues="0.14 0.32 0.42 0.46 0.7" />
        </feComponentTransfer>
      </filter>
      {/* Screens are mostly white, so their highlights are held down. */}
      <filter id="tone-screen" colorInterpolationFilters="sRGB">
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="table" tableValues="0.04 0.1 0.24 0.46 0.66" />
          <feFuncG type="table" tableValues="0.06 0.13 0.24 0.4 0.58" />
          <feFuncB type="table" tableValues="0.12 0.24 0.36 0.46 0.56" />
        </feComponentTransfer>
      </filter>
    </svg>
  );
}

/** The shared frame for every work image. With `href` it duplicates the entry's main link for pointer users. */
export function Media({ image, sizes, href, className = "aspect-[3/2]", toned }: Props) {
  const img = image && (
    <Image src={image.src} alt={image.alt} fill sizes={sizes} quality={85} className="frame-media"
      style={image.focus ? { objectPosition: image.focus } : undefined} />
  );
  const inner = !image ? <Cover /> : image.kind === "screenshot" || toned ? <span className="frame-inset">{img}</span> : img;
  return (
    <div className={`frame ${className}`} data-kind={image?.kind ?? "cover"} data-toned={toned && image ? "" : undefined}>
      {inner}
      {href && <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className="absolute inset-0 z-[3]" />}
    </div>
  );
}
