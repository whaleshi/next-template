"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider } from "wagmi";
import {
	RainbowKitProvider,
	darkTheme,
	lightTheme,
	type Locale,
} from "@rainbow-me/rainbowkit";
import { useTheme } from "next-themes";
import { config } from "@/lib/wagmi";
import { useState } from "react";
import { useMounted } from "@/hooks/use-mounted";

interface Web3ProviderProps {
	children: React.ReactNode;
	locale: Locale;
}

export function Web3Provider({ children, locale }: Web3ProviderProps) {
	const [queryClient] = useState(() => new QueryClient());
	const { resolvedTheme } = useTheme();
	const mounted = useMounted();

	const rainbowTheme =
		resolvedTheme === "dark"
			? darkTheme({
					accentColor: "hsl(0 0% 98%)",
					accentColorForeground: "hsl(0 0% 9%)",
				})
			: lightTheme({
					accentColor: "hsl(0 0% 9%)",
					accentColorForeground: "hsl(0 0% 98%)",
				});

	return (
		<WagmiProvider config={config}>
			<QueryClientProvider client={queryClient}>
				<RainbowKitProvider
					locale={locale}
					theme={mounted ? rainbowTheme : lightTheme()}
				>
					{children}
				</RainbowKitProvider>
			</QueryClientProvider>
		</WagmiProvider>
	);
}
