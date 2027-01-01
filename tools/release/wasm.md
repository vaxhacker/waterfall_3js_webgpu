# Audio WebAssembly release checks

Run these from the repository root. The first checks the inline modules with Node alone. The second also reassembles the text sources with WABT 1.0.39 and compares the result with the player. Put wat2wasm on PATH or set WAT2WASM to its executable. Neither command updates the sources.

```sh
node tools/release/wasm.mjs
node tools/release/wasm.mjs --check-source
node --test --test-concurrency=1 tests/audio-wasm.test.mjs tests/room-wasm.test.mjs tests/room-wasm-host.test.mjs tests/multitap-steady.test.mjs tests/cassette-magnet.test.mjs tests/cassette-preparation.test.mjs tests/audio-tape.test.mjs tests/audio-peak.test.mjs tests/audio-attack.test.mjs tests/field-studio.test.mjs tests/guitar-tubes.test.mjs tests/sdk-music-warp-simd.test.mjs
```

The inventory checks import and export names, function arity and fixed scratch pages. The audio tests cover numerical behavior and failure handling. Confirm real-time behavior separately in the hosted and offline apps. No compiler or network fetch belongs in the player.

| Source | Entry point and consumers | Memory and failure handling |
| --- | --- | --- |
| tools/audio-wasm/kernels.wat | src/audio/fourier.ts. Spectral effects, sample preparation and frozen-window conversion call fft, long rooms call mac, Opal calls advance. MISTBANK calls mistLate for the Music feedback network and spread for Buildup. SPACEDUB calls six for the phaser. | The host imports fixed memory. Share FFT scratch only across synchronous transforms in the same scope. Keep room history and each voice's phase separate. Each room stage owns rate-sized rings and the phaser uses one private page. The selected module is required. Report failure and stop the affected operation when SIMD, compilation or module transfer fails. |
| [tools/dither-wasm/kernel.wat](../dither-wasm/README.md) | examples/mixer/dither.ts. The shared Song and Four WAV worker calls channel once per channel and block. | Eleven private 64 KiB pages. Reuse within one job. JavaScript resumes at the last completed block if needed. |
| tools/cassette-wasm/packet4.wat and packet8.wat | src/audio/cassette-block.ts prepares both qualities. src/audio/cassette.ts calls run on 1 to 128 stereo frames. | One fixed 64 KiB page per active kernel. Only immutable programs and design tables are shared. A trap, incomplete write or invalid residual after the checkpoint replays the encoded fields from the saved history in JavaScript. |
| tools/eq-wasm/kernel.wat | src/audio/dynamic-eq.ts. WaterfallMusic and SDK moving bands call run once per band per block of up to 128 frames. | Two fixed 64 KiB pages per worklet scope. Each band retains its own filter history in JavaScript. The scalar shaper handles curve transitions, unavailable SIMD, blocked compilation or transfer and traps before output is committed. |
| tools/mic-wasm/kernel.wat | src/audio/field/block.ts. Studio microphones call run for a full 128-frame block. | One private 64 KiB page per instance. JavaScript and the kernel see the same filter state. Head shadow, removal fades and other block lengths take the JavaScript path. |
| tools/peak-wasm/generate.mjs | examples/mixer/waterfallmusic/four-engine.ts. Four calls run on stereo samples ahead of the linked true-peak limiter. | One fixed page per detector. Before committing gain, check both peak arrays for complete, finite writes at least as large as the driven pair. On failure or trap, restore both scalar histories from the last 64 successful frames. |
| tools/tape-wasm/kernel.wat | examples/mixer/waterfallmusic/devices/tape.ts. Decode one embedded mono take at a time. | Ten fixed pages. Check input and output bounds before decoding. Use the JavaScript reader if the module is unavailable. |
| tools/tube-wasm/generate.mjs | examples/mixer/waterfallmusic/guitar/tubes.ts. Amp calls cascade or triode, Pedal calls triode, for blocks of any length. | One 64 KiB page for all devices. The host puts a circuit in before each block and takes its state out after it. A device keeps the solver it started with. JavaScript plays until the module is ready, where SIMD is missing, and for a rig with the same signal on both sides. |
| tools/warp-wasm/kernel.wat | examples/mixer/waterfallmusic/devices/warp-simd.ts. One Wave and Drumwelt call score through the same Warp reader. | One private 64 KiB page. Consume results synchronously before reusing the scratch. The scalar reader handles unsupported searches, odd tails and the first notes while compilation is pending. |

Run `node --test tests/sdk-music-export-files.test.mjs` for WAV parity and worker recovery.

The shared memory in render-pauses.ts carries offline scheduling data. It has no executable DSP module.

## MISTBANK and SPACEDUB

Run `node tests/room-wasm-browser.mjs` with Chrome installed or set `CHROME_PATH` to the Chromium executable. The offline test loads the actual stereo inserts, counts accelerated calls, injects a refused clone and interrupts a stereo frame. It checks silence from the failed block, rejection of incomplete audio and isolation of the other inserts. It requires no audio device.

Run `node tools/audio-wasm/check-room-recovery.mjs` with the same WABT installation to force mid-frame failures at each of six writes along every feedback path. It assembles a temporary instrumented module, interrupts both kinds of ring wrap during a size edit, and checks that the failed instance stops without replay. A healthy sibling and a fresh instance must produce the reference signal and identical histories after another full trip around the longer ring. It leaves the embedded program alone.

The production strips require their compiled module at construction. Direct numerical tests can build an independent scalar reference. No failed processor switches engines. A live rack replacement waits for the new instance before crossfading. A rejected replacement leaves the previous rack playing. An existing insert that traps discards both channels of the affected quantum and reports the failure. Bypass or remove the effect to change the route explicitly. A new activation requires a fresh instance. For offline export the render barrier waits for each terminal report before releasing PCM.

Both strips share the existing Fourier loader. Only the immutable program crosses the worklet boundary. It is separate from preset data and subsequent control messages. The Music tail keeps eight independent feedback paths in fixed memory. Buildup uses four stereo delay rings. The phaser stores its six stereo states in a separate page. Check the memory maps in `tools/audio-wasm/kernels.wat` alongside `src/audio/mistbank-room.ts` and `src/sim/space-echo.ts` when changing the layouts.

## Measuring Equalizer

Run `node tools/audio-wasm/bench-eq.mjs` and repeat with `--js` to withhold modules. Compare PCM checksums before comparing medians. To measure another revision, run the same script by absolute path from the other checkout. It measures the generated processor with stereo blocks of 128 samples at 48 kHz in Node. The spectral case measures the spectral processor alone. Graph creation, rendering of other devices, browser scheduling, metering and speakers are outside the timer.

Setup includes plan design and worklet preparation. The first case of each kind pays for module loading. First call and slowest warmed call are wall times. The latter uses a separate pass over the same inputs and includes scheduling interruptions. Main-thread timings cover the EQ spectrum, automation plans and steep filter tables separately. Their checksums sample the last result of each batch.

Run `node --test --test-concurrency=1 tests/audio-wasm.test.mjs tests/dynamic-eq.test.mjs tests/spectral-eq.test.mjs tests/moving-path.test.mjs` to check the generated worklets, edits, transfers and fallback.

## Changing a kernel

1. Name the host, reference implementation and owner of the source. Extend the inventory for any new module. Keep a single generator per binary. Document units, buffer regions, lane order, numerical precision, tails and state lifetime in the readable source.
2. Run that module's generate.mjs once to refresh its embedded bytes, then run both checks above. Commit the source, generator changes, host bytes and tests together. Compare live edits, resets, silence, interrupted renders and state isolation against the reference.
3. Report cold setup, steady processing and worst block time separately. Test the first switch during playback and export with and without acceleration. A faster mean can hide a missed audio deadline. Record sample rate, block size, hardware, browser, graph and concurrent UI load.
4. Compare the same busy project with both mixers, LFO Studio and the SPECTRASCOPE background open. Record UI frame delays separately from audio deadline misses and machine memory pressure. Keep loading, validation and unbounded allocation out of the sample loop.

## Device startup and recovery

The SDK audio/kernel entry compiles each inline program once per host, with a cache of up to 16 programs. Worklet installation and preparation overlap. A 50 ms timer for Fourier and a 250 ms timer for other devices release waiting nodes to JavaScript. A later compile can serve a future node. A refused module transfer gets one retry with the original options. A processor that cannot start at all is still a real error.

Tape uses the same code on the Master, individual strips and the two returns. Its selected cassette starts with one private kernel. Switching to a cassette or changing recording quality sends a preparation hint. The scheduled Machine and ShellRate values determine when it takes over. If the hint arrives too late the audio callback still has to build the new kernel. Include that case in first-switch timing. Reels and embedded echo recorders avoid the long cassette print-through buffers.

An active deck owns one pair of 6.61-second print-through rings across quality changes, about 2.54 MB at 48 kHz. A new recording starts with zero valid samples. The two interpolation reads reject stale data independently. The shared sinc, contact basis and halfband tables never store signal history. The 4× and 8× filters delay the nonlinear residual by 20 and 36 frames respectively. Both paths retain the 512-frame nominal cassette alignment. If the monitor stays on Source during a quality switch, the replacement inherits the aligned dry delay and fade at activation. It starts with fresh magnetic and wet histories. The insert sends a correction to its dry path, while a return sends the wet signal.

The SDK audio/render entry counts each active or retiring Tape, Glue, mastering EQ and moving EQ worklet separately. A silent connection keeps a disconnected stem processing. The transport and DSP Lab wait for the last port report before taking PCM. A processor failure rejects the render, and a missing final report times out after two seconds. This check also applies when the device runs entirely in JavaScript. The original EQ completion functions remain available.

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
