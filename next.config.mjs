/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    remotePatterns: [
      { protocol: "https", hostname: "personal-website-company-images.s3.us-west-1.amazonaws.com" },
      { protocol: "https", hostname: "personal-website-random-assets.s3.us-west-1.amazonaws.com" },
    ],
  },
  async headers() {
    return [
      { source: "/scene/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;
