import { cookies } from "next/headers";
import { getLocaleFromCookies } from "@/lib/locale";

export default async function Loading() {
	const cookieStore = await cookies();
	const locale = getLocaleFromCookies(cookieStore);

	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-3">
			<div className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent" />
			<p className="text-sm text-muted-foreground">
				{locale === "zh" ? "加载中..." : "Loading..."}
			</p>
		</div>
	);
}
