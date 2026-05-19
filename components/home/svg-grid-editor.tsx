"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
	Check,
	Copy,
	Eraser,
	Paintbrush,
	RotateCcw,
	Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type CellColor = string | null;

type SvgRect = {
	x: number;
	y: number;
	width: number;
	fill: string;
};

type ParseResult = {
	cells: CellColor[];
	error: string | null;
};

const GRID_SIZE = 24;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;
const DEFAULT_COLOR = "#ff0000";
const EMPTY_GRID = Array.from<CellColor>({ length: CELL_COUNT }).fill(null);

const DEFAULT_SVG_INPUT = `<svg
			width="24"
			height="24"
			viewBox="0 0 24 24"
			xmlns="http://www.w3.org/2000/svg"
			shapeRendering="crispEdges"
			{...props}
		>
			<rect x="9" y="2" width="1" height="1" fill="#ff0000" />
			<rect x="13" y="2" width="1" height="1" fill="#ff0000" />
			<rect x="9" y="3" width="2" height="1" fill="#ff0000" />
			<rect x="13" y="3" width="2" height="1" fill="#ff0000" />
			<rect x="10" y="4" width="2" height="1" fill="#ff0000" />
			<rect x="14" y="4" width="3" height="1" fill="#ff0000" />
			<rect x="11" y="5" width="8" height="1" fill="#ff0000" />
			<rect x="9" y="6" width="6" height="1" fill="#ff0000" />
			<rect x="16" y="6" width="4" height="1" fill="#ff0000" />
			<rect x="10" y="7" width="5" height="1" fill="#ff0000" />
			<rect x="16" y="7" width="5" height="1" fill="#ff0000" />
			<rect x="11" y="8" width="9" height="1" fill="#ff0000" />
			<rect x="9" y="9" width="9" height="1" fill="#ff0000" />
			<rect x="10" y="10" width="9" height="1" fill="#ff0000" />
			<rect x="11" y="11" width="9" height="1" fill="#ff0000" />
			<rect x="9" y="12" width="7" height="1" fill="#ff0000" />
			<rect x="10" y="13" width="7" height="1" fill="#ff0000" />
			<rect x="8" y="14" width="11" height="1" fill="#ff0000" />
			<rect x="3" y="15" width="2" height="1" fill="#ff0000" />
			<rect x="9" y="15" width="9" height="1" fill="#ff0000" />
			<rect x="19" y="15" width="1" height="1" fill="#ff0000" />
			<rect x="2" y="16" width="2" height="1" fill="#ff0000" />
			<rect x="5" y="16" width="1" height="1" fill="#ff0000" />
			<rect x="8" y="16" width="9" height="1" fill="#ff0000" />
			<rect x="2" y="17" width="1" height="1" fill="#ff0000" />
			<rect x="7" y="17" width="11" height="1" fill="#ff0000" />
			<rect x="2" y="18" width="2" height="1" fill="#ff0000" />
			<rect x="6" y="18" width="13" height="1" fill="#ff0000" />
			<rect x="2" y="19" width="17" height="1" fill="#ff0000" />
			<rect x="3" y="20" width="15" height="1" fill="#ff0000" />
			<rect x="4" y="21" width="4" height="1" fill="#ff0000" />
			<rect x="9" y="21" width="3" height="1" fill="#ff0000" />
			<rect x="14" y="21" width="3" height="1" fill="#ff0000" />
			<rect x="9" y="22" width="4" height="1" fill="#ff0000" />
			<rect x="14" y="22" width="4" height="1" fill="#ff0000" />
		</svg>`;

const GRID_PATH = Array.from({ length: GRID_SIZE + 1 }, (_, index) => {
	return `M${index} 0V${GRID_SIZE}M0 ${index}H${GRID_SIZE}`;
}).join("");

function createEmptyCells() {
	return [...EMPTY_GRID];
}

function expandHexColor(value: string) {
	const color = value.trim().toLowerCase();

	if (/^#[0-9a-f]{3}$/.test(color)) {
		return `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}`;
	}

	if (/^#[0-9a-f]{6}$/.test(color)) {
		return color;
	}

	return value.trim();
}

function isHexColor(value: string) {
	return /^#[0-9a-f]{6}$/i.test(value.trim());
}

function readNumber(value: string | null, fallback = 0) {
	if (value === null) return fallback;

	const number = Number.parseFloat(value);
	return Number.isFinite(number) ? number : fallback;
}

function readFillValue(
	directFill: string | null | undefined,
	style: string | null | undefined
) {
	const styleFill = style?.match(/(?:^|;)\s*fill\s*:\s*([^;]+)/i)?.[1];
	const fill = expandHexColor(directFill ?? styleFill ?? DEFAULT_COLOR);

	if (fill.toLowerCase() === "none" || fill.toLowerCase() === "transparent") {
		return null;
	}

	return fill;
}

function readFill(rect: Element) {
	return readFillValue(rect.getAttribute("fill"), rect.getAttribute("style"));
}

function extractSvgMarkup(source: string) {
	const cleaned = source.replace(/\{\s*\.\.\.[^}]+\}/g, "");
	const start = cleaned.indexOf("<svg");
	const end = cleaned.lastIndexOf("</svg>");

	if (start === -1 || end === -1) {
		return cleaned.trim();
	}

	return cleaned.slice(start, end + "</svg>".length);
}

function paintRectCells(
	cells: CellColor[],
	fill: string | null,
	x: number,
	y: number,
	width: number,
	height: number
) {
	if (!fill || width <= 0 || height <= 0) return;

	const startX = Math.max(0, Math.floor(x));
	const startY = Math.max(0, Math.floor(y));
	const endX = Math.min(GRID_SIZE, Math.ceil(x + width));
	const endY = Math.min(GRID_SIZE, Math.ceil(y + height));

	for (let row = startY; row < endY; row++) {
		for (let col = startX; col < endX; col++) {
			cells[row * GRID_SIZE + col] = fill;
		}
	}
}

function parseRectAttributes(markup: string) {
	const attributes = new Map<string, string>();
	const attributePattern = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

	for (const match of markup.matchAll(attributePattern)) {
		attributes.set(match[1], match[2] ?? match[3] ?? "");
	}

	return attributes;
}

function parseSvgWithRegex(source: string): ParseResult {
	const cells = createEmptyCells();
	const rectMarkup =
		extractSvgMarkup(source).match(/<rect\b[^>]*\/?>/gi) ?? [];

	if (rectMarkup.length === 0) {
		return { cells, error: "没有找到 rect 像素" };
	}

	for (const markup of rectMarkup) {
		const attributes = parseRectAttributes(markup);

		paintRectCells(
			cells,
			readFillValue(attributes.get("fill"), attributes.get("style")),
			readNumber(attributes.get("x") ?? null),
			readNumber(attributes.get("y") ?? null),
			readNumber(attributes.get("width") ?? null),
			readNumber(attributes.get("height") ?? null)
		);
	}

	return { cells, error: null };
}

function parseSvgSource(source: string): ParseResult {
	const cells = createEmptyCells();

	if (source.trim().length === 0) {
		return { cells, error: null };
	}

	if (typeof DOMParser === "undefined") {
		return parseSvgWithRegex(source);
	}

	const parser = new DOMParser();
	const document = parser.parseFromString(
		extractSvgMarkup(source),
		"image/svg+xml"
	);
	const parserError = document.querySelector("parsererror");

	if (parserError) {
		return parseSvgWithRegex(source);
	}

	const rects = Array.from(document.querySelectorAll("rect"));

	if (rects.length === 0) {
		return { cells, error: "没有找到 rect 像素" };
	}

	for (const rect of rects) {
		paintRectCells(
			cells,
			readFill(rect),
			readNumber(rect.getAttribute("x")),
			readNumber(rect.getAttribute("y")),
			readNumber(rect.getAttribute("width")),
			readNumber(rect.getAttribute("height"))
		);
	}

	return { cells, error: null };
}

function buildRects(cells: CellColor[]) {
	const rects: SvgRect[] = [];

	for (let y = 0; y < GRID_SIZE; y++) {
		let x = 0;

		while (x < GRID_SIZE) {
			const fill = cells[y * GRID_SIZE + x];

			if (!fill) {
				x++;
				continue;
			}

			let width = 1;

			while (
				x + width < GRID_SIZE &&
				cells[y * GRID_SIZE + x + width] === fill
			) {
				width++;
			}

			rects.push({ x, y, width, fill });
			x += width;
		}
	}

	return rects;
}

function escapeAttribute(value: string) {
	return value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

function buildSvg(rects: SvgRect[]) {
	const rectMarkup = rects
		.map((rect) => {
			return `\t<rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="1" fill="${escapeAttribute(rect.fill)}" />`;
		})
		.join("\n");

	return [
		`<svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">`,
		rectMarkup,
		`</svg>`,
	]
		.filter(Boolean)
		.join("\n");
}

export function SvgGridEditor() {
	const initialParseResult = useMemo(
		() => parseSvgSource(DEFAULT_SVG_INPUT),
		[]
	);
	const outputRef = useRef<HTMLTextAreaElement | null>(null);
	const [source, setSource] = useState(DEFAULT_SVG_INPUT);
	const [cells, setCells] = useState<CellColor[]>(initialParseResult.cells);
	const [activeColor, setActiveColor] = useState(DEFAULT_COLOR);
	const [tool, setTool] = useState<"paint" | "erase">("paint");
	const [isPainting, setIsPainting] = useState(false);
	const [parseError, setParseError] = useState<string | null>(
		initialParseResult.error
	);
	const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
		"idle"
	);

	const rects = useMemo(() => buildRects(cells), [cells]);
	const generatedSvg = useMemo(() => buildSvg(rects), [rects]);
	const filledCellCount = useMemo(
		() => cells.filter((cell) => cell !== null).length,
		[cells]
	);
	const palette = useMemo(() => {
		return Array.from(
			new Set(cells.filter((cell): cell is string => Boolean(cell)))
		);
	}, [cells]);

	const applySource = useCallback((value: string) => {
		const result = parseSvgSource(value);

		setParseError(result.error);

		if (!result.error) {
			setCells(result.cells);
		}
	}, []);

	const paintCell = useCallback(
		(index: number) => {
			setCells((currentCells) => {
				const nextCells = [...currentCells];
				nextCells[index] =
					tool === "erase"
						? null
						: activeColor.trim() || DEFAULT_COLOR;
				return nextCells;
			});
		},
		[activeColor, tool]
	);

	const clearGrid = useCallback(() => {
		setCells(createEmptyCells());
		setParseError(null);
		setCopyState("idle");
	}, []);

	const copySvg = useCallback(async () => {
		const selectOutput = () => {
			const output = outputRef.current;

			if (!output) return false;

			output.focus();
			output.select();
			return document.execCommand("copy");
		};

		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(generatedSvg);
				setCopyState("copied");
				return;
			}
		} catch {
			if (selectOutput()) {
				setCopyState("copied");
				return;
			}
		}

		setCopyState(selectOutput() ? "copied" : "failed");
	}, [generatedSvg]);

	return (
		<main className="bg-background text-foreground min-h-full">
			<section className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
				<header className="border-border flex flex-col gap-3 border-b pb-5 md:flex-row md:items-end md:justify-between">
					<div className="space-y-1">
						<p className="text-muted-foreground text-xs font-semibold tracking-[0.28em] uppercase">
							UPEG
						</p>
						<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
							24x24 SVG 编辑器
						</h1>
					</div>
					<div className="text-muted-foreground flex items-center gap-2 text-sm">
						<span>{filledCellCount} / 576</span>
						<span className="h-1.5 w-1.5 rounded-full bg-red-500" />
						<span>{rects.length} rect</span>
					</div>
				</header>

				<div className="grid gap-5 xl:grid-cols-[minmax(280px,0.85fr)_minmax(360px,1.1fr)_minmax(280px,0.85fr)]">
					<section className="border-border bg-card flex min-h-[560px] flex-col rounded-md border">
						<div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3">
							<h2 className="text-sm font-semibold">SVG 输入</h2>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => applySource(source)}
							>
								<Upload />
								导入
							</Button>
						</div>
						<textarea
							value={source}
							onChange={(event) => {
								const nextSource = event.target.value;

								setSource(nextSource);
								applySource(nextSource);
								setCopyState("idle");
							}}
							spellCheck={false}
							wrap="off"
							className="text-foreground placeholder:text-muted-foreground min-h-0 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-xs leading-5 outline-none"
							aria-label="SVG 输入"
						/>
						<div className="border-border text-muted-foreground border-t px-4 py-3 text-xs">
							{parseError ?? "已读取 SVG rect"}
						</div>
					</section>

					<section className="border-border bg-card flex flex-col gap-4 rounded-md border p-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<Button
									type="button"
									variant={
										tool === "paint" ? "default" : "outline"
									}
									size="sm"
									onClick={() => setTool("paint")}
								>
									<Paintbrush />
									画笔
								</Button>
								<Button
									type="button"
									variant={
										tool === "erase" ? "default" : "outline"
									}
									size="sm"
									onClick={() => setTool("erase")}
								>
									<Eraser />
									橡皮
								</Button>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={clearGrid}
							>
								<RotateCcw />
								清空
							</Button>
						</div>

						<div className="flex flex-wrap items-center gap-2">
							<label
								className="text-sm font-medium"
								htmlFor="active-color"
							>
								颜色
							</label>
							<input
								id="active-color"
								type="color"
								value={
									isHexColor(activeColor)
										? activeColor
										: DEFAULT_COLOR
								}
								onChange={(event) => {
									setActiveColor(event.target.value);
									setTool("paint");
								}}
								className="border-border bg-background h-9 w-12 cursor-pointer rounded-md border p-1"
								aria-label="颜色选择器"
							/>
							<input
								value={activeColor}
								onChange={(event) => {
									setActiveColor(event.target.value);
									setTool("paint");
								}}
								spellCheck={false}
								className="border-border bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-32 rounded-md border px-3 font-mono text-sm outline-none focus-visible:ring-3"
								aria-label="当前颜色"
							/>
							<div className="flex flex-wrap items-center gap-1">
								{palette.map((color) => (
									<button
										key={color}
										type="button"
										onClick={() => {
											setActiveColor(color);
											setTool("paint");
										}}
										className="border-border bg-background hover:bg-muted focus-visible:border-ring focus-visible:ring-ring/50 grid size-7 place-items-center rounded-md border transition outline-none focus-visible:ring-3"
										aria-label={`选择 ${color}`}
										title={color}
									>
										<svg
											viewBox="0 0 16 16"
											className="size-4"
											aria-hidden="true"
										>
											<rect
												width="16"
												height="16"
												fill={color}
											/>
										</svg>
									</button>
								))}
							</div>
						</div>

						<div
							className="border-border bg-background relative mx-auto aspect-square w-full max-w-[640px] overflow-hidden rounded-md border shadow-sm"
							onPointerLeave={() => setIsPainting(false)}
							onPointerUp={() => setIsPainting(false)}
						>
							<svg
								viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
								className="text-border absolute inset-0 h-full w-full"
								shapeRendering="crispEdges"
								aria-hidden="true"
							>
								<rect
									width={GRID_SIZE}
									height={GRID_SIZE}
									className="fill-background"
								/>
								{rects.map((rect) => (
									<rect
										key={`${rect.x}-${rect.y}-${rect.width}-${rect.fill}`}
										x={rect.x}
										y={rect.y}
										width={rect.width}
										height="1"
										fill={rect.fill}
									/>
								))}
								<path
									d={GRID_PATH}
									stroke="currentColor"
									strokeWidth="0.035"
									vectorEffect="non-scaling-stroke"
									fill="none"
								/>
							</svg>
							<div
								className="absolute inset-0 grid grid-cols-[repeat(24,minmax(0,1fr))] grid-rows-[repeat(24,minmax(0,1fr))]"
								role="grid"
								aria-label="24x24 像素格"
							>
								{cells.map((cell, index) => {
									const x = index % GRID_SIZE;
									const y = Math.floor(index / GRID_SIZE);

									return (
										<button
											key={`${x}-${y}`}
											type="button"
											className="focus-visible:bg-primary/20 touch-none bg-transparent p-0 outline-none"
											onPointerDown={(event) => {
												event.preventDefault();
												setIsPainting(true);
												paintCell(index);
											}}
											onPointerEnter={() => {
												if (isPainting)
													paintCell(index);
											}}
											onPointerUp={() =>
												setIsPainting(false)
											}
											aria-label={`${x},${y}${cell ? ` ${cell}` : ""}`}
										/>
									);
								})}
							</div>
						</div>
					</section>

					<section className="border-border bg-card flex min-h-[560px] flex-col rounded-md border">
						<div className="border-border flex items-center justify-between gap-3 border-b px-4 py-3">
							<h2 className="text-sm font-semibold">SVG 输出</h2>
							<Button type="button" size="sm" onClick={copySvg}>
								{copyState === "copied" ? <Check /> : <Copy />}
								{copyState === "copied" ? "已复制" : "复制 SVG"}
							</Button>
						</div>
						<textarea
							ref={outputRef}
							value={generatedSvg}
							readOnly
							spellCheck={false}
							wrap="off"
							className="text-foreground min-h-0 flex-1 resize-none bg-transparent px-4 py-3 font-mono text-xs leading-5 outline-none"
							aria-label="SVG 输出"
						/>
						<div className="border-border text-muted-foreground border-t px-4 py-3 text-xs">
							{copyState === "failed"
								? "复制失败"
								: "生成 SVG 已更新"}
						</div>
					</section>
				</div>
			</section>
		</main>
	);
}
