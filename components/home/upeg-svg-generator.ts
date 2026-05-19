export type UpegRect = {
	x: number;
	y: number;
	width: number;
	height: number;
};

export type UpegMetadata = {
	backGroundColor: number;
	body: number;
	eyes: number;
	hair: number;
	horn: number;
	legsBack: number;
	legsFront: number;
	wings: number;
	tail: number;
	accessories: number;
	ground: number;
	bodyColor: number;
	eyesColor: number;
	hairColor: number;
	hornColor: number;
	groundColor: number;
	accessoriesColor: number;
	tailColor: number;
};

export type UpegLayerTemplates = {
	colors: string[];
	backgroundColors: string[];
	accessories: UpegRect[][];
	body: UpegRect[][];
	eyes: UpegRect[][];
	hair: UpegRect[][];
	horn: UpegRect[][];
	legsFront: UpegRect[][];
	legsBack: UpegRect[][];
	tail: UpegRect[][];
	ground: UpegRect[][];
	wings: UpegRect[][];
};

export type ImageParams = {
	colorsCount: number;
	backgroundColorsCount: number;
	accessoriesCount: number;
	bodyCount: number;
	eyesCount: number;
	hairCount: number;
	hornCount: number;
	legsFrontCount: number;
	legsBackCount: number;
	tailCount: number;
	groundCount: number;
	wingsCount: number;
};

function indexByModulo<T>(items: T[], index: number) {
	return items[index % items.length];
}

function layerToSvg(rects: UpegRect[] | undefined, color: string) {
	if (!rects || rects.length === 0) return "";

	return rects
		.map(
			(rect) =>
				`<rect x='${rect.x}' y='${rect.y}' width='${rect.width}' height='${rect.height}' fill='${color}'/>`
		)
		.join("");
}

export function generateSvg(
	seedData: UpegMetadata,
	templates: UpegLayerTemplates,
	svgSize: number
) {
	let svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${svgSize} ${svgSize}' shape-rendering='crispEdges'>`;

	svg += layerToSvg(
		[{ x: 0, y: 0, width: svgSize, height: svgSize }],
		indexByModulo(templates.backgroundColors, seedData.backGroundColor)
	);

	if (seedData.body > 0) {
		svg += layerToSvg(
			templates.body[seedData.body],
			indexByModulo(templates.colors, seedData.bodyColor)
		);
	}
	if (seedData.horn > 0) {
		svg += layerToSvg(
			templates.horn[seedData.horn],
			indexByModulo(templates.colors, seedData.hornColor)
		);
	}
	if (seedData.accessories > 0) {
		svg += layerToSvg(
			templates.accessories[seedData.accessories],
			indexByModulo(templates.colors, seedData.accessoriesColor)
		);
	}
	if (seedData.wings > 0) {
		svg += layerToSvg(
			templates.wings[seedData.wings],
			indexByModulo(templates.colors, seedData.bodyColor)
		);
	}
	if (seedData.hair > 0) {
		svg += layerToSvg(
			templates.hair[seedData.hair],
			indexByModulo(templates.colors, seedData.hairColor)
		);
	}
	if (seedData.tail > 0) {
		svg += layerToSvg(
			templates.tail[seedData.tail],
			indexByModulo(templates.colors, seedData.tailColor)
		);
	}
	if (seedData.legsFront > 0) {
		svg += layerToSvg(
			templates.legsFront[seedData.legsFront],
			indexByModulo(templates.colors, seedData.bodyColor)
		);
	}
	if (seedData.legsBack > 0) {
		svg += layerToSvg(
			templates.legsBack[seedData.legsBack],
			indexByModulo(templates.colors, seedData.bodyColor)
		);
	}
	if (seedData.ground > 0) {
		svg += layerToSvg(
			templates.ground[seedData.ground],
			indexByModulo(templates.colors, seedData.groundColor)
		);
	}
	if (seedData.eyes > 0) {
		svg += layerToSvg(
			templates.eyes[seedData.eyes],
			indexByModulo(templates.colors, seedData.eyesColor)
		);
	}

	return `${svg}</svg>`;
}

export function getImageParams(templates: UpegLayerTemplates): ImageParams {
	return {
		colorsCount: templates.colors.length,
		backgroundColorsCount: templates.backgroundColors.length,
		accessoriesCount: templates.accessories.length,
		bodyCount: templates.body.length,
		eyesCount: templates.eyes.length,
		hairCount: templates.hair.length,
		hornCount: templates.horn.length,
		legsFrontCount: templates.legsFront.length,
		legsBackCount: templates.legsBack.length,
		tailCount: templates.tail.length,
		groundCount: templates.ground.length,
		wingsCount: templates.wings.length,
	};
}
