import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { Providers } from "@/providers";
import { getHtmlLang, getLocaleFromCookies, getRainbowLocale } from "@/lib/locale";
import "@rainbow-me/rainbowkit/styles.css";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "Next App",
	description: "A production-ready Next.js application",
};

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const cookieStore = await cookies();
	const locale = getLocaleFromCookies(cookieStore);

	return (
		<html
			lang={getHtmlLang(locale)}
			suppressHydrationWarning
			className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
		>
			<body className="flex min-h-full flex-col">
				<Providers locale={getRainbowLocale(locale)}>{children}</Providers>
			</body>
		</html>
	);
}
