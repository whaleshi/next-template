"use client";

import { useEffect } from "react";
import { useMounted } from "@/hooks/use-mounted";

export default function Error({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	const mounted = useMounted();
	const isZh =
		mounted &&
		typeof document !== "undefined" &&
		document.documentElement.lang.startsWith("zh");

	useEffect(() => {
		console.error(error);
	}, [error]);

	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-4">
			<h2 className="text-2xl font-semibold">{isZh ? "出错了" : "Something went wrong"}</h2>
			<p className="text-muted-foreground">
				{isZh
					? "很抱歉，页面加载时发生了错误。"
					: "Sorry, an error occurred while loading this page."}
			</p>
			<button
				onClick={reset}
				className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-4 py-2"
			>
				{isZh ? "重试" : "Try again"}
			</button>
		</div>
	);
}
