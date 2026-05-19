import { expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HomeContent } from "@/components/home-content";

vi.mock("next/navigation", () => ({
	useRouter: () => ({
		refresh: vi.fn(),
	}),
}));

test("renders home page", () => {
	render(<HomeContent />);
	expect(
		screen.getByRole("heading", { level: 1, name: /24x24 SVG 编辑器/i })
	).toBeInTheDocument();
});
