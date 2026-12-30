import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Mona_Sans, Newsreader } from "next/font/google";
import { AudioProvider } from "@/components/layout/AudioProvider";
import { Header } from "@/components/layout/Header";
import { Telemetry } from "@/components/layout/Telemetry";
import { Scene } from "@/components/scene/Scene";
import { Reveal } from "@/components/ui/Reveal";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";
import { homeSections } from "@/lib/nav";
import { validateContent } from "@/lib/validate";
import "./globals.css";

validateContent();

const sans = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona" });
const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-newsreader", preload: false });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: "400", variable: "--font-plex", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  ...pageMetadata({ title: site.title, description: site.description, path: "/" }),
  title: { default: site.title, template: `%s | ${site.name}` },
};

export const viewport: Viewport = { themeColor: site.themeColor, colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { src, ...track } = site.track;
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="button fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
        <AudioProvider src={src}>
          <Scene />
          <Header name={site.name} sections={homeSections} links={site.links} track={track} />
          {children}
          <Telemetry />
          <Reveal />
        </AudioProvider>
      </body>
    </html>
  );
}
