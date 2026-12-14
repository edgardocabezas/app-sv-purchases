import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/companies",
        destination: "/configuracion",
        permanent: true,
      },
      {
        source: "/companies/:path*",
        destination: "/configuracion",
        permanent: true,
      },
      {
        source: "/export",
        destination: "/anexo",
        permanent: true,
      },
      {
        source: "/export/:path*",
        destination: "/anexo",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
