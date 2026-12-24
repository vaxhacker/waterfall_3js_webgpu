/**
 * How every part of a Christmas tree is drawn: its shader and its passes.
 *
 * The first pipelines of the page need only this. What grows the parts brings
 * the scenes along, so nothing here may import it.
 */
import { namedPasses } from "../part-passes";
import type { XmasDrawing } from "./parts";
import firShader from "./fir.wgsl";
import lightsShader from "./lights.wgsl";
import baublesShader from "./baubles.wgsl";
import garlandsShader from "./garlands.wgsl";
import topperShader from "./topper.wgsl";
import giftShader from "./gifts.wgsl";
import trainShader from "./train.wgsl";
import lightShader from "./light.wgsl";
import shapeShader from "./shape.wgsl";

/** Rows of a piece of garland, and of a bow, which is cut from the same ribbon. */
export const pieceRows = 7;

/** In the order of the XMAS_ numbers in shape.wgsl. */
export const drawings = {
	fir: {
		shader: firShader,
		passes: {
			trunk: {
				vertex: "xmasTrunkVS",
				fragment: "xmasTrunkFS",
				sun: "xmasTrunkSun",
				rows: 1,
			},
			limb: {
				vertex: "xmasLimbVS",
				fragment: "xmasLimbFS",
				sun: "xmasLimbSun",
				rows: 3,
			},
			fork: {
				vertex: "xmasForkVS",
				fragment: "xmasForkFS",
				sun: "xmasForkSun",
				rows: 4,
			},
			snow: {
				vertex: "xmasPadVS",
				fragment: "xmasPadFS",
				sun: "xmasPadSun",
				cut: true,
				rows: 4,
			},
		},
	},
	lights: {
		shader: lightsShader,
		passes: {
			wire: { vertex: "xmasWireVS", fragment: "xmasWireFS", rows: 6 },
			bulb: { vertex: "xmasBulbVS", fragment: "xmasBulbFS", rows: 2 },
			halo: {
				vertex: "xmasHaloVS",
				fragment: "xmasHaloFS",
				rows: 8,
				blend: "glow",
			},
		},
	},
	baubles: {
		shader: baublesShader,
		passes: {
			glass: {
				vertex: "xmasGlassVS",
				fragment: "xmasGlassFS",
				sun: "xmasGlassSun",
				rows: 5,
			},
			figure: {
				vertex: "xmasFigureVS",
				fragment: "xmasFigureFS",
				sun: "xmasFigureSun",
				rows: 5,
			},
			clear: {
				vertex: "xmasFigureVS",
				fragment: "xmasClearFS",
				rows: 5,
				blend: "over",
			},
			hook: {
				vertex: "xmasHookVS",
				fragment: "xmasHookFS",
				sun: "xmasHookSun",
				rows: 5,
			},
		},
	},
	garlands: {
		shader: garlandsShader,
		passes: {
			tinsel: {
				vertex: "xmasTinselVS",
				fragment: "xmasTinselFS",
				rows: pieceRows,
			},
			beads: { vertex: "xmasBeadVS", fragment: "xmasBeadFS", rows: pieceRows },
			ribbon: {
				vertex: "xmasRibbonVS",
				fragment: "xmasRibbonFS",
				sun: "xmasRibbonSun",
				rows: pieceRows,
			},
		},
	},
	topper: {
		shader: topperShader,
		passes: {
			star: {
				vertex: "xmasStarVS",
				fragment: "xmasStarFS",
				sun: "xmasStarSun",
				rows: 1,
			},
			form: {
				vertex: "xmasFormVS",
				fragment: "xmasFormFS",
				sun: "xmasFormSun",
				rows: 4,
			},
			bow: {
				vertex: "xmasRibbonVS",
				fragment: "xmasRibbonFS",
				sun: "xmasRibbonSun",
				rows: pieceRows,
			},
			halo: {
				vertex: "xmasGloryVS",
				fragment: "xmasGloryFS",
				rows: 1,
				blend: "glow",
			},
		},
	},
	gifts: {
		shader: giftShader + trainShader,
		passes: {
			gift: {
				vertex: "xmasGiftVS",
				fragment: "xmasGiftFS",
				sun: "xmasGiftSun",
				rows: 6,
			},
			bow: { vertex: "xmasBowVS", fragment: "xmasBowFS", rows: 6 },
			skirt: { vertex: "xmasSkirtVS", fragment: "xmasSkirtFS", rows: 10 },
			stand: { vertex: "xmasStandVS", fragment: "xmasStandFS", rows: 2 },
			cap: { vertex: "xmasGiftCapVS", fragment: "xmasGiftCapFS", rows: 6 },
			bed: {
				vertex: "xmasToyVS",
				fragment: "xmasToyFS",
				sun: "xmasToySun",
				rows: 6,
			},
			toy: { vertex: "xmasToyVS", fragment: "xmasToyFS", rows: 6 },
			rail: { vertex: "xmasRailVS", fragment: "xmasRailFS", rows: 5 },
			ground: {
				vertex: "xmasGroundVS",
				fragment: "xmasGroundFS",
				rows: 10,
				blend: "over",
			},
			shade: {
				vertex: "xmasShadeVS",
				fragment: "xmasShadeFS",
				rows: 4,
				blend: "over",
			},
			under: {
				vertex: "xmasUnderVS",
				fragment: "xmasUnderFS",
				rows: 5,
				blend: "over",
			},
			beam: {
				vertex: "xmasBeamVS",
				fragment: "xmasBeamFS",
				rows: 5,
				blend: "glow",
			},
			steam: {
				vertex: "xmasSteamVS",
				fragment: "xmasSteamFS",
				rows: 5,
				blend: "over",
			},
		},
	},
} as const satisfies Readonly<Record<string, XmasDrawing>>;

/** Every file that draws a Christmas tree, for one family of shaders. */
export const xmasShaders = [
	shapeShader,
	lightShader,
	...Object.values(drawings).map(({ shader }) => shader),
];
export const xmasPasses = namedPasses<XmasDrawing["passes"][string]>(drawings);
