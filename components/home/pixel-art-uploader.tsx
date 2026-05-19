"use client";

import { useCallback, useMemo, useState } from "react";
import { ImageUp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	generateSvg,
	getImageParams,
	type UpegLayerTemplates,
	type UpegMetadata,
	type UpegRect,
} from "@/components/home/upeg-svg-generator";

type Pixel = {
	r: number;
	g: number;
	b: number;
	a: number;
};

type Rect = {
	x: number;
	y: number;
	width: number;
	height: number;
	fill: string;
};

type PixelArtResult = {
	id: string;
	styleName: string;
	svg: string;
	grid: (string | null)[][];
	rects: Rect[];
	palette: string[];
	gridSize: number;
	sourceName: string;
};

type PixelArtStyle = {
	id: string;
	name: string;
	description: string;
	transform: (pixel: Pixel) => Pixel;
};

const DEFAULT_GRID_SIZE = 24;
const DEFAULT_COLOR_COUNT = 24;
const DEFAULT_FILL_TOLERANCE = 48;
const TRANSPARENT_BACKGROUND_COLOR = "#f8fafc";

type MaskTool = "fill" | "pixel" | "brush";

const NFT_COLOR_PALETTE = [
	"#08011f",
	"#f8fafc",
	"#ff2d55",
	"#ff7a00",
	"#ffd60a",
	"#34c759",
	"#00d4ff",
	"#0a84ff",
	"#7d5fff",
	"#ff4fd8",
	"#b8ff2c",
	"#ff3366",
	"#00ffa3",
	"#5e17eb",
	"#fffb7d",
	"#111827",
	"#fb7185",
	"#38bdf8",
	"#a3e635",
	"#f97316",
	"#c084fc",
	"#2dd4bf",
	"#f43f5e",
	"#e2e8f0",
];

type PartName =
	| "background"
	| "body"
	| "eyes"
	| "hair"
	| "horn"
	| "legs"
	| "wings"
	| "tail"
	| "accessory";

type GeneratedArtwork = {
	result: PixelArtResult;
	partMap: (PartName | null)[];
};

type PartDefinition = {
	name: PartName;
	label: string;
	defaultColor: string;
	markerClassName: string;
};

const PART_DEFINITIONS: PartDefinition[] = [
	{
		name: "background",
		label: "Background",
		defaultColor: "#c7b99d",
		markerClassName: "bg-stone-300/70",
	},
	{
		name: "body",
		label: "Body",
		defaultColor: "#7c3aed",
		markerClassName: "bg-violet-500/65",
	},
	{
		name: "eyes",
		label: "Eyes",
		defaultColor: "#f8fafc",
		markerClassName: "bg-sky-300/75",
	},
	{
		name: "hair",
		label: "Hair",
		defaultColor: "#ec4899",
		markerClassName: "bg-pink-500/65",
	},
	{
		name: "horn",
		label: "Horn",
		defaultColor: "#facc15",
		markerClassName: "bg-yellow-400/70",
	},
	{
		name: "legs",
		label: "Legs",
		defaultColor: "#22c55e",
		markerClassName: "bg-green-500/65",
	},
	{
		name: "wings",
		label: "Wings",
		defaultColor: "#38bdf8",
		markerClassName: "bg-cyan-400/65",
	},
	{
		name: "tail",
		label: "Tail",
		defaultColor: "#fb923c",
		markerClassName: "bg-orange-400/65",
	},
	{
		name: "accessory",
		label: "Accessory",
		defaultColor: "#f43f5e",
		markerClassName: "bg-rose-500/65",
	},
];

const PART_MARKER_CLASS_NAMES = PART_DEFINITIONS.reduce(
	(classNames, part) => ({
		...classNames,
		[part.name]: part.markerClassName,
	}),
	{} as Record<PartName, string>
);

function clamp(value: number) {
	return Math.max(0, Math.min(255, Math.round(value)));
}

function componentToHex(value: number) {
	return clamp(value).toString(16).padStart(2, "0");
}

function pixelToHex(pixel: Pixel) {
	return `#${componentToHex(pixel.r)}${componentToHex(pixel.g)}${componentToHex(pixel.b)}`;
}

function quantizeChannel(value: number) {
	return Math.round(value / 32) * 32;
}

function colorDistance(a: Pixel, hex: string) {
	const r = Number.parseInt(hex.slice(1, 3), 16);
	const g = Number.parseInt(hex.slice(3, 5), 16);
	const b = Number.parseInt(hex.slice(5, 7), 16);

	return (a.r - r) ** 2 + (a.g - g) ** 2 + (a.b - b) ** 2;
}

function hexToPixel(hex: string): Pixel {
	return {
		r: Number.parseInt(hex.slice(1, 3), 16),
		g: Number.parseInt(hex.slice(3, 5), 16),
		b: Number.parseInt(hex.slice(5, 7), 16),
		a: 255,
	};
}

function buildPalette(pixels: Pixel[], maxColors: number) {
	const colorCounts = new Map<string, number>();

	for (const pixel of pixels) {
		const color =
			pixel.a < 16
				? TRANSPARENT_BACKGROUND_COLOR
				: pixelToHex({
						...pixel,
						r: Math.min(255, quantizeChannel(pixel.r)),
						g: Math.min(255, quantizeChannel(pixel.g)),
						b: Math.min(255, quantizeChannel(pixel.b)),
					});

		colorCounts.set(color, (colorCounts.get(color) ?? 0) + 1);
	}

	return [...colorCounts.entries()]
		.sort((a, b) => b[1] - a[1])
		.slice(0, maxColors)
		.map(([color]) => color);
}

function nearestPaletteColor(pixel: Pixel, palette: string[]) {
	let nearest = palette[0] ?? "#000000";
	let nearestDistance = Number.POSITIVE_INFINITY;

	for (const color of palette) {
		const distance = colorDistance(pixel, color);

		if (distance < nearestDistance) {
			nearest = color;
			nearestDistance = distance;
		}
	}

	return nearest;
}

function hasPart(part: PartName, partMap: (PartName | null)[]) {
	return partMap.some((value) => value === part);
}

function seededIndex(seed: string, salt: string, max: number) {
	if (max <= 0) return 0;

	let hash = 2166136261;
	const input = `${seed}:${salt}`;

	for (let index = 0; index < input.length; index++) {
		hash ^= input.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}

	return Math.abs(hash) % max;
}

function buildUpegMetadata(
	result: PixelArtResult,
	partMap: (PartName | null)[],
	metadataPalette: string[]
): UpegMetadata {
	const seed = `${result.sourceName}:${result.id}:${result.styleName}`;

	return {
		backGroundColor: seededIndex(
			seed,
			"backGroundColor",
			metadataPalette.length
		),
		body: hasPart("body", partMap) ? 1 : 0,
		eyes: hasPart("eyes", partMap) ? 1 : 0,
		hair: hasPart("hair", partMap) ? 1 : 0,
		horn: hasPart("horn", partMap) ? 1 : 0,
		legsBack: hasPart("legs", partMap) ? 1 : 0,
		legsFront: hasPart("legs", partMap) ? 1 : 0,
		wings: hasPart("wings", partMap) ? 1 : 0,
		tail: hasPart("tail", partMap) ? 1 : 0,
		accessories: hasPart("accessory", partMap) ? 1 : 0,
		ground: 0,
		bodyColor: seededIndex(seed, "bodyColor", metadataPalette.length),
		eyesColor: seededIndex(seed, "eyesColor", metadataPalette.length),
		hairColor: seededIndex(seed, "hairColor", metadataPalette.length),
		hornColor: seededIndex(seed, "hornColor", metadataPalette.length),
		groundColor: seededIndex(seed, "groundColor", metadataPalette.length),
		accessoriesColor: seededIndex(
			seed,
			"accessoriesColor",
			metadataPalette.length
		),
		tailColor: seededIndex(seed, "tailColor", metadataPalette.length),
	};
}

function buildMaskedGrid(
	result: PixelArtResult,
	partMap: (PartName | null)[],
	metadata: UpegMetadata,
	maskOnly = false
) {
	const backgroundColor =
		NFT_COLOR_PALETTE[metadata.backGroundColor] ??
		TRANSPARENT_BACKGROUND_COLOR;

	return result.grid.map((row, rowIndex) =>
		row.map((color, colIndex) => {
			if (!color) return backgroundColor;

			const part = partMap[rowIndex * DEFAULT_GRID_SIZE + colIndex];
			if (part === "background") return backgroundColor;
			if (!part) {
				return maskOnly || color === TRANSPARENT_BACKGROUND_COLOR
					? backgroundColor
					: color;
			}
			if (part === "body" || part === "legs" || part === "wings") {
				return NFT_COLOR_PALETTE[metadata.bodyColor] ?? color;
			}
			if (part === "eyes")
				return NFT_COLOR_PALETTE[metadata.eyesColor] ?? color;
			if (part === "hair")
				return NFT_COLOR_PALETTE[metadata.hairColor] ?? color;
			if (part === "horn")
				return NFT_COLOR_PALETTE[metadata.hornColor] ?? color;
			if (part === "accessory") {
				return NFT_COLOR_PALETTE[metadata.accessoriesColor] ?? color;
			}
			if (part === "tail")
				return NFT_COLOR_PALETTE[metadata.tailColor] ?? color;
			return color;
		})
	);
}

function renderMaskedSvg(
	result: PixelArtResult,
	partMap: (PartName | null)[],
	maskOnly = false
) {
	const metadata = buildUpegMetadata(result, partMap, NFT_COLOR_PALETTE);
	const grid = buildMaskedGrid(result, partMap, metadata, maskOnly);
	const rects = mergeHorizontalRects(grid);
	const templates = buildTemplatesFromPartMap(partMap);

	return {
		metadata,
		rects,
		svg: maskOnly
			? generateSvg(metadata, templates, result.gridSize)
			: rectsToSvg(rects, result.gridSize),
	};
}

function setPartAt(
	partMap: (PartName | null)[],
	row: number,
	col: number,
	part: PartName
) {
	if (
		row < 0 ||
		col < 0 ||
		row >= DEFAULT_GRID_SIZE ||
		col >= DEFAULT_GRID_SIZE
	) {
		return;
	}

	partMap[row * DEFAULT_GRID_SIZE + col] = part;
}

function getPartBounds(partMap: (PartName | null)[], parts: PartName[]) {
	let minRow = DEFAULT_GRID_SIZE;
	let minCol = DEFAULT_GRID_SIZE;
	let maxRow = -1;
	let maxCol = -1;

	for (let index = 0; index < partMap.length; index++) {
		const part = partMap[index];
		if (!part || !parts.includes(part)) continue;

		const row = Math.floor(index / DEFAULT_GRID_SIZE);
		const col = index % DEFAULT_GRID_SIZE;
		minRow = Math.min(minRow, row);
		minCol = Math.min(minCol, col);
		maxRow = Math.max(maxRow, row);
		maxCol = Math.max(maxCol, col);
	}

	if (maxRow < 0) return null;
	return { minRow, minCol, maxRow, maxCol };
}

function shiftParts(
	partMap: (PartName | null)[],
	parts: PartName[],
	rowOffset: number,
	colOffset: number
) {
	const next = partMap.map((part) =>
		part && parts.includes(part) ? null : part
	);

	for (let index = 0; index < partMap.length; index++) {
		const part = partMap[index];
		if (!part || !parts.includes(part)) continue;

		const row = Math.floor(index / DEFAULT_GRID_SIZE) + rowOffset;
		const col = (index % DEFAULT_GRID_SIZE) + colOffset;
		setPartAt(next, row, col, part);
	}

	return next;
}

function expandPart(
	partMap: (PartName | null)[],
	part: PartName,
	radius: number
) {
	const next = [...partMap];

	for (let index = 0; index < partMap.length; index++) {
		if (partMap[index] !== part) continue;

		const centerRow = Math.floor(index / DEFAULT_GRID_SIZE);
		const centerCol = index % DEFAULT_GRID_SIZE;

		for (let row = centerRow - radius; row <= centerRow + radius; row++) {
			for (
				let col = centerCol - radius;
				col <= centerCol + radius;
				col++
			) {
				setPartAt(next, row, col, part);
			}
		}
	}

	return next;
}

function addSyntheticHorn(partMap: (PartName | null)[]) {
	const bounds = getPartBounds(partMap, ["body", "hair", "eyes"]);
	if (!bounds) return partMap;

	const next = [...partMap];
	const centerCol = Math.round((bounds.minCol + bounds.maxCol) / 2);
	const top = Math.max(1, bounds.minRow - 5);

	setPartAt(next, top, centerCol, "horn");
	setPartAt(next, top + 1, centerCol - 1, "horn");
	setPartAt(next, top + 1, centerCol, "horn");
	setPartAt(next, top + 1, centerCol + 1, "horn");
	setPartAt(next, top + 2, centerCol, "horn");

	return next;
}

function addSyntheticTail(partMap: (PartName | null)[], direction: -1 | 1) {
	const bounds = getPartBounds(partMap, ["body", "legs"]);
	if (!bounds) return partMap;

	const next = [...partMap];
	const startRow = Math.round((bounds.minRow + bounds.maxRow) / 2);
	const startCol = direction < 0 ? bounds.minCol - 1 : bounds.maxCol + 1;

	for (let offset = 0; offset < 6; offset++) {
		setPartAt(
			next,
			startRow + Math.floor(offset / 2),
			startCol + offset * direction,
			"tail"
		);
		setPartAt(
			next,
			startRow + Math.floor(offset / 2) + 1,
			startCol + offset * direction,
			"tail"
		);
	}

	return next;
}

function addSyntheticWing(partMap: (PartName | null)[], direction: -1 | 1) {
	const bounds = getPartBounds(partMap, ["body"]);
	if (!bounds) return partMap;

	const next = [...partMap];
	const startRow = Math.max(0, bounds.minRow - 2);
	const startCol = direction < 0 ? bounds.minCol - 1 : bounds.maxCol + 1;

	for (let rowOffset = 0; rowOffset < 8; rowOffset++) {
		const width = Math.max(1, 7 - rowOffset);
		for (let colOffset = 0; colOffset < width; colOffset++) {
			setPartAt(
				next,
				startRow + rowOffset,
				startCol + colOffset * direction,
				"wings"
			);
		}
	}

	return next;
}

function transformPartMapForVariant(
	partMap: (PartName | null)[],
	variantId: string
) {
	let next = [...partMap];

	switch (variantId) {
		case "bold":
			next = expandPart(next, "body", 1);
			next = shiftParts(next, ["legs"], 1, 0);
			break;
		case "soft":
			next = shiftParts(next, ["eyes", "hair", "horn"], -1, 1);
			next = addSyntheticTail(next, -1);
			break;
		case "poster":
			next = expandPart(next, "legs", 1);
			next = addSyntheticHorn(next);
			break;
		case "mono":
			next = shiftParts(next, ["body", "hair", "eyes", "horn"], -2, 0);
			next = shiftParts(next, ["legs"], 2, 0);
			break;
		case "warm":
			next = addSyntheticWing(next, -1);
			next = addSyntheticTail(next, 1);
			break;
		case "cool":
			next = shiftParts(next, ["legs"], 0, -2);
			next = addSyntheticWing(next, 1);
			break;
		case "candy":
			next = expandPart(next, "hair", 1);
			next = addSyntheticHorn(next);
			next = addSyntheticTail(next, -1);
			break;
		case "neon":
			next = shiftParts(next, ["tail"], -1, 2);
			next = shiftParts(next, ["horn"], -2, 0);
			next = addSyntheticWing(next, -1);
			break;
		case "invert":
			next = shiftParts(next, ["eyes"], 1, -1);
			next = expandPart(next, "accessory", 1);
			next = addSyntheticTail(next, 1);
			break;
		default:
			break;
	}

	return next;
}

function rectsForPart(
	partMap: (PartName | null)[],
	part: PartName
): UpegRect[] {
	const grid = Array.from({ length: DEFAULT_GRID_SIZE }, (_, row) =>
		Array.from({ length: DEFAULT_GRID_SIZE }, (_, col) =>
			partMap[row * DEFAULT_GRID_SIZE + col] === part ? "#000000" : null
		)
	);

	return mergeHorizontalRects(grid).map(({ x, y, width, height }) => ({
		x,
		y,
		width,
		height,
	}));
}

function upegRectsToSvg(rects: UpegRect[], color: string) {
	return rectsToSvg(
		rects.map((rect) => ({ ...rect, fill: color })),
		DEFAULT_GRID_SIZE
	);
}

function composePartsPreviewSvg(partMap: (PartName | null)[]) {
	const rects = PART_DEFINITIONS.filter(
		(part) => part.name !== "background"
	).flatMap((part) =>
		rectsForPart(partMap, part.name).map((rect) => ({
			...rect,
			fill: part.defaultColor,
		}))
	);

	return rectsToSvg(rects, DEFAULT_GRID_SIZE);
}

function buildTemplatesFromPartMap(
	partMap: (PartName | null)[]
): UpegLayerTemplates {
	const empty: UpegRect[] = [];

	return {
		colors: NFT_COLOR_PALETTE,
		backgroundColors: NFT_COLOR_PALETTE,
		accessories: [empty, rectsForPart(partMap, "accessory")],
		body: [empty, rectsForPart(partMap, "body")],
		eyes: [empty, rectsForPart(partMap, "eyes")],
		hair: [empty, rectsForPart(partMap, "hair")],
		horn: [empty, rectsForPart(partMap, "horn")],
		legsFront: [empty, rectsForPart(partMap, "legs")],
		legsBack: [empty, rectsForPart(partMap, "legs")],
		tail: [empty, rectsForPart(partMap, "tail")],
		ground: [empty],
		wings: [empty, rectsForPart(partMap, "wings")],
	};
}

function mergeHorizontalRects(grid: (string | null)[][]) {
	const rects: Rect[] = [];

	for (let y = 0; y < grid.length; y++) {
		let x = 0;

		while (x < grid[y].length) {
			const fill = grid[y][x];

			if (!fill) {
				x++;
				continue;
			}

			let width = 1;
			while (x + width < grid[y].length && grid[y][x + width] === fill) {
				width++;
			}

			rects.push({ x, y, width, height: 1, fill });
			x += width;
		}
	}

	return rects;
}

function rectsToSvg(rects: Rect[], gridSize: number) {
	const body = rects
		.map(
			(rect) =>
				`<rect x='${rect.x}' y='${rect.y}' width='${rect.width}' height='${rect.height}' fill='${rect.fill}'/>`
		)
		.join("");

	return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${gridSize} ${gridSize}' shape-rendering='crispEdges'>${body}</svg>`;
}

function adjust(
	pixel: Pixel,
	options: { brightness?: number; contrast?: number }
) {
	const brightness = options.brightness ?? 0;
	const contrast = options.contrast ?? 1;

	return {
		...pixel,
		r: clamp((pixel.r - 128) * contrast + 128 + brightness),
		g: clamp((pixel.g - 128) * contrast + 128 + brightness),
		b: clamp((pixel.b - 128) * contrast + 128 + brightness),
	};
}

function grayscale(pixel: Pixel) {
	const value = clamp(pixel.r * 0.299 + pixel.g * 0.587 + pixel.b * 0.114);
	return { ...pixel, r: value, g: value, b: value };
}

function tint(
	pixel: Pixel,
	color: Pick<Pixel, "r" | "g" | "b">,
	strength: number
) {
	return {
		...pixel,
		r: clamp(pixel.r * (1 - strength) + color.r * strength),
		g: clamp(pixel.g * (1 - strength) + color.g * strength),
		b: clamp(pixel.b * (1 - strength) + color.b * strength),
	};
}

const STYLE_VARIANTS: PixelArtStyle[] = [
	{
		id: "classic",
		name: "Classic",
		description: "Balanced pixel avatar",
		transform: (pixel) => adjust(pixel, { contrast: 1.08 }),
	},
	{
		id: "bold",
		name: "Bold",
		description: "Higher contrast color",
		transform: (pixel) => adjust(pixel, { contrast: 1.25 }),
	},
	{
		id: "soft",
		name: "Soft",
		description: "Gentler light balance",
		transform: (pixel) => adjust(pixel, { brightness: 12, contrast: 0.92 }),
	},
	{
		id: "poster",
		name: "Poster",
		description: "Flat posterized color",
		transform: (pixel) => adjust(pixel, { contrast: 1.35 }),
	},
	{
		id: "mono",
		name: "Mono Ink",
		description: "Black and white stamp",
		transform: (pixel) => adjust(grayscale(pixel), { contrast: 1.6 }),
	},
	{
		id: "warm",
		name: "Warm Pop",
		description: "Orange and rose cast",
		transform: (pixel) =>
			adjust(tint(pixel, { r: 255, g: 148, b: 73 }, 0.2), {
				contrast: 1.18,
			}),
	},
	{
		id: "cool",
		name: "Cool Mint",
		description: "Aqua blue cast",
		transform: (pixel) =>
			adjust(tint(pixel, { r: 75, g: 211, b: 194 }, 0.22), {
				contrast: 1.12,
			}),
	},
	{
		id: "candy",
		name: "Candy",
		description: "Bright pastel version",
		transform: (pixel) =>
			adjust(tint(pixel, { r: 255, g: 126, b: 188 }, 0.18), {
				brightness: 20,
				contrast: 1.12,
			}),
	},
	{
		id: "neon",
		name: "Neon Night",
		description: "Dark base, glowing colors",
		transform: (pixel) =>
			adjust(
				{
					...pixel,
					r: clamp(pixel.r * 0.85 + pixel.b * 0.25),
					g: clamp(pixel.g * 1.15),
					b: clamp(pixel.b * 1.35 + 20),
				},
				{ contrast: 1.4, brightness: -18 }
			),
	},
	{
		id: "invert",
		name: "Invert",
		description: "Negative color variant",
		transform: (pixel) =>
			adjust(
				{
					...pixel,
					r: 255 - pixel.r,
					g: 255 - pixel.g,
					b: 255 - pixel.b,
				},
				{ contrast: 1.1 }
			),
	},
];

async function fileToImageBitmap(file: File) {
	return createImageBitmap(file);
}

function getPixelsFromBitmap(bitmap: ImageBitmap, gridSize: number) {
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d", { willReadFrequently: true });

	if (!context) {
		throw new Error("Canvas is not available in this browser.");
	}

	canvas.width = gridSize;
	canvas.height = gridSize;
	context.clearRect(0, 0, gridSize, gridSize);
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = "high";

	const scale = Math.max(gridSize / bitmap.width, gridSize / bitmap.height);
	const width = bitmap.width * scale;
	const height = bitmap.height * scale;
	const x = (gridSize - width) / 2;
	const y = (gridSize - height) / 2;

	context.drawImage(bitmap, x, y, width, height);

	const imageData = context.getImageData(0, 0, gridSize, gridSize);
	const pixels: Pixel[] = [];

	for (let index = 0; index < imageData.data.length; index += 4) {
		pixels.push({
			r: imageData.data[index],
			g: imageData.data[index + 1],
			b: imageData.data[index + 2],
			a: imageData.data[index + 3],
		});
	}

	return pixels;
}

function generatePixelArtFromPixels(
	pixels: Pixel[],
	sourceName: string,
	style: PixelArtStyle
): PixelArtResult {
	const transformedPixels = pixels.map(style.transform);
	const palette = buildPalette(transformedPixels, DEFAULT_COLOR_COUNT);
	const grid: (string | null)[][] = [];

	for (let row = 0; row < DEFAULT_GRID_SIZE; row++) {
		const colors: (string | null)[] = [];

		for (let col = 0; col < DEFAULT_GRID_SIZE; col++) {
			const pixel = transformedPixels[row * DEFAULT_GRID_SIZE + col];
			colors.push(
				pixel.a < 16
					? TRANSPARENT_BACKGROUND_COLOR
					: nearestPaletteColor(pixel, palette)
			);
		}

		grid.push(colors);
	}

	const rects = mergeHorizontalRects(grid);
	const svg = rectsToSvg(rects, DEFAULT_GRID_SIZE);

	return {
		id: style.id,
		styleName: style.name,
		svg,
		grid,
		rects,
		palette,
		gridSize: DEFAULT_GRID_SIZE,
		sourceName,
	};
}

async function generatePixelArtVariants(file: File) {
	const bitmap = await fileToImageBitmap(file);
	const pixels = getPixelsFromBitmap(bitmap, DEFAULT_GRID_SIZE);

	return STYLE_VARIANTS.map((style) =>
		generatePixelArtFromPixels(pixels, file.name, style)
	);
}

export function PixelArtUploader() {
	const [file, setFile] = useState<File | null>(null);
	const [result, setResult] = useState<PixelArtResult | null>(null);
	const [sourceVariants, setSourceVariants] = useState<PixelArtResult[]>([]);
	const [generatedVariants, setGeneratedVariants] = useState<
		GeneratedArtwork[]
	>([]);
	const [elementsConfirmed, setElementsConfirmed] = useState(false);
	const [activePart, setActivePart] = useState<PartName | "erase">("body");
	const [maskTool, setMaskTool] = useState<MaskTool>("fill");
	const [brushSize, setBrushSize] = useState(3);
	const [fillTolerance, setFillTolerance] = useState(DEFAULT_FILL_TOLERANCE);
	const [partMap, setPartMap] = useState<(PartName | null)[]>(
		Array(DEFAULT_GRID_SIZE * DEFAULT_GRID_SIZE).fill(null)
	);
	const [isPainting, setIsPainting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isProcessing, setIsProcessing] = useState(false);

	const renderedResult = useMemo(() => {
		if (!result) return null;

		return renderMaskedSvg(result, partMap);
	}, [partMap, result]);

	const upegMetadataJson = useMemo(() => {
		if (!result || !renderedResult) return "";

		return JSON.stringify(
			{
				metadata: renderedResult.metadata,
				palette: NFT_COLOR_PALETTE,
				note: "Mask colors only identify parts in the editor. NFT colors are generated into metadata color indexes; bodyColor is also used for legs and wings.",
			},
			null,
			2
		);
	}, [renderedResult, result]);

	const partSvgAssets = useMemo(() => {
		return PART_DEFINITIONS.map((part) => {
			const rects =
				part.name === "background"
					? [
							{
								x: 0,
								y: 0,
								width: DEFAULT_GRID_SIZE,
								height: DEFAULT_GRID_SIZE,
							},
						]
					: rectsForPart(partMap, part.name);

			return {
				...part,
				rects,
				svg: upegRectsToSvg(rects, part.defaultColor),
			};
		});
	}, [partMap]);

	const composedPartsPreviewSvg = useMemo(() => {
		return composePartsPreviewSvg(partMap);
	}, [partMap]);

	const totalMetadataJson = useMemo(() => {
		if (!result || !renderedResult) return "";

		const templates = buildTemplatesFromPartMap(partMap);
		const parts = partSvgAssets.reduce(
			(assets, part) => ({
				...assets,
				[part.name]: {
					label: part.label,
					rects: part.rects,
					rectsCount: part.rects.length,
				},
			}),
			{} as Record<
				PartName,
				{
					label: string;
					rects: UpegRect[];
					rectsCount: number;
				}
			>
		);

		return JSON.stringify(
			{
				gridSize: DEFAULT_GRID_SIZE,
				metadata: renderedResult.metadata,
				imageParams: getImageParams(templates),
				palette: NFT_COLOR_PALETTE,
				parts,
				layers: [
					"background",
					"body",
					"horn",
					"accessory",
					"wings",
					"hair",
					"tail",
					"legs",
					"ground",
					"eyes",
				],
			},
			null,
			2
		);
	}, [partMap, partSvgAssets, renderedResult, result]);

	const partCounts = useMemo(() => {
		return partMap.reduce(
			(counts, part) => {
				if (part) counts[part] += 1;
				return counts;
			},
			PART_DEFINITIONS.reduce(
				(counts, part) => ({ ...counts, [part.name]: 0 }),
				{} as Record<PartName, number>
			)
		);
	}, [partMap]);

	const metadata = useMemo(() => {
		if (!result) return null;

		return {
			source: result.sourceName,
			style: result.styleName,
			grid: result.gridSize,
			rectCount: renderedResult?.rects.length ?? 0,
			colorCount: DEFAULT_COLOR_COUNT,
		};
	}, [renderedResult?.rects.length, result]);

	const processFile = useCallback(async (nextFile: File) => {
		setIsProcessing(true);
		setError(null);

		try {
			const nextVariants = await generatePixelArtVariants(nextFile);
			setSourceVariants(nextVariants);
			setGeneratedVariants([]);
			setElementsConfirmed(false);
			setResult(nextVariants[0] ?? null);
			setPartMap(Array(DEFAULT_GRID_SIZE * DEFAULT_GRID_SIZE).fill(null));
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Failed to pixelate image."
			);
		} finally {
			setIsProcessing(false);
		}
	}, []);

	const handleFileChange = async (
		event: React.ChangeEvent<HTMLInputElement>
	) => {
		const nextFile = event.target.files?.[0];
		if (!nextFile) return;

		setFile(nextFile);
		await processFile(nextFile);
	};

	const reset = () => {
		setFile(null);
		setResult(null);
		setSourceVariants([]);
		setGeneratedVariants([]);
		setElementsConfirmed(false);
		setPartMap(Array(DEFAULT_GRID_SIZE * DEFAULT_GRID_SIZE).fill(null));
		setActivePart("body");
		setMaskTool("fill");
		setBrushSize(3);
		setFillTolerance(DEFAULT_FILL_TOLERANCE);
		setError(null);
	};

	const getBrushIndices = (index: number) => {
		if (!result) return;

		const centerRow = Math.floor(index / DEFAULT_GRID_SIZE);
		const centerCol = index % DEFAULT_GRID_SIZE;
		const radius = Math.floor(brushSize / 2);
		const indices: number[] = [];

		for (let row = centerRow - radius; row <= centerRow + radius; row++) {
			for (
				let col = centerCol - radius;
				col <= centerCol + radius;
				col++
			) {
				if (
					row < 0 ||
					col < 0 ||
					row >= DEFAULT_GRID_SIZE ||
					col >= DEFAULT_GRID_SIZE ||
					!result.grid[row][col]
				) {
					continue;
				}

				indices.push(row * DEFAULT_GRID_SIZE + col);
			}
		}

		return indices;
	};

	const getFillIndices = (index: number) => {
		if (!result) return;

		const startRow = Math.floor(index / DEFAULT_GRID_SIZE);
		const startCol = index % DEFAULT_GRID_SIZE;
		const targetColor = result.grid[startRow][startCol];
		if (!targetColor) return;

		const targetPixel = hexToPixel(targetColor);
		const tolerance = fillTolerance ** 2;
		const visited = new Set<number>();
		const queue = [index];
		const indices: number[] = [];

		while (queue.length > 0) {
			const current = queue.shift();
			if (current === undefined || visited.has(current)) continue;

			visited.add(current);

			const row = Math.floor(current / DEFAULT_GRID_SIZE);
			const col = current % DEFAULT_GRID_SIZE;
			const color = result.grid[row][col];
			if (!color || colorDistance(targetPixel, color) > tolerance)
				continue;

			indices.push(current);

			if (row > 0) queue.push((row - 1) * DEFAULT_GRID_SIZE + col);
			if (row < DEFAULT_GRID_SIZE - 1)
				queue.push((row + 1) * DEFAULT_GRID_SIZE + col);
			if (col > 0) queue.push(row * DEFAULT_GRID_SIZE + col - 1);
			if (col < DEFAULT_GRID_SIZE - 1)
				queue.push(row * DEFAULT_GRID_SIZE + col + 1);
		}

		return indices;
	};

	const applyMaskToIndices = (indices: number[] | undefined) => {
		if (!indices || indices.length === 0) return;

		setPartMap((current) => {
			const next = [...current];
			const nextValue = activePart === "erase" ? null : activePart;
			let changed = false;

			for (const index of indices) {
				if (next[index] === nextValue) continue;
				next[index] = nextValue;
				changed = true;
			}

			return changed ? next : current;
		});
		setGeneratedVariants([]);
		setElementsConfirmed(false);
	};

	const paintCell = (index: number) => {
		if (!result) return;

		applyMaskToIndices(
			maskTool === "fill"
				? getFillIndices(index)
				: maskTool === "pixel"
					? [index]
					: getBrushIndices(index)
		);
	};

	const clearCell = (index: number) => {
		setPartMap((current) => {
			if (!current[index]) return current;

			const next = [...current];
			next[index] = null;
			return next;
		});
		setGeneratedVariants([]);
		setElementsConfirmed(false);
	};

	const clearParts = () => {
		setPartMap(Array(DEFAULT_GRID_SIZE * DEFAULT_GRID_SIZE).fill(null));
		setGeneratedVariants([]);
		setElementsConfirmed(false);
	};

	const confirmElements = () => {
		if (sourceVariants.length === 0) return;

		const nextGeneratedVariants = sourceVariants.map((variant) => ({
			result: variant,
			partMap: transformPartMapForVariant(partMap, variant.id),
		}));

		setGeneratedVariants(nextGeneratedVariants);
		setElementsConfirmed(true);
		setResult(nextGeneratedVariants[0]?.result ?? null);
	};

	return (
		<section className="bg-muted/30 w-full px-4 py-12">
			<div className="mx-auto grid max-w-6xl gap-8">
				<div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
					<div className="bg-card text-card-foreground flex flex-col gap-5 rounded-lg border p-5 shadow-sm">
						<div>
							<p className="text-muted-foreground text-sm font-medium">
								UPEG style generator
							</p>
							<h2 className="mt-2 text-2xl font-semibold tracking-tight">
								Image to 10 pixel SVG previews
							</h2>
						</div>

						<label className="border-border bg-background hover:bg-accent flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-md border border-dashed px-4 text-center transition-colors">
							<ImageUp
								className="text-muted-foreground size-8"
								aria-hidden="true"
							/>
							<span className="text-sm font-medium">
								{file ? file.name : "Upload an image"}
							</span>
							<span className="text-muted-foreground text-xs">
								PNG, JPG, WebP, or GIF
							</span>
							<input
								type="file"
								accept="image/*"
								className="sr-only"
								onChange={handleFileChange}
							/>
						</label>

						<div className="grid gap-4 sm:grid-cols-2">
							<div className="bg-background rounded-md border px-3 py-2">
								<p className="text-muted-foreground text-xs">
									Grid
								</p>
								<p className="text-sm font-medium">
									{DEFAULT_GRID_SIZE} x {DEFAULT_GRID_SIZE}
								</p>
							</div>
							<div className="bg-background rounded-md border px-3 py-2">
								<p className="text-muted-foreground text-xs">
									Palette
								</p>
								<p className="text-sm font-medium">
									{DEFAULT_COLOR_COUNT} colors
								</p>
							</div>
						</div>

						<div className="flex flex-wrap gap-3">
							<Button
								type="button"
								variant="outline"
								onClick={reset}
								disabled={isProcessing && !result}
							>
								<RotateCcw
									className="size-4"
									aria-hidden="true"
								/>
								Reset
							</Button>
						</div>

						{error ? (
							<p className="border-destructive/30 bg-destructive/10 text-destructive rounded-md border px-3 py-2 text-sm">
								{error}
							</p>
						) : null}
					</div>

					<div className="grid gap-6 lg:grid-cols-[320px_1fr]">
						<div className="bg-card flex min-h-80 items-center justify-center rounded-lg border p-5 shadow-sm">
							{result ? (
								<div
									role="img"
									aria-label="Generated pixel SVG preview"
									className="bg-background aspect-square w-full max-w-64 rounded-md border [&>svg]:h-full [&>svg]:w-full [&>svg]:[image-rendering:pixelated]"
									dangerouslySetInnerHTML={{
										__html: renderedResult?.svg ?? "",
									}}
								/>
							) : (
								<div className="bg-background text-muted-foreground grid aspect-square w-full max-w-64 place-items-center rounded-md border text-sm">
									{isProcessing ? "Processing..." : "Preview"}
								</div>
							)}
						</div>

						<div className="bg-card flex min-h-80 flex-col gap-4 rounded-lg border p-5 shadow-sm">
							<div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
								<div>
									<p className="text-muted-foreground">
										Style
									</p>
									<p className="truncate font-medium">
										{metadata?.style ?? "-"}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">
										Grid
									</p>
									<p className="font-medium">
										{metadata?.grid ?? "-"}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">
										Rects
									</p>
									<p className="font-medium">
										{metadata?.rectCount ?? "-"}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">
										Colors
									</p>
									<p className="font-medium">
										{metadata?.colorCount ?? "-"}
									</p>
								</div>
								<div>
									<p className="text-muted-foreground">
										Source
									</p>
									<p className="truncate font-medium">
										{metadata?.source ?? "-"}
									</p>
								</div>
							</div>

							<textarea
								readOnly
								value={renderedResult?.svg ?? ""}
								placeholder="<svg />"
								className="bg-background text-muted-foreground min-h-52 flex-1 resize-none rounded-md border p-3 font-mono text-xs leading-relaxed"
							/>
						</div>
					</div>
				</div>

				<div className="grid gap-4">
					<div>
						<p className="text-muted-foreground text-sm font-medium">
							Manual part mask
						</p>
						<h2 className="mt-2 text-2xl font-semibold tracking-tight">
							Recolor body, eyes, legs, and other parts
						</h2>
					</div>

					<div className="grid gap-6 lg:grid-cols-[360px_1fr]">
						<div className="bg-card grid gap-4 rounded-lg border p-4 shadow-sm">
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
								{PART_DEFINITIONS.map((part) => (
									<div
										key={part.name}
										className="bg-background grid gap-2 rounded-md border p-2"
									>
										<button
											type="button"
											onClick={() =>
												setActivePart(part.name)
											}
											className={[
												"flex h-9 items-center justify-between rounded-md px-2 text-left text-sm font-medium",
												activePart === part.name
													? "bg-primary text-primary-foreground"
													: "bg-muted text-foreground",
											].join(" ")}
										>
											<span>{part.label}</span>
											<span>{partCounts[part.name]}</span>
										</button>
										<div className="text-muted-foreground flex items-center gap-2 text-xs">
											<span
												className={[
													"size-4 rounded-sm border",
													PART_MARKER_CLASS_NAMES[
														part.name
													],
												].join(" ")}
												aria-hidden="true"
											/>
											<span>Mask only</span>
										</div>
									</div>
								))}
							</div>
							<div className="flex flex-wrap gap-2">
								<Button
									type="button"
									variant={
										maskTool === "fill"
											? "default"
											: "outline"
									}
									onClick={() => setMaskTool("fill")}
								>
									Fill
								</Button>
								<Button
									type="button"
									variant={
										maskTool === "pixel"
											? "default"
											: "outline"
									}
									onClick={() => setMaskTool("pixel")}
								>
									Pixel
								</Button>
								<Button
									type="button"
									variant={
										maskTool === "brush"
											? "default"
											: "outline"
									}
									onClick={() => setMaskTool("brush")}
								>
									Brush
								</Button>
								<Button
									type="button"
									variant={
										activePart === "erase"
											? "default"
											: "outline"
									}
									onClick={() => setActivePart("erase")}
								>
									Erase
								</Button>
								<Button
									type="button"
									variant="outline"
									onClick={clearParts}
								>
									Clear masks
								</Button>
								<Button
									type="button"
									variant="default"
									onClick={confirmElements}
									disabled={
										!result || sourceVariants.length === 0
									}
								>
									Confirm elements
								</Button>
							</div>
							<p className="text-muted-foreground text-sm">
								{elementsConfirmed
									? "Elements confirmed. The 10 generated images below use this part map."
									: "Mark the parts first, then confirm elements to generate the final previews."}
							</p>
							<div className="bg-background grid gap-3 rounded-md border p-3">
								<label className="grid gap-2 text-sm font-medium">
									Fill tolerance
									<select
										value={fillTolerance}
										onChange={(event) =>
											setFillTolerance(
												Number(event.target.value)
											)
										}
										className="bg-background h-10 rounded-md border px-3 text-sm"
									>
										<option value={0}>Exact color</option>
										<option value={32}>Low</option>
										<option value={48}>Medium</option>
										<option value={72}>High</option>
									</select>
								</label>
								<label className="grid gap-2 text-sm font-medium">
									Brush size
									<select
										value={brushSize}
										onChange={(event) =>
											setBrushSize(
												Number(event.target.value)
											)
										}
										className="bg-background h-10 rounded-md border px-3 text-sm"
									>
										<option value={1}>1 pixel</option>
										<option value={3}>3 x 3</option>
										<option value={5}>5 x 5</option>
										<option value={7}>7 x 7</option>
									</select>
								</label>
							</div>
						</div>

						<div className="bg-card grid gap-3 rounded-lg border p-4 shadow-sm">
							<div className="bg-background mx-auto grid w-full max-w-[720px] gap-0.5 rounded-md border p-2">
								<div
									className="bg-background relative aspect-square touch-none overflow-hidden rounded-sm border"
									onPointerLeave={() => setIsPainting(false)}
									onPointerUp={() => setIsPainting(false)}
								>
									{result ? (
										<div
											aria-hidden="true"
											className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full [&>svg]:[image-rendering:pixelated]"
											dangerouslySetInnerHTML={{
												__html: result.svg,
											}}
										/>
									) : null}
									<div className="absolute inset-0 grid grid-cols-[repeat(24,minmax(0,1fr))]">
										{Array.from({
											length:
												DEFAULT_GRID_SIZE *
												DEFAULT_GRID_SIZE,
										}).map((_, index) => {
											const part = partMap[index];

											return (
												<button
													key={index}
													type="button"
													disabled={!result}
													onPointerDown={(event) => {
														event.preventDefault();
														setIsPainting(
															maskTool === "brush"
														);
														paintCell(index);
													}}
													onPointerEnter={() => {
														if (
															isPainting &&
															maskTool === "brush"
														)
															paintCell(index);
													}}
													onDoubleClick={() =>
														clearCell(index)
													}
													className={[
														"aspect-square border border-white/10",
														part
															? PART_MARKER_CLASS_NAMES[
																	part
																]
															: "bg-transparent",
														result
															? "cursor-crosshair"
															: "cursor-not-allowed",
													].join(" ")}
													aria-label={`Pixel ${index}`}
												/>
											);
										})}
									</div>
								</div>
							</div>
							<div className="grid gap-2">
								<p className="text-sm font-medium">
									UpegMetadata
								</p>
								<textarea
									readOnly
									value={upegMetadataJson}
									placeholder="{ }"
									className="bg-background text-muted-foreground min-h-56 resize-none rounded-md border p-3 font-mono text-xs leading-relaxed"
								/>
							</div>
							<div className="grid gap-3">
								<p className="text-sm font-medium">
									Composed part preview
								</p>
								<div
									role="img"
									aria-label="Composed part preview"
									className="bg-background aspect-square w-full max-w-80 rounded-md border [&>svg]:h-full [&>svg]:w-full [&>svg]:[image-rendering:pixelated]"
									dangerouslySetInnerHTML={{
										__html: composedPartsPreviewSvg,
									}}
								/>
							</div>
						</div>
					</div>
				</div>

				<div className="grid gap-4">
					<div>
						<p className="text-muted-foreground text-sm font-medium">
							IPFS part SVG assets
						</p>
						<h2 className="mt-2 text-2xl font-semibold tracking-tight">
							Separate SVG code for each marked part
						</h2>
					</div>

					<div className="grid gap-3 lg:grid-cols-2">
						{partSvgAssets.map((part) => (
							<div
								key={part.name}
								className="bg-card grid gap-3 rounded-lg border p-4 shadow-sm"
							>
								<div className="flex items-center justify-between gap-3">
									<div className="flex items-center gap-2">
										<span
											className={[
												"size-4 rounded-sm border",
												PART_MARKER_CLASS_NAMES[
													part.name
												],
											].join(" ")}
											aria-hidden="true"
										/>
										<p className="text-sm font-medium">
											{part.label}
										</p>
									</div>
									<p className="text-muted-foreground text-xs">
										{part.rects.length} rects
									</p>
								</div>
								<div className="grid gap-3 sm:grid-cols-[120px_1fr]">
									<div
										role="img"
										aria-label={`${part.label} SVG preview`}
										className="bg-background aspect-square rounded-md border [&>svg]:h-full [&>svg]:w-full [&>svg]:[image-rendering:pixelated]"
										dangerouslySetInnerHTML={{
											__html: part.svg,
										}}
									/>
									<textarea
										readOnly
										value={part.svg}
										placeholder="<svg />"
										className="bg-background text-muted-foreground min-h-28 resize-none rounded-md border p-3 font-mono text-xs leading-relaxed"
									/>
								</div>
							</div>
						))}
					</div>
				</div>

				<div className="grid gap-4">
					<div>
						<p className="text-muted-foreground text-sm font-medium">
							Total IPFS metadata
						</p>
						<h2 className="mt-2 text-2xl font-semibold tracking-tight">
							Combined metadata with every part asset
						</h2>
					</div>
					<textarea
						readOnly
						value={totalMetadataJson}
						placeholder="{ }"
						className="bg-card text-muted-foreground min-h-96 resize-y rounded-lg border p-4 font-mono text-xs leading-relaxed shadow-sm"
					/>
				</div>

				<div className="grid gap-4">
					<div>
						<p className="text-muted-foreground text-sm font-medium">
							Generated after element confirmation
						</p>
						<h2 className="mt-2 text-2xl font-semibold tracking-tight">
							10 images from the confirmed part map
						</h2>
					</div>

					{generatedVariants.length > 0 ? (
						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
							{generatedVariants.map((variant) => {
								const renderedVariant = renderMaskedSvg(
									variant.result,
									variant.partMap,
									true
								);

								return (
									<button
										key={variant.result.id}
										type="button"
										onClick={() => {
											setResult(variant.result);
											setPartMap(variant.partMap);
										}}
										className={[
											"group bg-card hover:bg-accent grid gap-3 rounded-lg border p-3 text-left shadow-sm transition-colors",
											result?.id === variant.result.id
												? "border-primary"
												: "",
										].join(" ")}
									>
										<div
											role="img"
											aria-label={`${variant.result.styleName} preview`}
											className="bg-background aspect-square rounded-md border [&>svg]:h-full [&>svg]:w-full [&>svg]:[image-rendering:pixelated]"
											dangerouslySetInnerHTML={{
												__html: renderedVariant.svg,
											}}
										/>
										<div className="grid gap-1">
											<p className="truncate text-sm font-medium">
												{variant.result.styleName}
											</p>
										</div>
									</button>
								);
							})}
						</div>
					) : (
						<div className="bg-card text-muted-foreground rounded-lg border border-dashed px-4 py-8 text-center text-sm">
							Upload an image, mark the body parts, then confirm
							elements to generate 10 images.
						</div>
					)}
				</div>
			</div>
		</section>
	);
}
