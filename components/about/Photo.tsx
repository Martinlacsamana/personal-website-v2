"use client";
import Image from "next/image";
import { use } from "react";
import type { Photo as PhotoData } from "@/content/types";
import { PhotosReady } from "./Theater";

export function Photo({ photo, sizes, className = "" }: { photo: PhotoData; sizes: string; className?: string }) {
  const ready = use(PhotosReady);
  const image = <Image {...photo} alt={photo.alt} sizes={sizes} quality={85} className={`photo ${className}`} />;
  if (ready) return image;
  return (
    <>
      <span role="img" aria-label={photo.alt} className={`photo ${className}`} style={{ aspectRatio: `${photo.width} / ${photo.height}` }} />
      <noscript>{image}</noscript>
    </>
  );
}
