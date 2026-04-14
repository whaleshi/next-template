import { cookies } from "next/headers";
import { HomeContent } from "@/components/home-content";
import { getLocaleFromCookies, getMessages } from "@/lib/locale";

export default async function Home() {
	const cookieStore = await cookies();
	const locale = getLocaleFromCookies(cookieStore);
	const messages = getMessages(locale);

	return <HomeContent locale={locale} messages={messages} />;
}
