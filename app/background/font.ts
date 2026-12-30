import { Newsreader } from "next/font/google";

/** The same serif as the root layout, preloaded here because this page opens with it. */
export const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-page-serif" });
