import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CursorGlow from "@/components/layout/CursorGlow";


const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Martin Lacsamana | Software Engineer",
  description: "AWS Certified Developer. Expert Google Searcher.",
  icons: [
    {
      rel: 'icon',
      url: 'https://personal-website-company-images.s3.us-west-1.amazonaws.com/MartinAvatarICON.png',
      sizes: '16x16',
    },
  ],
  openGraph: {
    title: "Martin Lacsamana | Software Engineer",
    description: "AWS Certified Developer. Expert Google Searcher.",
    images: [
      {
        url: "https://personal-website-company-images.s3.us-west-1.amazonaws.com/MartinAvatarICON.png",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={inter.className}>
        <CursorGlow />
        <Navbar />
        {children}
        <Footer/>
      </body>
    </html>
  );
}
