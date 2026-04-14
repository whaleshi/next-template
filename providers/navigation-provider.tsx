"use client";

import { Suspense } from "react";
import { NavigationProgress } from "@/components/navigation-progress";

export function NavigationProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<>
			<Suspense fallback={null}>
				<NavigationProgress />
			</Suspense>
			{children}
		</>
	);
}
