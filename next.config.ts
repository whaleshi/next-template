import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	output: "standalone",
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "**",
			},
		],
	},
	// ESLint configuration moved to eslint.config.mjs
	typescript: {
		ignoreBuildErrors: false,
	},
	compiler: {
		removeConsole:
			process.env.NODE_ENV === "production"
				? {
						exclude: ["error"],
					}
				: false,
	},
};

export default nextConfig;
