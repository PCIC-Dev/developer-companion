import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Compile workspace TypeScript packages directly.
  transpilePackages: ["@pcic/shared", "@pcic/ui"],

  // Disable automatic upgrade reminders during development.
  experimental: {
    agentUpgrade: false,
  },

  // Don't auto-generate apps/web/AGENTS.md.
  agentRules: false,
};

export default nextConfig;
