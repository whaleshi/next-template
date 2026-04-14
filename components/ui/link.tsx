import NextLink from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

interface LinkProps extends Omit<
	ComponentPropsWithoutRef<typeof NextLink>,
	"prefetch"
> {
	children: ReactNode;
	prefetch?: boolean | null;
}

export function Link({ prefetch = true, ...props }: LinkProps) {
	return <NextLink prefetch={prefetch} {...props} />;
}
