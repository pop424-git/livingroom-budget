import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static pages in public/gift; a redirect rather than a rewrite keeps their relative file paths working
  redirects: async () => [
    { source: "/gift", destination: "/gift/index.html", permanent: false },
    { source: "/gift/edit", destination: "/gift/edit.html", permanent: false },
  ],
};

export default nextConfig;
