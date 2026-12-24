import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The public example uses editable sample data. Retire the old screenshot URLs.
  redirects: () => [
    { source: "/excel-extension-1.png", destination: "/#projects", permanent: false },
    { source: "/excel-extension-2.png", destination: "/#projects", permanent: false },
  ],
  reactCompiler: true,
};

export default nextConfig;
