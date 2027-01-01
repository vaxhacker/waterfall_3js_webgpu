import assert from "node:assert/strict";
import { test } from "node:test";
import { modules, rate, tone } from "./music-dsp.mjs";

const { a, p, design, kernel, session } = await modules({
	a: "dsp-analysis",
	p: "dsp-probes",
	design: "@waterfallsim/studio/scene/limiter-design",
	kernel: "@waterfallsim/studio/audio/meter-kernel",
	session: "@waterfallsim/studio/audio/meter-session",
});
const stereo = (left, right = left) => ({ left, right, rate });
const near = (actual, expected, tolerance = 0.001) =>
	assert.ok(
		Number.isFinite(actual) && Math.abs(actual - expected) < tolerance,
		`${actual} vs ${expected}`,
	);
const transform = (map) => async (s) =>
	stereo(s.left.map(map), s.right.map(map));

test("DSP Lab matches live LUFS at gate boundaries and drains the final true peak", () => {
	const config = { matrix: "L/R", weight: "Flat", integration: 300 };
	const options = {
		peak: "truePeak",
		average: "rms",
		aes17: false,
		gate: 10,
		psr: "TP 3s",
		hold: 1.5,
		fallout: 24,
		latch: false,
		dialogue: "Off",
	};
	for (const hz of [22050, 47999]) {
		const first = Math.round(hz * 0.4);
		const second = Math.round(hz * 0.5);
		const plan = kernel.meterPlan(hz, config);
		// Cross the absolute floor, then raise the relative gate with a loud section.
		const signal = Float32Array.from({ length: 3 * hz + 1 }, (_, i) => {
			const gain = i < first ? 0.00001 : i < hz ? 0.001 : i < 2 * hz ? 0.2 : 0.01;
			return Math.sin(i * 0.35) * gain;
		});
		for (const frames of [first - 1, first, second - 1, second, signal.length]) {
			const left = signal.subarray(0, frames);
			const right = left.map((x) => -x * 0.7);
			if (frames === signal.length) right.set([-1, 1, 1], frames - 3);
			const live = new session.MeterSession("current");
			const read = kernel.meterKernel(hz, plan, (block) => live.push(block, options));
			for (let i = 0; i < frames; i += 127)
				read(left.subarray(i, i + 127), right.subarray(i, i + 127));

			const { stats } = a.analyzeSignal({ rate: hz, left, right });
			const { integrated } = live.latest;
			assert.equal(stats.lufs, Number.isFinite(integrated) ? integrated : null);
			assert.equal(stats.lufs === null, frames < second);
			const flush = new Float32Array(Math.ceil(hz / 20) + 32);
			read(flush, flush);
			assert.equal(stats.truePeakDb, live.latest.maxTP);
		}
	}
});

test("DSP Lab admits the quiet half just above the relative gate", () => {
	// With two equal durations, quiet power at 1/19 of loud power is
	// exactly 10 dB below their mean. Straddle that boundary by <0.01 LU.
	const measured = (scale) => {
		const samples = tone(1000, 2 * rate, 0.2);
		for (let i = rate; i < samples.length; i++)
			samples[i] *= scale / Math.sqrt(19);
		return a.analyzeSignal(stereo(samples)).stats.lufs;
	};
	const below = measured(0.999);
	const above = measured(1.001);
	assert.ok(Number.isFinite(below) && Number.isFinite(above));
	assert.ok(below - above > 1.5);
});

test("DSP Lab keeps opposite polarities, powers and coherent FFT amplitude", () => {
	const samples = tone((180 * rate) / 8192, 16384, 0.5);
	const m = a.analyzeSignal(
		stereo(
			samples,
			samples.map((x) => -x),
		),
	);
	near(m.stats.correlation, -1);
	near(m.stats.sidePercent, 100);
	near(m.stats.crestDb, 3.0103);
	near(m.stats.rmsDb, -9.0309);
	assert.equal(m.envelope.length, 240);
	assert.equal(m.spectrum.length, 96);
	const peak = m.spectrum
		.filter((b) => b.db !== null)
		.sort((x, y) => y.db - x.db)[0];
	near(peak.db, -6.0206);
	near(peak.hz, (180 * rate) / 8192, 42);
});

test("spectrum covers a brief note between windows and both end samples", () => {
	const mix = new Float32Array(rate * 12);
	mix.set(tone(1000, 4800, 0.5), 12000);
	const peak = a.spectrum(stereo(mix)).reduce((best, row) =>
		(row.db ?? -Infinity) > (best.db ?? -Infinity) ? row : best,
	);
	assert.ok(peak.db > -40);
	near(peak.hz, 1000, 45);
	for (const index of [0, 8191]) {
		const pulse = new Float32Array(8192);
		pulse[index] = 1;
		assert.ok(a.spectrum(stereo(pulse)).some(row => row.db !== null));
	}
});

test("DSP Lab treats silence as undefined dB and counts channel overs independently", () => {
	const quiet = a.analyzeSignal(stereo(new Float32Array(1)));
	assert.equal(quiet.stats.rmsDb, null);
	assert.equal(quiet.stats.correlation, null);
	assert.ok(quiet.spectrum.every((bin) => bin.db === null));
	assert.deepEqual(quiet.envelope, [{ ms: 0, db: null, peak: null }]);
	const full = a.levels(
		stereo(Float32Array.of(1, -1.5), Float32Array.of(-1, 1.01)),
	);
	assert.equal(full.overs, 2);
	assert.equal(a.compareLevels(quiet.stats, full).trim, null);
	const current = a.levels(stereo(Float32Array.of(0.5, 0)));
	near(a.compareLevels(current, full).trim, 5.0206);
	near(a.compareLevels(full, current).trim, current.rmsDb - full.rmsDb);
	assert.throws(() => a.levels(stereo(Float32Array.of(Infinity))), /invalid/);
	assert.throws(() => a.levels(stereo(Float32Array.of(NaN))), /invalid/);
	assert.throws(() => a.levels(stereo(new Float32Array(0))), /equal/);
	assert.throws(() => a.levels({ ...stereo([1]), rate: 0 }), /rate/);
});

test("stepped gain rejects out-of-band harmonics and reveals known quadratic products", async () => {
	const linear = await p.response(transform((x) => x * 0.5));
	assert.equal(linear.grid.length, 40);
	for (const cell of linear.grid) near(cell.gain, -6.0206);
	assert.ok(linear.grid.filter((c) => c.hz > 8000).every((c) => c.h3 === null));
	assert.ok(
		linear.intermodulation.every((c) => c.imd === null || c.imd < -120),
	);
	const nonlinear = await p.response(transform((x) => x + x * x));
	const cell = nonlinear.grid.find((c) => c.hz === 1000 && c.db === -6);
	near(cell.h2, -12.0206);
	near(nonlinear.intermodulation[2].imd, -12.0206);
	await assert.rejects(
		p.response(async (s) => ({ ...s, rate: 44100 })),
		/length or sample rate/,
	);
});

test("stereo impulses subtract baseline, identify crossfeed and mark truncated tails", async () => {
	const { paths, decays } = await p.impulses(async (s) => {
		const right = new Float32Array(s.left.length).fill(0.125);
		for (let i = 0; i + 94080 < right.length; i++) {
			right[i + 4800] += s.left[i] / 2;
			right[i + 94080] += s.left[i] / 4;
		}
		return stereo(new Float32Array(right.length), right);
	});
	const lr = paths.find((x) => x.source === "left" && x.dest === "right");
	near(lr.peakMs, 100);
	near(lr.peak, -6.0206);
	near(lr.latePercent, 100);
	assert.ok(lr.scaleError < -120 && lr.unfinished);
	assert.ok(paths.filter((x) => x !== lr).every((x) => x.peakMs === null));
	near(decays[0].arrivalMs, 100);
	near(decays[0].centerMs, (1960 - 100) / 5);
	assert.equal(decays[0].t20Seconds, null);
	assert.deepEqual(decays[1], {
		source: "right",
		arrivalMs: null,
		centerMs: null,
		t20Seconds: null,
	});
});

test("a tail triggered only by the louder impulse still warns at the cutoff", async () => {
	const { paths } = await p.impulses(async (s) => {
		const right = new Float32Array(s.left.length);
		const hit = s.left[rate / 4];
		if (hit > 0.1) right[right.length - 1] = hit;
		return stereo(s.left, right);
	});
	const truncated = paths.filter((row) => row.unfinished);
	assert.equal(truncated.length, 1);
	assert.equal(truncated[0].source, "left");
	assert.equal(truncated[0].dest, "right");
	assert.equal(truncated[0].peakMs, null);
	assert.equal(truncated[0].latePercent, null);
});

test("stereo decay keeps opposite-polarity arrivals and rejects sparse echoes", async () => {
	const { decays } = await p.impulses(async (s) => {
		const left = new Float32Array(s.left.length);
		const right = new Float32Array(left.length);
		const pre = rate / 4;
		const at = pre + 120 * 48;
		const a = s.left[pre];
		left[pre] = a / 8192;
		left[at] = a / 2;
		right[at] = -a / 2;
		left[at + 80 * 48] = a;
		// Two long plateaus span the fit range but do not form a steady decay.
		const b = s.right[pre];
		right[pre] = b * Math.sqrt(0.7);
		right[pre + 24000] = b * Math.sqrt(0.296);
		right[pre + 48000] = b * Math.sqrt(0.004);
		return stereo(left, right);
	});
	near(decays[0].arrivalMs, 120);
	near(decays[0].centerMs, 80 / 1.5);
	assert.equal(decays[0].t20Seconds, null);
	assert.equal(decays[1].arrivalMs, 0);
	assert.equal(decays[1].t20Seconds, null);
});

test("T30 measures the physical clock and separates pre-delay from energy distribution", () => {
	for (const hz of [44100, 48000, 96000, 192000]) {
		const start = Math.round(hz * 0.31);
		const power = new Float64Array(hz * 3);
		for (let i = start; i < power.length; i++) power[i] = 10 ** ((-6 * (i - start)) / (2 * hz));
		const result = a.impulseDecay(power, hz, 30);
		near(result.arrivalMs, 310);
		near(result.seconds, 2);
		near(result.medianMs, (1000 * Math.log10(2)) / 3, 1000 / hz);
		near(result.earlyPercent, 100 * (1 - 10 ** (-0.24)));
		assert.equal(a.impulseDecay(power.subarray(0, hz), hz, 30).seconds, null);
	}
	assert.throws(() => a.impulseDecay(Float64Array.of(1, NaN), rate), /power/);
	assert.throws(() => a.impulseDecay(Float64Array.of(1), 0), /rate/);
});

test("T20 recovers a delayed exponential and leaves a clipped decay unmeasured", async () => {
	const delay = 7201;
	const { paths, decays } = await p.impulses(async (s) => {
		const pre = rate / 4;
		const hit = s.left[pre] || s.right[pre];
		const seconds = s.left[pre] ? 1.2 : 12;
		const out = new Float32Array(s.left.length);
		for (let i = pre + delay; i < out.length; i++)
			out[i] = hit * 10 ** ((-3 * (i - pre - delay)) / (seconds * rate));
		return stereo(out);
	});
	near(decays[0].arrivalMs, (1000 * delay) / rate);
	near(decays[0].centerMs, 1000 / rate / (10 ** (6 / (1.2 * rate)) - 1));
	near(decays[0].t20Seconds, 1.2);
	assert.equal(decays[1].t20Seconds, null);
	for (const row of paths) assert.equal(row.unfinished, row.source === "right");
});

test("burst halfway readings track a known change and leave a flat path blank", async () => {
	const flat = await p.bursts(async (x) => x);
	assert.ok(
		flat.changes.every((c) => c.attack === null && c.recovery === null),
	);
	const duck = await p.bursts(
		transform((x, i) => {
			const ms = i / 48;
			return (ms >= 503 && ms < 521) || (ms >= 1503 && ms < 1811) ? x / 2 : x;
		}),
	);
	for (const c of duck.changes) {
		near(c.cut, 6.0206);
		assert.equal(c.attack, 3);
		assert.equal(c.recovery, 11);
	}
});

test("level steps time a boost in both directions, including lookahead and long recovery", async () => {
	const path = (db, advance = 0, recovery = 11) => async (s) => {
		const frames = advance * 48;
		const gained = new Float32Array(s.left.length);
		for (let i = 0; i + frames < gained.length; i++) {
			const ms = i / 48;
			const active = (ms >= 503 - advance && ms < 510 + recovery)
				|| (ms >= 1503 - advance && ms < 1800 + recovery);
			gained[i + frames] = s.left[i] * (active ? 10 ** (db / 20) : 1);
		}
		return { ...stereo(gained), latencyFrames: frames };
	};
	for (const gain of [6, -6]) {
		const hit = await p.bursts(path(gain, 5));
		for (const c of hit.changes) {
			near(c.cut, -gain);
			assert.equal(c.attack, -2);
			assert.equal(c.recovery, 11);
			assert.equal(c.unfinished, false);
		}
	}
	const slow = await p.bursts(path(3, 0, 912));
	for (const c of slow.changes) {
		assert.equal(c.attack, 3);
		assert.equal(c.recovery, null);
		assert.equal(c.unfinished, true);
	}
	const quiet = await p.bursts(path(0.2));
	for (const c of quiet.changes) {
		assert.equal(c.attack, null);
		assert.equal(c.recovery, null);
		assert.equal(c.unfinished, false);
	}
});

test("declared processing delay leaves a unity burst flat", async () => {
	const delayed = (latencyFrames) => async (signal) => {
		const shift = (x) => {
			const y = new Float32Array(x.length);
			y.set(x.subarray(0, x.length - latencyFrames), latencyFrames);
			return y;
		};
		return {
			...stereo(shift(signal.left), shift(signal.right)),
			latencyFrames,
		};
	};
	for (const frames of [72, 576]) {
		const { changes, delayMs, gain } = await p.bursts(delayed(frames));
		near(delayMs, frames / 48);
		assert.ok(
			changes.every(
				(c) =>
					c.cut === 0 &&
					c.attack === null &&
					c.recovery === null &&
					!c.unfinished,
			),
		);
		assert.equal(gain[500], 0);
		assert.equal(gain[510], 0);
		assert.equal(gain.at(-1), null);
	}
	await assert.rejects(p.bursts(delayed(15000)), /delay/);
});

test("reported latency wins over a loud reflection and lookahead keeps its sign", async () => {
	const delayed = (frames, report, echo = false) => async (s) => {
		const wet = new Float32Array(s.left.length);
		for (let i = frames; i < wet.length; i++) {
			const j = i - frames;
			const duck = j >= 498 * 48 && j < 521 * 48;
			wet[i] = s.left[j] * (duck ? 0.5 : 1);
			if (echo && j >= 600) wet[i] += s.left[j - 600] * 4;
		}
		return { ...stereo(wet, wet.map((v) => -v)), latencyFrames: report };
	};
	const hit = await p.bursts(delayed(192, 192));
	assert.equal(hit.changes[0].attack, -2);
	assert.equal(hit.changes[0].recovery, 11);
	const actual = await p.bursts(delayed(192, 0, true));
	assert.equal(actual.estimated, false);
	assert.equal(actual.latencyFrames, 0);
	const guess = await p.bursts(delayed(192, undefined, true));
	assert.equal(guess.estimated, true);
	assert.equal(guess.latencyFrames, 192);
});

test("a long delayed unity path keeps all stepped gains and the final IMD window", async () => {
	const latencyFrames = 9983;
	const result = await p.response(async (signal) => {
		const wet = new Float32Array(signal.left.length);
		wet.set(signal.left.subarray(0, -latencyFrames), latencyFrames);
		return { ...stereo(wet), latencyFrames };
	});
	assert.equal(result.estimated, false);
	assert.equal(result.latencyFrames, latencyFrames);
	assert.equal(result.signal.left.length, 45 * rate / 4);
	for (const cell of result.grid) near(cell.gain, 0);
	assert.ok(result.intermodulation.every((c) => c.imd === null || c.imd < -120));
});

test("a slow release is distinct from a missing gain reading", async () => {
	const { changes } = await p.bursts(
		transform((x, i) => (i < 1500 * 48 ? x : x / 2)),
	);
	assert.equal(changes[0].unfinished, false);
	assert.equal(changes[1].unfinished, true);
	assert.equal(changes[1].recovery, null);
});

test("offline main limiter isolates the current settings and compensates only the timing trace", async () => {
	const stop = new AbortController();
	const settings = {
		...design.limiter.defaults,
		audioLimiterBypass: 1,
		limiterCountsMainCut: true,
	};
	const run = p.isolatedLimiter(settings, stop.signal);
	assert.equal(settings.audioLimiterBypass, 1);
	settings.audioLimiterGain = -12;
	const { changes, delayMs, signal } = await p.bursts(run);
	near(delayMs, 1.5);
	assert.equal(signal.left.findIndex(Boolean), 73);
	assert.ok(
		changes.every((c) => c.cut > 8 && c.recovery > 0 && c.recovery < 900),
	);
	assert.ok(a.levels(signal).peakDb <= settings.audioLimiterCeiling + 0.001);
	const second = await p.bursts(run);
	assert.deepEqual(signal, second.signal);
	stop.abort();
	await assert.rejects(run(stereo(tone(440))), { name: "AbortError" });
});

test("steady tone tracks phase changes per ear without inventing data for silence", async () => {
	const {
		channels: [left, right],
	} = await p.modulation(async (s) =>
		stereo(tone(1003, s.left.length), new Float32Array(s.left.length)),
	);
	near(left.trace.slice(1).reduce((sum, v) => sum + v.hz, 0) / 499, 3, 0.01);
	assert.equal(right.range, null);
	assert.ok(right.trace.every((v) => v.db === null && v.hz === null));
});

// Load the actual serialized Avenue worklet. Follow the active connections
// through the dry and wet gains so a deck-only Master fails this test.
async function checkStripWorklets(window, factory, select) {
	const { runInNewContext } = await import("node:vm");
	const types = new Map();
	const port = () => ({ postMessage() {}, close() {} });
	const scope = {
		sampleRate: rate,
		currentTime: 0,
		AudioWorkletProcessor: class {
			port = port();
		},
		registerProcessor: (name, processor) => types.set(name, processor),
	};
	const wire = (context, extra = {}) => ({
		context,
		to: new Set(),
		connect(node) {
			this.to.add(node);
			return node;
		},
		disconnect(node) {
			if (node) this.to.delete(node);
			else this.to.clear();
		},
		...extra,
	});
	const param = (value) => ({
		value,
		setValueAtTime(v) {
			this.value = v;
		},
		setTargetAtTime(v) {
			this.value = v;
		},
		linearRampToValueAtTime(v) {
			this.value = v;
		},
		cancelScheduledValues() {},
	});
	Object.defineProperty(window, "origin", {
		configurable: true,
		value: "null",
	});
	const cues = [];
	window.AudioWorkletNode = class {
		constructor(ctx, name, options) {
			if (name === "wf-riffle") {
				for (const command of options.processorOptions.initial)
					if ("at" in command) cues.push(command);
			}
			Object.assign(this, wire(ctx, {
				port: port(),
				instance: new (types.get(name))(options),
			}));
		}
	};
	window.OfflineAudioContext = class {
		currentTime = 0;
		state = "suspended";
		sampleRate = rate;
		destination = wire(this);
		audioWorklet = {
			addModule: async (url) =>
				runInNewContext(
					decodeURIComponent(url.slice(url.indexOf(",") + 1)),
					scope,
				),
		};
		createGain() {
			return wire(this, { gain: param(1) });
		}
		createDelay() {
			return wire(this, { delayTime: param(0) });
		}
		createBufferSource() {
			this.source = wire(this, { start() {} });
			return this.source;
		}
		createBuffer(channels, n, sr) {
			const data = Array.from({ length: channels }, () => new Float32Array(n));
			return {
				numberOfChannels: channels,
				length: n,
				sampleRate: sr,
				getChannelData: (i) => data[i],
			};
		}
		async startRendering() {
			const input = this.source.buffer;
			const result = this.createBuffer(2, input.length, rate);
			for (let i = 0; i < input.length; i += 128) {
				scope.currentTime = i / rate;
				const walk = (node, pair) => {
					if (node === this.destination) {
						for (const [c, channel] of pair.entries())
							channel.forEach((x, j) => {
								result.getChannelData(c)[i + j] += x;
							});
						return;
					}
					if (node.gain?.value === 0) return;
					if (node.gain)
						pair = pair.map((c) => c.map((x) => x * node.gain.value));
					if (node.instance) {
						const output = pair.map(() => new Float32Array(128));
						node.instance.process([pair], [output]);
						pair = output;
					}
					for (const next of node.to) walk(next, pair);
				};
				walk(
					this.source,
					[0, 1].map((c) => input.getChannelData(c).subarray(i, i + 128)),
				);
			}
			return result;
		}
	};
	const signal = stereo(tone(64, 16384, 0.125));
	const read = () => factory.path(new window.AbortController().signal)(signal);
	const wet = await read();
	assert.equal(types.has("waterfall-avenue"), true);
	const gain = a.levels(wet).rmsDb - a.levels(signal).rmsDb;
	assert.ok(
		Number.isFinite(gain) && Math.abs(gain) > 0.1,
		"Cobalt must change the returned level",
	);
	const calibrated = await factory.path(new window.AbortController().signal, undefined, {
		classic: { lowQ: 0.4 }, original: { liftDb: 9 },
	})(signal);
	assert.notEqual(a.levels(calibrated).rmsDb, a.levels(wet).rmsDb);
	assert.equal(a.levels(await read()).rmsDb, a.levels(wet).rmsDb);
	// A hosted effect must get its beat cues before the first offline sample.
	const riffle = await select("constellation:rifflelive");
	await riffle.path(new window.AbortController().signal)(signal);
	assert.ok(cues.length > 1, "missing step clock");
	assert.equal(cues[0].at, 0);
	for (const [step, cue] of cues.entries()) {
		assert.equal(cue.step, step);
		assert.ok(cue.at < signal.left.length);
		const next = cue.at + Math.round(cue.seconds * rate);
		if (cues[step + 1]) near(cues[step + 1].at, next, 1);
		else assert.ok(next >= signal.left.length - 1);
	}
	// A dry fallback would give a valid-looking response for a failed insert.
	let failAtStart = true;
	let stopped = false;
	window.AudioWorkletNode = class {
		constructor(ctx) {
			if (failAtStart) throw Error("No worklet");
			Object.assign(this, wire(ctx, {
				port: port(),
				parameters: { get: () => param(0) },
			}));
			ctx.startRendering = async () => {
				this.onprocessorerror();
				stopped = true;
				return ctx.source.buffer;
			};
		}
	};
	await assert.rejects(read(), /Avenue did not start/);
	// A hosted insert can fail after its initial readiness check.
	failAtStart = false;
	const mist = await select("constellation:highmist");
	await assert.rejects(
		mist.path(new window.AbortController().signal)(signal),
		/High Mist Inn processor unavailable/,
	);
	assert.equal(stopped, true);
	for (const effect of ["Converter", "Glue", "Tape"]) {
		const insert = await select(effect);
		for (failAtStart of [false, true]) {
			stopped = false;
			const run = insert.path(new window.AbortController().signal);
			await assert.rejects(run(signal), new RegExp(effect + " failed"));
			assert.equal(stopped, !failAtStart, effect);
		}
	}
}

test("the desktop lab compares offline probes without touching the project or starting playback", async (t) => {
	const { musicDesk } = await import("./midi/desk-page.mjs");
	const { openMenu, popovers } = await import("./music-dropdown.mjs");
	const { api, desk, window, errors } = musicDesk(t);
	popovers(window);
	const before = desk.documents.save();
	await desk.desktop.open("dsp-lab");
	const find = (root) => {
		if (root.matches?.("music-dsp-lab")) return root;
		if (root.shadowRoot) {
			const found = find(root.shadowRoot);
			if (found) return found;
		}
		for (const child of root.children) {
			const found = find(child);
			if (found) return found;
		}
	};
	const host = find(desk.shell);
	assert.ok(host);
	await host.updateComplete;
	const readout = () => host.shadowRoot.querySelector(".screen").textContent;
	const click = async (label) => {
		const buttons = [...host.shadowRoot.querySelectorAll("button, music-key")];
		buttons.find((button) => button.textContent.trim() === label).click();
		await host.updateComplete;
	};
	const root = host.shadowRoot;
	const picker = root.querySelector("music-add-device");
	const keys = api.catalog().map((item) => item.key);
	assert.deepEqual(Array.from(picker.entries, (item) => item.key), [...keys, "master:limiter"]);
	assert.equal(root.querySelector("input"), null);
	const pick = async (key) => {
		picker.dispatchEvent(new window.CustomEvent("add-device", {
			detail: { key }, bubbles: true, composed: true,
		}));
		await host.updateComplete;
	};
	const sources = await openMenu(root.querySelector("music-dropdown"));
	for (const id of desk.project.returns) {
		const label = desk.project.returnLabel(id) + " inserts";
		assert.equal(sources.filter(row => row.textContent.includes(label)).length, 1, label);
	}
	sources[0].click();
	await pick("strip:Avenue");
	assert.equal(root.querySelector("music-dropdown").value, "factory");
	const presets = await openMenu(root.querySelectorAll("music-dropdown")[2]);
	presets.find((row) => row.textContent.includes("Cobalt lacquer")).click();
	await host.updateComplete;
	assert.equal(
		root.querySelectorAll("music-dropdown")[2].value,
		"Cobalt lacquer",
	);
	await click("Tuning");
	const editor = root.querySelector("dsp-tuning-editor");
	await editor.updateComplete;
	const field = editor.shadowRoot.querySelector('dsp-parameter');
	await field.updateComplete;
	const slider = field.shadowRoot.querySelector("input[type=range]");
	const numeric = field.shadowRoot.querySelector("input[type=number]");
	const initial = editor.values.rounded.focus;
	slider.value = "0.71";
	slider.dispatchEvent(new window.Event("input"));
	await host.updateComplete;
	await editor.updateComplete;
	await field.updateComplete;
	assert.equal(numeric.valueAsNumber, 0.71);
	numeric.value = "0.623456789";
	numeric.dispatchEvent(new window.Event("change"));
	await host.updateComplete;
	await editor.updateComplete;
	assert.equal(editor.values.rounded.focus, 0.623456789);
	assert.equal(editor.schema.defaults.rounded.focus, initial);
	assert.equal(desk.documents.save(), before);
	const profiles = [...root.querySelectorAll('.views music-dropdown')];
	const tuningMenu = profiles.find(menu => menu.label === 'Tuning profile');
	assert.ok(tuningMenu);
	const useProfile = async id => {
		const choices = await openMenu(tuningMenu);
		choices.find(row => row.dataset.id === id).click();
		await host.updateComplete;
		await editor.updateComplete;
		assert.equal(tuningMenu.value, id);
	};
	assert.equal(tuningMenu.value, 'edit');
	await useProfile('next');
	assert.equal(editor.values.detector.cascade, 1);
	assert.equal(editor.values.detector.crest, 0.72);
	assert.equal(editor.values.rounded.focus, initial);
	await useProfile('stock');
	assert.equal(editor.values.detector.cascade, 0);
	await useProfile('edit');
	assert.equal(editor.values.rounded.focus, 0.623456789);
	assert.equal(desk.documents.save(), before);
	const group = editor.shadowRoot.querySelector("music-dropdown");
	const groups = await openMenu(group);
	assert.match(group.text, / · 1$/, "the group says how many values changed");
	groups[Object.keys(editor.schema.groups).indexOf("limitTimes")].click();
	await editor.updateComplete;
	assert.equal(group.value, "limitTimes");
	assert.equal(editor.shadowRoot.querySelectorAll("dsp-parameter").length, 12);
	const reset = [...editor.shadowRoot.querySelectorAll("button")].find(v => v.textContent === "Reset all");
	reset.click();
	await host.updateComplete;
	await editor.updateComplete;
	assert.equal(editor.values.rounded.focus, initial);
	await click("Results");
	assert.ok(editor.hidden);
	await checkStripWorklets(window, host.factory, async (effect) => {
		const key = effect.includes(":") ? effect : "strip:" + effect;
		await pick(key);
		assert.equal(host.factory.key, key);
		return host.factory;
	});
	assert.equal(desk.documents.save(), before);
	const inserts = new Set(api.addableDevices("strip").map(entry => entry.key));
	assert.ok(inserts.has("constellation:millwheel"));
	for (const key of [...keys, "master:limiter"]) {
		await pick(key);
		assert.equal(
			root.querySelector("[role=alert]")?.textContent,
			undefined,
			key,
		);
		if (key === "strip:Gate" || key === "strip:AUDIOWARMER") {
			// The mock refuses new worklets. A dry fallback must not be measured.
			const path = host.factory.path(new window.AbortController().signal);
			await assert.rejects(path(stereo(tone(440))), /Insert processor unavailable/);
		}
		if (key.startsWith("strip:EQ+:")) {
			assert.equal(host.factory.names.length, key === "strip:EQ+:master" ? 3 : 1);
			if (key === "strip:EQ+:master")
				assert.deepEqual([...host.factory.names], ["Cutting Room", "Chest voice", "Floorboard"]);
			assert.ok(host.factory.title.endsWith(host.factory.names[0]), key);
		}
		const source = key === "master:limiter" ? "limiter"
			: inserts.has(key) ? "factory" : "output";
		assert.equal(root.querySelector("music-dropdown").value, source, key);
		assert.equal(picker.fit(key)?.state, source === "output" ? "idle" : undefined, key);
	}
	assert.equal(desk.documents.save(), before);
	// The limiter runs its own offline kernel. Both probes start from the same
	// settings and fresh state, without a speaker connection or a file.
	const measure = async () => {
		await click("Measure");
		for (let pass = 0; host.job && pass < 600; pass++) await new Promise((resolve) => setTimeout(resolve, 25));
		assert.equal(host.job, undefined);
		await host.updateComplete;
		assert.equal(root.querySelector("[role=alert]")?.textContent, undefined);
	};
	await measure();
	assert.match(readout(), /Main limiter/);
	await click("Pin reference");
	await measure();
	assert.match(readout(), /RMS 0\.00 dB/);
	// A failed probe must not leave the previous reading available to pin.
	const reference = host.pinned;
	const replace = root.querySelector(".bar music-key, .bar button");
	assert.equal(replace.textContent.trim(), "Replace reference");
	await pick("strip:Gate");
	await host.run();
	await host.updateComplete;
	assert.match(root.querySelector("[role=alert]").textContent, /Insert processor unavailable/);
	assert.equal(host.current, undefined);
	assert.equal(root.querySelector(".screen, .bar"), null);
	replace.click();
	assert.equal(host.pinned, reference);
	await pick("master:limiter");
	assert.equal(root.querySelector(".screen, .bar"), null);
	await measure();
	assert.match(readout(), /Ref · Main limiter/);
	assert.match(readout(), /RMS 0\.00 dB/);
	await click("Spectrum");
	assert.match(readout(), /Averaged spectrum/);
	await click("Envelope");
	assert.match(readout(), /Window RMS/);
	await click("Clear reference");
	assert.ok(!readout().includes("Ref ·"));
	const signal = [...root.querySelectorAll("music-dropdown")].find((menu) => menu.label === "Signal");
	const choices = await openMenu(signal);
	choices.find((row) => row.dataset.id === "impulses").click();
	await host.updateComplete;
	await measure();
	assert.match(readout(), /Arrival ms/);
	assert.match(readout(), /Center ms/);
	assert.match(readout(), /T20 s/);
	assert.equal(root.querySelectorAll(".screen table tbody tr").length, 6);
	assert.equal(desk.transport.playing, false);
	assert.equal(desk.documents.save(), before);
	// An unavailable moving band must not turn into a static EQ reading.
	api.addStripDevice(desk.project, "Master", "strip:EQ");
	const Context = window.OfflineAudioContext;
	window.OfflineAudioContext = class extends Context {
		audioWorklet = { async addModule() { throw Error("No module"); } };
	};
	host.source = "Master";
	for (const audioEqCSpectral of [0, 1]) {
		desk.project.tune({ audioEqCRange: -6, audioEqCSpectral });
		await host.run();
		await host.updateComplete;
		assert.match(root.querySelector("[role=alert]")?.textContent ?? "", /EQ could not load/);
		assert.equal(root.querySelector(".screen, .bar"), null);
	}
	assert.equal(desk.transport.playing, false);
	assert.deepEqual(errors, []);
});

test("true-peak headroom catches a signal whose samples stay below unity", () => {
	const input = Float32Array.from(
		{ length: rate },
		(_, i) => 1.15 * Math.sin(Math.PI * (i / 2 + 0.25)),
	);
	const { stats } = a.analyzeSignal(stereo(input));
	assert.equal(stats.overs, 0);
	assert.ok(stats.truePeakDb > 1);
	assert.ok(Number.isFinite(stats.lufs));
	near(a.compareLevels(stats, stats).trim, -1 - stats.truePeakDb);
	const short = a.analyzeSignal(stereo(Float32Array.of(0, 0, 0.5))).stats;
	assert.equal(short.lufs, null);
	assert.ok(short.truePeakDb >= -6.021);
});
