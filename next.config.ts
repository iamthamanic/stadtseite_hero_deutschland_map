import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Allow importing root `/components` while App Router lives under `src/`
  experimental: {
    externalDir: true,
  },
  turbopack: {
    root,
  },
};

export default nextConfig;
