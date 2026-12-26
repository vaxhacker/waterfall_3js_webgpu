import { landscapes } from "../../../src/renderer/land/terrain/cache";
import { preset, presets } from "../../../src/simulation/settings/settings";
import { areaResponse } from "../../../src/simulation/sound/rooms/environmental-acoustics";
import { pictureKey } from "../../../src/simulation/scenes/shipped-pictures";
import shipped from "../../../src/simulation/scenes/shipped-pictures.json";

const index = presets.findIndex((p) => p.name === "Hidden Sanctuary");
const s = preset(index);
s.audioListen = s.audioSize = 100;
const { terrain } = landscapes.read(s);
const { source, width, bounds, decay, cutoff } = areaResponse(s, terrain);
const grid = [];
// Position, direct pan, then delay (ms), gain and pan per reflected path.
// The listener stays upright and faces upstream at a height of 1.6 metres.
for (let row = 0; row <= 10; row++) {
	for (let col = 0; col <= 16; col++) {
		const x =
			(col / 16 - 0.5) * 0.84 * width + (bounds[0][0] + bounds[1][0]) / 2;
		const z = source[2] + 0.8 + row * 0.85;
		const { distance, taps } = areaResponse(s, terrain, {
			position: { x, y: 1.6, z },
			matrixWorld: { elements: [1, 0, 0] },
		});
		grid.push([
			distance,
			(source[0] - x) / distance,
			...taps.flatMap((t) => [t.delay * 1000, t.gain, t.pan]),
		]);
	}
}
export const scene = {
	grid,
	decay,
	cutoff,
	file: shipped[pictureKey(index)].split(" ")[0],
};
