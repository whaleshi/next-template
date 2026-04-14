import { expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HomeContent } from "@/components/home-content";
import { Web3Provider } from "@/providers/web3-provider";
import enCommon from "@/locales/en/common.json";

vi.mock("next/navigation", () => ({
	useRouter: () => ({
		refresh: vi.fn(),
	}),
}));

test("renders home page", () => {
	render(
		<Web3Provider locale="en-US">
			<HomeContent locale="en" messages={enCommon} />
		</Web3Provider>
	);
	expect(
		screen.getByRole("heading", { level: 1, name: /Welcome to Next.js/i })
	).toBeInTheDocument();
});
