import type { ReactNode } from "react";
import type { Locale } from "@rainbow-me/rainbowkit";
import { NavigationProvider } from "./navigation-provider";
import { ThemeProvider } from "./theme-provider";
import { Web3Provider } from "./web3-provider";

interface Props {
	children: ReactNode;
	locale: Locale;
}

export function Providers({ children, locale }: Props) {
	return (
		<NavigationProvider>
			<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
				<Web3Provider locale={locale}>{children}</Web3Provider>
			</ThemeProvider>
		</NavigationProvider>
	);
}
