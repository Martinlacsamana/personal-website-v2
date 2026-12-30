import Image from "next/image";
import type { Photo as PhotoData } from "@/content/types";

export function Photo({ photo, sizes, className = "" }: { photo: PhotoData; sizes: string; className?: string }) {
  return <Image {...photo} alt={photo.alt} sizes={sizes} quality={85} className={`photo h-auto w-full ${className}`} />;
}
