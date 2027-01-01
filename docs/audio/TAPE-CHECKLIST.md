# Tape service checklist

Start with [Tape service](TAPE-SERVICE.md) for setup, signal flow, measured values, limits and reproduction steps. Checked items have code or measurement evidence. The listening tests require separate evidence.

## Existing scenes and performance

- [x] Preserve original settings, playback hashes, bypass, saved links, presets and modulation. See `tests/tape.test.mjs` and `tests/strip-migration.test.mjs`.
- [x] Keep new addresses at the end. The comparison against the 1.20 integration through #647 found zero moved or changed values across 16,456 earlier defaults and 16,276 controls. The 30 tape and six echo controls add 1,188 entries across 33 strips.
- [x] Rehearse the settings merge on the 1.21 integration candidate. Register Tape after RIPTIDE and MISTBANK in `studio-additions.ts`. The settings overlay preserved all 18,766 defaults and 18,586 controls and raised the totals to 19,954 and 19,774 respectively.
- [x] Provide aligned 2×, 4× and 8× processing. Test impulse delay, rate changes and folded harmonics at 44.1 and 48 kHz in `tests/tape-service.test.mjs`.
- [x] Measure the strongest in-band spur across eight tones and time one and three active decks in `tests/tape-bench.mjs`. Keep Economy as default and warn about high live CPU demand.
- [x] Exercise the optional CPU budget check with three reference decks at 4×. Test large simultaneous control changes with odd block lengths at 8, 44.1, 56, 96 and 192 kHz.
- [x] Keep reusable DSP in `packages/waterfall-core/src/audio/tape-*.ts` independent of the simulator, UI and renderer. Check the import boundary in `tests/audio-boundary.test.mjs`.
- [x] Run the [complete deck and analyzer](../../packages/waterfall-core/src/audio/README.md#reuse-the-tape-deck) in isolation. Test independent stream state and identical output from fixed and switchable banks at each quality. Compare the processor before and after extraction at 44.1, 48 and 96 kHz in wet and insert modes. All 66 stereo renders across 11 presets matched sample for sample.

## Tape and transport

- [x] Separate strip noise seeds with deterministic recall. Test idle gating, continuous noise, signal-dependent asperity, stereo isolation and low-pass crosstalk.
- [x] Model write gap, replay gap, head lift, coating thickness, track width and azimuth. Test speed dependence and channel reversal.
- [x] Offer matched or independent Flat, IEC 7½, IEC 15, NAB and AES 30 equalization plus additional pre-emphasis.
- [x] Fit one 15 IPS SM911 reference to published levels. Check flux, bias drop, 1 kHz maximum output, 10 kHz saturation, third harmonic, THD and A-weighted noise.
- [x] Measure phase, low-level response, intermodulation and burst recovery. Document where the fit stops and the dynamic coating models differ.
- [x] Add clean record gain, linked trim, circuit headroom, soft clip, tape lift and adjustable meter reference.
- [x] Separate encoder and decoder. Exercise four-band, high-band, sliding treble and two broadband voicings, paired and unpaired.
- [x] Link edits across source, Master and return decks. Keep explicit scene assignments, sends, modulation, mix and trim local. Check the shared panel, program and bypass mapping on all 33 strips in `tests/tape.test.mjs`.
- [x] Give SPACEDUB independently spaced heads in inches or milliseconds alongside the existing clock. Verify first arrivals at two speeds and reversed head order.
- [x] Provide manual and triggered through-zero flange, polarity reversal, variable offset and sweep time. Check cancellation and opposite throws.

## Interface and validation

- [x] Expose Alignment, Heads, Noise and Flange. Check each field on Master, a source and both returns. Compile the production-style minified panel and test Explorer choices.
- [x] Run two-level response measurements, a field trace, THD and H3 off the audio thread. Test generated worklet and worker code against the offline path.
- [x] Check all four panels in muted Chrome at 238, 278, 390, 448 and 920 px with `tests/tape-service-panel.mjs`. Inspect 340 and 900 px captures and verify both plots, Throw and the SPACEDUB arrival times.
- [x] Prepare the offline randomized listening test. Verify known offsets, dry-input rendering, level correction and anonymous files on synthetic inputs with `tests/tape-listen.mjs`.
- [ ] Capture a real recorder at multiple levels and render two WaterfallSim settings using the same source. Record provenance, settings, speed, batch and alignment. Reserve held-out examples.
- [ ] Score closeness to the recorder and preference separately for quiet tails after splashes, sharp hits, sustained tones, bass and a complete mix. Keep the answer key hidden until scoring is complete.
- [ ] Confirm address order on the final integrated tree, run the full release suites and measure real-time delivery on an audio device.
