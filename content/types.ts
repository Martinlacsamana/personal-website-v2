/** Text with optional emphasis, so prose can live in data. */
export type RichText = (string | { text: string; em: Emphasis })[];
export type Emphasis = "strong" | "accent" | "italic" | "underline";

export type Photo = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export type WorkImage = Photo & {
  /** Screenshots sit inset on a mat; artwork fills the frame. */
  kind: "screenshot" | "artwork";
  /** CSS object-position, for example "50% 20%". */
  focus?: string;
};

export type CoverArt = "waveform" | "chat" | "commits" | "orbit";

export type ExternalLink = { label: string; href: string };
