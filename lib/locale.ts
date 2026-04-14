import enCommon from "@/locales/en/common.json";
import zhCommon from "@/locales/zh/common.json";

interface CookieReader {
	get(name: string): { value: string } | undefined;
}

export type AppLocale = "en" | "zh";

export function resolveLocale(rawLocale?: string): AppLocale {
	return rawLocale?.startsWith("zh") ? "zh" : "en";
}

export function getLocaleFromCookies(cookieStore: CookieReader): AppLocale {
	return resolveLocale(cookieStore.get("i18nextLng")?.value);
}

export function getHtmlLang(locale: AppLocale): "en" | "zh-CN" {
	return locale === "zh" ? "zh-CN" : "en";
}

export function getRainbowLocale(locale: AppLocale): "en-US" | "zh-CN" {
	return locale === "zh" ? "zh-CN" : "en-US";
}

export function getMessages(locale: AppLocale) {
	return locale === "zh" ? zhCommon : enCommon;
}
