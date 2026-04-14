import { cookies } from "next/headers";
import Link from "next/link";
import { getLocaleFromCookies } from "@/lib/locale";

export default async function NotFound() {
	const cookieStore = await cookies();
	const locale = getLocaleFromCookies(cookieStore);
	const isZh = locale === "zh";

	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-4">
			<h2 className="text-4xl font-bold">404</h2>
			<p className="text-muted-foreground">
				{isZh ? "页面未找到" : "Page not found"}
			</p>
			<Link
				href="/"
				className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-4 py-2"
			>
				{isZh ? "返回首页" : "Back to Home"}
			</Link>
		</div>
	);
}
