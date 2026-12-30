/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "personal-website-company-images.s3.us-west-1.amazonaws.com" },
      { protocol: "https", hostname: "personal-website-random-assets.s3.us-west-1.amazonaws.com" },
    ],
    // Keep the Next.js 14 image sizes, including 16px.
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
};

export default nextConfig;
