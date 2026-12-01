import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["arima"],
  experimental: {
    authInterrupts: true,
    optimizePackageImports: ["@chakra-ui/react"],
  },
};

export default nextConfig;
