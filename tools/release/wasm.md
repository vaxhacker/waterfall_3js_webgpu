# Audio WebAssembly release checks

Run these from the repository root. The first checks the inline modules with Node alone. The second also reassembles the text sources with WABT 1.0.39 and compares the result with the player. Put wat2wasm on PATH or set WAT2WASM to its executable. Neither command updates the sources.

```sh
node tools/release/wasm.mjs
node tools/release/wasm.mjs --check-source
node --test --test-concurrency=1 tests/sdk-music-buffering.test.mjs tests/sdk-music-scheduler.test.mjs
CHROME=/usr/bin/chromium node tools/release/wasm-csp.mjs
node --test --test-concurrency=1 tests/audio-wasm.test.mjs tests/room-wasm.test.mjs tests/room-wasm-host.test.mjs tests/multitap-steady.test.mjs tests/cassette-magnet.test.mjs tests/cassette-preparation.test.mjs tests/audio-tape.test.mjs tests/audio-peak.test.mjs tests/audio-attack.test.mjs tests/field-studio.test.mjs tests/guitar-tubes.test.mjs tests/sdk-music-warp-simd.test.mjs tests/sdk-music-abyssal-kernel.test.mjs
```

The inventory checks import and export names, function arity and fixed scratch pages. The audio tests cover numerical behavior and explicit failure. Confirm real-time behavior separately in the hosted and offline apps. No compiler or network fetch belongs in the player.

| Source | Entry point and consumers | Memory and ownership |
| --- | --- | --- |
| tools/abyssal-wasm/kernel.txt, in the formulas of formulas.mjs | examples/mixer/waterfallmusic/devices/abyssal-kernel.ts. Abyssal Engine calls every stage of its chain once per block of up to 32 stereo frames. Random clicks import Math.log. | One memory per thread, 16 MB at first and 256 MB at most. Tables of the recordings stay below a floor, 8 MB for all eight. The next render reuses everything above it, so finish one before the next begins. A render that traps fails without a second try, and the next one gets a new instance. |
| tools/audio-wasm/kernels.wat | src/audio/fourier.ts. Spectral effects, sample preparation and frozen-window conversion call fft, long rooms call mac, Opal calls advance. MISTBANK calls mistLate for the Music feedback network and spread for Buildup. SPACEDUB calls six for the phaser. | The host imports fixed memory. Share FFT scratch only across synchronous transforms in the same scope. Keep room history and each voice's phase separate. Each room stage owns rate-sized rings and the phaser uses one private page. The selected module is required. Report failure and stop the affected operation when SIMD, compilation or module transfer fails. |
| [tools/dither-wasm/kernel.wat](../dither-wasm/README.md) | examples/mixer/dither.ts. The shared Song and Four WAV worker calls channel once per channel and block. | Eleven private 64 KiB pages. Reuse within one job. |
| [tools/buffer-wasm/kernel.wat](../buffer-wasm/README.md) | WaterfallMusic buffering.ts. The transport, strip gates, Constellation rack and live previews call edit, handover, pack, gate, plan, reserve and preview. | Required WebAssembly. The page awaits compilation and instantiation. Failure keeps Reload visible. Fixed imported memory starts at 64 KiB per planner. Larger plans replace the workspace before use. |
| tools/cassette-wasm/packet4.wat and packet8.wat | src/audio/cassette-block.ts prepares both qualities. src/audio/cassette.ts calls run on 1 to 128 stereo frames. | One fixed 64 KiB page per active kernel. Only immutable programs and design tables are shared. |
| tools/eq-wasm/kernel.wat | src/audio/dynamic-eq.ts. WaterfallMusic and SDK moving bands call run once per band per block of up to 128 frames. | Two fixed 64 KiB pages per worklet scope. Each band retains its own filter history in JavaScript. |
| tools/mic-wasm/kernel.wat | src/audio/field/block.ts. Studio microphones call run for a full 128-frame block. | One private 64 KiB page per instance. JavaScript and the kernel see the same filter state. Head shadow, removal fades and other block lengths take the JavaScript path. |
| tools/peak-wasm/generate.mjs | examples/mixer/waterfallmusic/four-engine.ts. Four calls run on stereo samples ahead of the linked true-peak limiter. | One fixed page per detector. Before committing gain, check both peak arrays for complete, finite writes at least as large as the driven pair. |
| tools/tape-wasm/kernel.wat | examples/mixer/waterfallmusic/devices/tape.ts. Decode one embedded mono take at a time. | Ten fixed pages. Check input and output bounds before decoding. |
| tools/tube-wasm/generate.mjs | examples/mixer/waterfallmusic/guitar/tubes.ts. Amp calls cascade or triode, Pedal calls triode, for blocks of any length. | One 64 KiB page for all devices. The host puts a circuit in before each block and takes its state out after it. |
| tools/vintage-wasm/kernel.wat | src/audio/vintage-block.ts. EQ+ can use process on clean four-section stereo cascades, up to 128 frames per call. | One fixed page per processor. Current and incoming plans hold separate histories. Check the scalar reference on both sides of every crossfade. The circuit, matrix and other section counts use the existing processor. |
| tools/warp-wasm/kernel.wat | examples/mixer/waterfallmusic/devices/warp-simd.ts. One Wave and Drumwelt call score through the same Warp reader. | One private 64 KiB page. Consume results synchronously before reusing the scratch. |

Run `node --test tests/sdk-music-export-files.test.mjs` for WAV parity and worker recovery.

The shared memory in render-pauses.ts carries offline scheduling data. It has no executable DSP module.

## MISTBANK and SPACEDUB

Run `node tests/room-wasm-browser.mjs` with Chrome installed or set `CHROME_PATH` to the Chromium executable. The offline test loads the actual stereo inserts, counts accelerated calls, injects a refused clone and interrupts a stereo frame. It checks silence from the failed block, rejection of incomplete audio and isolation of the other inserts. It requires no audio device.

Run `node tools/audio-wasm/check-room-recovery.mjs` with the same WABT installation to force mid-frame failures at each of six writes along every feedback path. It assembles a temporary instrumented module, interrupts both kinds of ring wrap during a size edit, and checks that the failed instance stops without replay. A healthy sibling and a fresh instance must produce the reference signal and identical histories after another full trip around the longer ring. It leaves the embedded program alone.

The production strips require their compiled module at construction. Direct numerical tests can build an independent scalar reference. No failed processor switches engines. A live rack replacement waits for the new instance before crossfading. A rejected replacement leaves the previous rack playing. An existing insert that traps discards both channels of the affected quantum and reports the failure. Bypass or remove the effect to change the route explicitly. A new activation requires a fresh instance. For offline export the render barrier waits for each terminal report before releasing PCM.

Both strips share the existing Fourier loader. Only the immutable program crosses the worklet boundary. It is separate from preset data and subsequent control messages. The Music tail keeps eight independent feedback paths in fixed memory. Buildup uses four stereo delay rings. The phaser stores its six stereo states in a separate page. Check the memory maps in `tools/audio-wasm/kernels.wat` alongside `src/audio/mistbank-room.ts` and `src/sim/space-echo.ts` when changing the layouts.

## Measuring Equalizer

Run `node tools/vintage-wasm/bench.mjs` to check the EQ+ stereo cascade in the generated worklet. The script counts actual SIMD calls, checks PCM on curve switches and compares 48 kHz medians for clean sections, edits and the existing 2× and 4× circuits. The latter are controls for the unaccelerated path.

Run `node tools/audio-wasm/bench-eq.mjs` with the release modules. A run that withholds a required module is a failure test. Compare PCM checksums before comparing medians. To measure another revision, run the same script by absolute path from the other checkout. It measures the generated processor with stereo blocks of 128 samples at 48 kHz in Node. The spectral case measures the spectral processor alone. Graph creation, rendering of other devices, browser scheduling, metering and speakers are outside the timer.

Setup includes plan design and worklet preparation. The first case of each kind pays for module loading. First call and slowest warmed call are wall times. The latter uses a separate pass over the same inputs and includes scheduling interruptions. Main-thread timings cover the EQ spectrum, automation plans and steep filter tables separately. Their checksums sample the last result of each batch.

Run `node --test --test-concurrency=1 tests/audio-wasm.test.mjs tests/dynamic-eq.test.mjs tests/spectral-eq.test.mjs tests/moving-path.test.mjs` to check the generated worklets, edits, transfers and explicit rejection.

## Changing a kernel

1. Name the host, reference implementation and owner of the source. Extend the inventory for any new module. Keep a single generator per binary. Document units, buffer regions, lane order, numerical precision, tails and state lifetime in the readable source.
2. Run that module's generate.mjs once to refresh its embedded bytes, then run both checks above. Commit the source, generator changes, host bytes and tests together. Compare live edits, resets, silence, interrupted renders and state isolation against the reference.
3. Report cold setup, steady processing and worst block time separately. Test first use during playback and export. Withhold the module separately and verify the failure path. A faster mean can hide a missed audio deadline. Record sample rate, block size, hardware, browser, graph and concurrent UI load.
4. Compare the same busy project with both mixers, LFO Studio and the SPECTRASCOPE background open. Record UI frame delays separately from audio deadline misses and machine memory pressure. Keep loading, validation and unbounded allocation out of the sample loop.

## Device startup and recovery

### Release requirements

Use fixed 128-bit SIMD where profiling and equivalence tests justify it. A device that needs a Wasm program must use that program. Decline the operation and show the cause if compilation, transfer, instantiation, startup or processing fails. Preserve the song, unrelated channels and the chosen mix. Never change implementation, quality, preset or routing to hide the error. Explicit bypass is a user action. Reference implementations for tests and intentional scalar processing of other algorithms are separate from runtime recovery.

The SDK `audio/kernel` cache holds up to 16 programs per realm. Concurrent async requests share a promise. A synchronous first use can overtake warmup and settle all waiters. A timeout rejects that request. Late results cannot replace the choice. A failed compile remains cached until explicit reset or reload. Subscribe with `onAudioKernelFailure` before opening a device. A successful constructor alone cannot prove readiness. Require a ready message before admitting audio and an ordered final acknowledgement for every offline processor. A [processor error](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletNode/processorerror_event) silences the node permanently.

Keep the release open until all legacy processors have been checked for both acknowledgements, the offline app works under its own origin rules and the full hosted apps pass policy tests. The focused probe below tests the programs and transport, without rendering a song or certifying the full UI.

### Browser and policy checks, 1 January 2027

[Fixed SIMD support](https://caniuse.com/wasm-simd) starts at Chrome and Edge 91, Firefox 89, Safari and iOS Safari 16.4. The usage snapshot was 96.75% for fixed SIMD and 78.74% for [relaxed SIMD](https://caniuse.com/wf-wasm-simd-relaxed). These global estimates do not measure our audience. Keep relaxed SIMD out of reproducible DSP. For example, [relaxed multiply-add](https://webassembly.github.io/spec/core/exec/numerics.html#op-frelaxed-madd) can round differently across implementations. Test the actual embedded programs.

A policy that restricts script execution through `script-src` or its inherited `default-src` can block compiling Wasm bytes. SIMD requires no extra CSP token. Use [`'wasm-unsafe-eval'`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src) in the effective script policy. Keep general string evaluation disabled. An additional policy cannot loosen an existing enforced one. See [CSP compilation checks](https://www.w3.org/TR/CSP3/#can-compile-wasm-bytes) and [directive selection](https://www.w3.org/TR/CSP3/#directive-effective-directive).

Worker creation uses `worker-src`. AudioWorklet script loading uses `script-src-elem` with fallback to `script-src`. The current hosted loader uses blob URLs. File builds with null origin use data URLs. Review those separately. Prefer same-origin script files and hashes or nonces for embedded boot code. A self-only policy would block existing inline startup and blob worklets. Inspect report-only results first, then test with an enforced policy. An ordinary CompileError does not establish a policy violation.

On 1 January the 1.30.0 pages at thewaterfall.co/ and /examples/waterfallmusic/ returned HTTP 200 with no CSP header or CSP meta element. No hosting changes were made. Recheck responses after any proxy, hosting or embedding change.

The local probe runs a same-origin external script in Chromium. An independent Firefox ESR run used the same probe body. Chromium 156 and Firefox ESR 153.9 gave these results on Linux.

| Enforced change | Page | Worker | AudioWorklet |
| --- | --- | --- | --- |
| Permit Wasm and the two blob destinations | 11 | 11 | 11 |
| Remove Wasm compilation permission | 0, CompileError | Started, no programs | Skipped |
| Block worker creation | 11 | Blocked | 11 |
| Remove blob script permission | 11 | 11 | AbortError |

Counts represent instantiated programs with expected function exports and arity. Both browsers reported the Wasm and worker denials. Only Firefox sent the page a violation event for the denied worklet. Handle the rejected promise directly. Safari and iOS need real-device checks.

Tape uses the same code on the Master, individual strips and the two returns. Its selected cassette starts with one private kernel. Switching to a cassette or changing recording quality sends a preparation hint. The scheduled Machine and ShellRate values determine when it takes over. If the hint arrives too late the audio callback still has to build the new kernel. Include that case in first-switch timing. Reels and embedded echo recorders avoid the long cassette print-through buffers.

An active deck owns one pair of 6.61-second print-through rings across quality changes, about 2.54 MB at 48 kHz. A new recording starts with zero valid samples. The two interpolation reads reject stale data independently. The shared sinc, contact basis and halfband tables never store signal history. The 4× and 8× filters delay the nonlinear residual by 20 and 36 frames respectively. Both paths retain the 512-frame nominal cassette alignment. If the monitor stays on Source during a quality switch, the replacement inherits the aligned dry delay and fade at activation. It starts with fresh magnetic and wet histories. The insert sends a correction to its dry path, while a return sends the wet signal.

The SDK audio/render entry counts each active or retiring Tape, Glue, mastering EQ and moving EQ worklet separately. A silent connection keeps a disconnected stem processing. The transport and DSP Lab wait for the last port report before taking PCM. A processor failure rejects the render, and a missing final report times out after two seconds. The original EQ completion functions remain available.

## Focused integration checks

Use the repository test scheduler for the full run. Run these focused groups serially when a test slot is available.

~~~sh
node --test --test-concurrency=1 tests/audio-wasm.test.mjs tests/field-studio.test.mjs tests/sdk-eq.test.mjs tests/sdk-studio.test.mjs
node --test --test-concurrency=1 tests/cassette.test.mjs tests/cassette-magnet.test.mjs tests/cassette-preparation.test.mjs tests/tape.test.mjs tests/tape-service.test.mjs
node --test --test-concurrency=1 tests/moving-path.test.mjs tests/sdk-music-render-completion.test.mjs tests/sdk-music-export.test.mjs tests/sdk-music-dsp-lab.test.mjs
node --test --test-concurrency=1 tests/sdk-music-edit-worker.test.mjs tests/sdk-music-running-edit.test.mjs tests/sdk-music-scheduler.test.mjs tests/sdk-music-elements.test.mjs
node --test --test-concurrency=1 tests/sdk-music-four.test.mjs tests/audio-peak.test.mjs
~~~

The WF-33 edit worker is embedded in the Music page alongside the Four worklet. Only eligible live edits to a static part use it. The transport owns the clock, checks the current part again and commits the replacement in the normal gap between attacks. There is at most one outstanding request. Edits exceeding 64 seconds or 8,192 attacks, timed expression, selected bars, dynamic patches, insert chains and gated routes stay on the full local path. Validate a late reply after Stop and Undo. Compare the resulting channels to the synchronous receiver including the release.
