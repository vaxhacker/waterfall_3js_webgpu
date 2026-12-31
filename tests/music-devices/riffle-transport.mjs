// Real MusicProject, MusicTransport, rack scheduler, InsertClock, strip adapter and worklet source.
// Only the audio device is replaced. The strip carries one click per sixteenth, whose height is its
// number in the bar (1..16)/32, placed where the transport's own clock says that sixteenth sounds.
// The slicer swaps neighbouring eighths, so an aligned slicer turns step n into (n ^ 2) + 1.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bundle, desk } from "../transport/sound-desk.mjs";
import { runInNewContext } from "node:vm";
import { resolveObjectURL } from "node:buffer";
const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport } from '@waterfallmusic/sdk/transport'
  export { addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
  export * as map from '@waterfallmusic/sdk/constellation/riffle-map'
`);
const { map } = api;
const rate = 48000,
	key = "constellation:rifflelive";
const flush = async () => {
	for (let i = 0; i < 20; i++) await Promise.resolve();
	await new Promise((r) => setImmediate(r));
};

async function rig(t, { load = 0, tempo = 120 } = {}) {
	const d = desk(t, api);
	const { song, ctx, transport, s } = d;
	s.clock(tempo, 16);
	const nodes = [];
	let Registered, loadedAt;
	const env = { currentTime: 0 };
	ctx.audioWorklet = {
		async addModule(url) {
			const src = url.startsWith("data:")
				? decodeURIComponent(url.slice(url.indexOf(",") + 1))
				: await resolveObjectURL(url).text();
			const due = ctx.currentTime + load / 1000;
			while (ctx.currentTime < due - 1e-9)
				await new Promise((r) => waiters.push(r));
			runInNewContext(src, {
				get currentTime() {
					return env.currentTime;
				},
				sampleRate: rate,
				Float32Array,
				Math,
				Number,
				AudioWorkletProcessor: class {
					port = {};
				},
				registerProcessor(_n, c) {
					Registered = c;
				},
			});
		},
	};
	const waiters = [];
	const was = Object.getOwnPropertyDescriptor(globalThis, "AudioWorkletNode");
	globalThis.AudioWorkletNode = class {
		constructor(_c, _n, options) {
			const unit = new Registered(structuredClone(options));
			const port = {
				postMessage: (data) =>
					unit.port.onmessage({ data: structuredClone(data) }),
				close() {},
			};
			unit.port.postMessage = (data) => {
				port.onmessage?.({ data });
			};
			Object.assign(this, ctx.node(), {
				unit,
				port,
				from: Math.ceil((ctx.currentTime * rate) / 128) * 128,
			});
			nodes.push(this);
			loadedAt = ctx.currentTime;
		}
	};
	t.after(() => {
		if (was) Object.defineProperty(globalThis, "AudioWorkletNode", was);
		else delete globalThis.AudioWorkletNode;
	});
	const bus = song.addAudioTrack();
	api.addStripDevice(song, bus, key);
	const row = () =>
		api.stripDevices(song, bus).find((x) => x.entry.key === key);
	const base = {
		...row().settings.read(),
		...map.resetLive(),
		steps: 8,
		smooth: 0,
		gateFade: 0,
		rollFade: 0,
	};
	row().settings.write({
		...base,
		...map.writeRows(base, 0, [1, 0, 3, 2, 5, 4, 7, 6]),
	});
	let stage;
	const mix = () => {
		if (!stage) stage = song.inserts.order[bus][0].create(ctx.createGain());
		stage.update(open);
	};
	let mounted = true,
		open = true;
	t.mock.method(song, "update", () => {
		if (mounted) mix();
	});
	let frame = 0;
	const log = [];
	/** Render what the slicer puts out from the last frame up to `until` in 128-frame quanta. */
	async function run(until) {
		while (ctx.currentTime < until - 1e-9) {
			const next = Math.min(until, ctx.currentTime + 0.016);
			const end = Math.floor((next * rate) / 128) * 128;
			for (; frame < end; frame += 128) {
				const input = new Float32Array(128),
					l = new Float32Array(128),
					r = new Float32Array(128);
				const clock = transport.clock;
				if (clock)
					for (let i = 0; i < 128; i++) {
						const at = (frame + i) / rate;
						if (at < clock.start - 1e-9) continue;
						const tick = 15 / s.tempo,
							place = (at - clock.origin) / tick + 1e-6,
							n = Math.floor(place);
						if ((place - n) * tick * rate < 40) input[i] = ((n % 16) + 1) / 32;
					}
				const node = nodes.at(-1);
				if (node && frame >= node.from) {
					env.currentTime = frame / rate;
					node.unit.process([[input, input]], [[l, r]]);
				} else l.set(input);
				for (let i = 0; i < 128; i++) {
					const v = Math.abs(l[i]) > 0.02 ? Math.round(l[i] * 32) : 0;
					if (v && !run.last) log.push([(frame + i) / rate, v]);
					run.last = v;
				}
			}
			ctx.currentTime = next;
			for (const w of waiters.splice(0)) w();
			await flush();
			t.mock.timers.tick(16);
			await flush();
		}
	}
	/** What sounds in the bar that begins `bars` after the song's origin: place in sixteenths = number. */
	function bar(n) {
		const { origin } = transport.clock,
			tick = 15 / s.tempo,
			from = origin + n * 16 * tick;
		return log
			.filter(([at]) => at > from - tick * 0.4 && at < from + 15.6 * tick)
			.map(([at, v]) => [Math.round((100 * (at - from)) / tick) / 100 || 0, v]);
	}
	return {
		...d,
		run,
		bar,
		row,
		mount(on) {
			mounted = on;
		},
		strip(on) {
			open = on;
		},
		get late() {
			return loadedAt - transport.clock.start;
		},
	};
}

test("Riffle stays on the grid when playback starts or the live route changes", async (t) => {
	const expected = Array.from({ length: 16 }, (_, i) => [i, (i ^ 2) + 1]);
	for (const action of [
		"on time",
		"late worklet",
		"add",
		"bypass",
		"length",
		"tempo",
		"pause",
		"mute",
		"seek",
	]) {
		await t.test(action, async (t) => {
			const r = await rig(t, { load: action === "late worklet" ? 115 : 10 });
			if (action === "add") r.mount(false);
			if (action === "seek") r.transport.cue(5);
			void r.transport.play();
			await flush();
			await r.run(3.3);
			if (action === "late worklet") assert.ok(r.late > 0.05);
			if (action === "on time") assert.ok(r.late < 0);
			if (action === "add") r.mount(true);
			if (action === "tempo") r.s.clock(125, 16);
			if (action === "length") {
				r.row().settings.write({ beats: 2 });
				await r.run(3.7);
				r.row().settings.write({ beats: 4 });
			}
			if (action === "pause") {
				r.transport.pause();
				await r.run(3.6);
				void r.transport.play();
				await flush();
			}
			if (action === "bypass" || action === "mute") {
				const enable = (on) =>
					action === "mute" ? r.strip(on) : r.row().setBypassed(!on);
				enable(false);
				await r.run(4.4);
				enable(true);
			}
			await r.run(10.5);
			assert.deepEqual(r.bar(4), expected);
		});
	}
});
