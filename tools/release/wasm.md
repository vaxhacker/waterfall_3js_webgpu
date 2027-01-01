# Audio WebAssembly release checks

Run these from the repository root. The first checks the inline modules with Node alone. The second also reassembles the text sources with WABT 1.0.39 and compares the result with the player. Put wat2wasm on PATH or set WAT2WASM to its executable. Neither command updates the sources.

```sh
node tools/release/wasm.mjs
node tools/release/wasm.mjs --check-source
node --test --test-concurrency=1 tests/audio-wasm.test.mjs tests/audio-tape.test.mjs tests/audio-peak.test.mjs tests/audio-attack.test.mjs tests/field-studio.test.mjs tests/guitar-tubes.test.mjs tests/sdk-music-warp-simd.test.mjs
```

The inventory checks import and export names, function arity and fixed scratch pages. The audio tests cover numerical behavior and fallback. Confirm real-time behavior separately in the hosted and offline apps. No compiler or network fetch belongs in the player.

| Source | Entry point and consumers | Memory and fallback |
| --- | --- | --- |
| tools/audio-wasm/kernels.wat | src/audio/fourier.ts. Spectral effects, sample preparation and frozen-window conversion call fft, long rooms call mac, Opal calls advance. | The host imports fixed memory. Share FFT scratch only across synchronous transforms in the same scope. Keep room history and each voice's phase separate. Use the JavaScript implementation when SIMD, compilation or module transfer fails. |
| [tools/dither-wasm/kernel.wat](../dither-wasm/README.md) | examples/mixer/dither.ts. The shared Song and Four WAV worker calls channel once per channel and block. | Eleven private 64 KiB pages. Reuse within one job. JavaScript resumes at the last completed block if needed. |
| tools/mic-wasm/kernel.wat | src/audio/field/block.ts. Studio microphones call run for a full 128-frame block. | One private 64 KiB page per instance. JavaScript and the kernel see the same filter state. Head shadow, removal fades and other block lengths take the JavaScript path. |
| tools/peak-wasm/generate.mjs | examples/mixer/waterfallmusic/four-engine.ts. Four calls run on stereo samples ahead of the linked true-peak limiter. | One fixed page per detector. Keep both channel histories when switching back to the scalar filters after a trap. |
| tools/tape-wasm/kernel.wat | examples/mixer/waterfallmusic/devices/tape.ts. Decode one embedded mono take at a time. | Ten fixed pages. Check input and output bounds before decoding. Use the JavaScript reader if the module is unavailable. |
| tools/tube-wasm/generate.mjs | examples/mixer/waterfallmusic/guitar/tubes.ts. Amp calls cascade or triode, Pedal calls triode, for blocks of any length. | One 64 KiB page for all devices. The host puts a circuit in before each block and takes its state out after it. A device keeps the solver it started with. JavaScript plays until the module is ready, where SIMD is missing, and for a rig with the same signal on both sides. |
| tools/warp-wasm/kernel.wat | examples/mixer/waterfallmusic/devices/warp-simd.ts. One Wave and Drumwelt call score through the same Warp reader. | One private 64 KiB page. Consume results synchronously before reusing the scratch. The scalar reader handles unsupported searches, odd tails and the first notes while compilation is pending. |

Run `node --test tests/sdk-music-export-files.test.mjs` for WAV parity and worker recovery.

The shared memory in render-pauses.ts carries offline scheduling data. It has no executable DSP module.

## Changing a kernel

1. Name the host, reference implementation and owner of the source. Extend the inventory for any new module. Keep a single generator per binary. Document units, buffer regions, lane order, numerical precision, tails and state lifetime in the readable source.
2. Run that module's generate.mjs once to refresh its embedded bytes, then run both checks above. Commit the source, generator changes, host bytes and tests together. Compare live edits, resets, silence, interrupted renders and state isolation against the reference.
3. Report cold setup, steady processing and worst block time separately. Test the first switch during playback and export with and without acceleration. A faster mean can hide a missed audio deadline. Record sample rate, block size, hardware, browser, graph and concurrent UI load.
4. Compare the same busy project with both mixers, LFO Studio and the SPECTRASCOPE background open. Record UI frame delays separately from audio deadline misses and machine memory pressure. Keep loading, validation and unbounded allocation out of the sample loop.
