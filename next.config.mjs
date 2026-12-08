/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // The wallpaper image reads the Alegreya font files at runtime, so they ship with that route.
  outputFileTracingIncludes: { "/statement/wallpaper": ["./src/app/statement/fonts/**"] },
  // My feedback accepts a file of up to 4 MB, sent through a server action.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default nextConfig;
