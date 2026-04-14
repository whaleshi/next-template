import { ConnectButton } from "@rainbow-me/rainbowkit";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";

interface HomeContentProps {
	locale: "en" | "zh";
	messages: {
		welcome: string;
		description: string;
		read_docs: string;
		test_nav: string;
	};
}

export function HomeContent({ locale, messages }: HomeContentProps) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-8 bg-background px-4 py-12">
			<div className="flex max-w-2xl flex-col items-center gap-4 text-center">
				<h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
					{messages.welcome}
				</h1>
				<p className="text-lg text-muted-foreground">{messages.description}</p>
			</div>
			<div className="flex flex-wrap items-center justify-center gap-4">
				<ConnectButton />
				<ThemeToggle />
				<LanguageSwitcher locale={locale} />
			</div>
			<div className="flex flex-wrap items-center justify-center gap-4">
				<Button variant="default">
					<a
						href="https://nextjs.org/docs"
						target="_blank"
						rel="noopener noreferrer"
						className="text-inherit no-underline"
					>
						{messages.read_docs}
					</a>
				</Button>
				<Button variant="outline">
					<a
						href="https://ui.shadcn.com"
						target="_blank"
						rel="noopener noreferrer"
						className="text-inherit no-underline"
					>
						shadcn/ui
					</a>
				</Button>
				<Button variant="secondary">
					<Link
						href="/not-found-page"
						className="text-inherit no-underline"
					>
						{messages.test_nav}
					</Link>
				</Button>
			</div>
		</div>
	);
}
