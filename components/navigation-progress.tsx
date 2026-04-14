"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";

export function NavigationProgress() {
	const pathname = usePathname();
	const searchParams = useSearchParams();

	useEffect(() => {
		NProgress.done();
	}, [pathname, searchParams]);

	useEffect(() => {
		const handleAnchorClick = (e: MouseEvent) => {
			const target = e.currentTarget as HTMLAnchorElement;
			const targetUrl = new URL(target.href, window.location.href);
			const currentUrl = new URL(window.location.href);

			// 只在同域导航时触发进度条
			if (
				targetUrl.pathname !== currentUrl.pathname ||
				targetUrl.search !== currentUrl.search
			) {
				NProgress.start();
			}
		};

		const handleMutation = () => {
			const anchors = document.querySelectorAll("a[href]");
			anchors.forEach((anchor) => {
				anchor.removeEventListener(
					"click",
					handleAnchorClick as EventListener
				);
				anchor.addEventListener(
					"click",
					handleAnchorClick as EventListener
				);
			});
		};

		const observer = new MutationObserver(handleMutation);
		handleMutation();
		observer.observe(document.body, { childList: true, subtree: true });

		return () => {
			observer.disconnect();
			const anchors = document.querySelectorAll("a[href]");
			anchors.forEach((anchor) => {
				anchor.removeEventListener(
					"click",
					handleAnchorClick as EventListener
				);
			});
		};
	}, []);

	return null;
}
