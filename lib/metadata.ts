import type { Metadata } from "next";
import { site } from "@/content/site";

export function pageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  const images = [{ url: "/og.jpg", width: 1200, height: 630, alt: `${site.name}, ${site.role}` }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: site.name, type: "website", locale: "en_US", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
