import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["arima", "exceljs"],
  experimental: {
    authInterrupts: true,
    optimizePackageImports: ["@chakra-ui/react"],
    // CSV imports are capped at 2 MB; the extra room covers multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
