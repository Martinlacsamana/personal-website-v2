import type { Metadata } from "next";

// Next.js 16 lets the root layout's title override the built-in 404 title.
export const metadata: Metadata = {
  title: "404: This page could not be found.",
};

// Reuse Next's built-in 404 page so its look stays the same.
export { default } from "next/dist/client/components/builtin/not-found";
