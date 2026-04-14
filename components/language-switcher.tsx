"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface LanguageSwitcherProps {
	locale: "en" | "zh";
}

export function LanguageSwitcher({ locale }: LanguageSwitcherProps) {
	const router = useRouter();
	const toggleLanguage = () => {
		const next = locale === "zh" ? "en" : "zh";
		localStorage.setItem("i18nextLng", next);
		document.cookie = `i18nextLng=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
		router.refresh();
	};

	return (
		<Button variant="outline" size="sm" onClick={toggleLanguage}>
			{locale === "zh" ? "EN" : "中"}
		</Button>
	);
}
