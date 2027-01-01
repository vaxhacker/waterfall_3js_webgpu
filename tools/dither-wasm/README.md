# WAV dither and quantization

The same WaterfallMusic export window renders a Song or a Four tape to a floating-point stereo buffer. An optional peak scan precedes the final conversion. The shared worker owns WAV encoding. Recording, edits, mixing, tape processing and playback stay in their existing format. A float WAV bypasses the integer processor.

## Build and boundary

The only build input for the binary is kernel.wat. The repository ships the compiled bytes in the Music SDK’s dither.ts so both installed and standalone builds run offline. From the repository root with WABT 1.0.39 on PATH or WAT2WASM pointing to wat2wasm, run the following.

    node tools/dither-wasm/generate.mjs --check
    node --test tests/sdk-music-export-files.test.mjs

Omit --check to regenerate. No compiler is required for a normal build.

The first asynchronous integer job compiles the scalar module once per realm. The host [shares the compiled module with the worker](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/Module) on the first encoding block. Each job instantiates private memory. A rejected compilation or instantiation selects the JavaScript implementation. A worker or module transfer failure falls back to local blocks with yields between them. The synchronous SDK writer always uses the same JavaScript reference. There is no work on the audio callback, no SIMD requirement, no shared memory and no additional fetch.

The module exports memory and channel. The latter consumes frame count, side, stereo byte stride, normalization divisor, first draw index, quantizer scale, padding shift, method, two feedback taps, color, gain, zero hold and stream seed. One call encodes one channel of at most 65,536 frames. f32 input is promoted to f64 before scaling. Arithmetic order and half-up ties match JavaScript. The output flags report overload, nonzero PCM, left and right input presence, silence suppression and code saturation.

| Offset | Contents |
| --- | --- |
| 0 | Float32 channel scratch reused for right after left |
| 0x40000 | Up to 393,216 interleaved little-endian PCM bytes |
| 0xa0000 | Two records of four Float64 values for error history, previous random triangle and consecutive zero count |

Eleven 64 KiB pages suffice. The worker receives only copies of the two channel slices. The host commits output and both channel histories together on success. The index for every noise draw depends on stream, absolute frame and channel. A failed block can start again from the last committed state. Never split a shaped stream into concurrent blocks without transferring the exact boundary state.

The kernel reports a single reset bit for both invalid samples and gated silence. For channels with that bit set, the host checks the input against the previous zero count to distinguish the two events. Non-finite samples become zero and set `invalid`. Only actual silence suppression sets `blacked`. A worker that cannot deserialize a block returns a null reply to request a local retry.

Saved settings use `readDither` to recover from obsolete method names. Direct SDK calls reject unknown methods. Give simultaneous, aligned outputs different `seed` values if they will be mixed later. Independent exports of the same master use a repeatable sequence by default.

## DSP

The nominal triangular noise is the difference of two independent uniform draws, with a range of two quantizer steps peak to peak. In the ideal unshaped, unclipped case total error power is 0.25 step². Rectangular noise uses one draw centered on zero and trades lower average noise for signal-dependent variance. See [Wannamaker et al., A Theory of Nonsubtractive Dither](https://www.robertwannamaker.com/writings/ieee.pdf) and [Lipshitz, Wannamaker and Vanderkooy, Quantization and Dither](https://hajim.rochester.edu/ece/sites/zduan/teaching/ece472/reading/Lipshitz_1992.pdf).

For triangular mode let t be the current triangle. Color adds 0.5 times the previous triangle for Low or subtracts it for High. Flat leaves t unchanged. Level multiplies the result by 1/√2, 1, or 2. Low is an experimental choice that can bias small signals. Optimum is the general setting. High uses an integer multiplier to preserve the zeros of the triangular characteristic function. Avoid combining excessive high-frequency emphasis and high noise levels.

For input x in effective quantizer steps, compute w = x − a·e1 + b·e2. Round w plus dither to q. Shift the history and store e1 = q − w, so shaping includes the added noise. Discard history on invalid samples, saturation and suppressed silence. The noise transfer is 1 − a·z⁻¹ + b·z⁻². These are original filters.

- Tilt A, B and C use a = 0.40, 0.65 and 0.85 with b = 0.
- Focus A, B and C use r = 0.40, 0.62 and 0.84, b = r² and a = 4b·cos(2π·3500/rate)/(1+b). Minimizing the squared magnitude as a quadratic in cos(ω) places the minimum at 3.5 kHz for every supported rate.
- Shaping starts at 44.1 kHz. Frequency emphasis increases upper-band energy. Use flat triangular for routine work.

Custom normalization leaves the worst-case error bound plus one positive rail step free. Clip peaks permits saturation without wrapping. With Clip peaks off, either source overload or saturation rejects the file. The comparison methods round to nearest or truncate toward zero with no noise or feedback. A lower precision uses one quantization followed by a left shift. [WAVEFORMATEXTENSIBLE](https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/ksmedia/ns-ksmedia-waveformatextensible) reports valid bits for four padding bits. A full unused byte or more uses ordinary signed PCM with zero low bits because some decoders infer the byte width from valid bits. The file always has the selected 16- or 24-bit container.

[PSP X-Dither pp. 5–6](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20X-Dither%20Operation%20Manual.pdf#page=5) describes separate shaping and dither controls. [Live 12 §§5.1.3.2–3](https://www.ableton.com/en/live-manual/12/managing-files-and-sets/) recommends triangular dither as a default and saving dither for the last conversion. The implementations here make no claim of matching proprietary shaping curves.
