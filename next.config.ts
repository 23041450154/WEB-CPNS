import type { NextConfig } from "next";

// Di Vercel, /api diteruskan ke server VPS. Di VPS variabel ini dikosongkan supaya /api dijawab langsung.
const backendUrl = process.env.BACKEND_URL?.replace(/\/+$/, "");

if (process.env.VERCEL && !backendUrl) {
  throw new Error("BACKEND_URL wajib diisi di Vercel, misalnya https://api.domainmu.com");
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Dependensi opsional exceljs tidak bisa dibundel, jadi dimuat langsung dari node_modules.
  serverExternalPackages: ["exceljs"],
  async rewrites() {
    return {
      beforeFiles: backendUrl
        ? [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }]
        : [],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
