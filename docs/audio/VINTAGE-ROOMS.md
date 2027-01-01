# Vintage spaces

Open **Reverb** on a strip, on Master or on Return B. Pick one of the four presets and press **Apply**. On a strip start with Reverb mix around 20%. On Return B raise the Room send on the playing strip. For the first comparison keep Early, Tail extension and Area blend at zero.

| Preset | Try it with | Listen for | First change |
| --- | --- | --- | --- |
| Hall at dusk | Wind and slow chords | The walls arrive before the wash. A sustained note moves slightly. | Turn Motion to zero to steady the pitch. |
| Steel mist | Drops, chimes and upper bells | A quick bright return over a much darker low ring | Raise Darkness to move the spray behind the source. |
| Spring runoff | Plucks or sparse offbeats | One hit breaks into three dispersing runs. | Push Grid, then select the other valve with the same input. |
| Flash flood | Transient drums and impacts | A short cluster forms and stops after each hit. | Turn Motion up to swell into the cutoff. |

## Routing

The high-pass, pre-delay, stereo offset, wander and cutoff feed both the impulse and the live tank. The optional [valve send](VALVES.md) colors only the tank. Its two channels maintain independent charge. The tank stays wet. Its onset includes the valve bank's fixed filter delay, even with Valve off. The dry route incurs no extra delay. The Master insert uses the mixer’s gain compensation around the tank to keep drive stable.

**Tank blend** uses a sine/cosine crossfade with the selected impulse. At 50% both gains are about 0.707. At 100% the impulse can retire. Room size stretches the impulse. Tank decay shapes the live response. Select **Impulse** or set Tank blend to zero for the original path. Saved scenes with no tank controls start in Impulse.

**Area blend** brings in geometry separately. At 100% only the scene is heard. Early reflections stay independent of the tank. Diffusion, width and the existing tail extension are downstream. A long extension can continue past a gate or short spring. Mix or send level controls how much comes back to the listener.

The display combines the [impulse thumbnail](REVERB-STUDY.md), a nominal tank guide, active scene taps and the tail guide. Damping, input spectrum and the external tail affect the measured decay. These guides describe the settings. They do not sample the audio output.

## Inside the tank

- **Clock hall** runs through the [common variable clock](../../packages/waterfall-core/src/audio/variable-clock.ts) at up to 24 kHz. Eight early reflections feed the output alongside an eight-line feedback network with a normalized Walsh–Hadamard matrix, frequency-dependent loss and fractional motion. Delay memory uses a 14-bit signed mantissa with a shared exponent per block of 32 frames. A large transient can raise the exponent early.
- **Steel plate** calculates the low eigenfrequencies of a simply supported 1.92 × 1.14 m sheet, 0.58 mm thick, under 4,800 N/m edge tension. Driver and two pickup positions set the signs and amplitudes. The 331 modes from 78 to 390 Hz run at 4 kHz. Pickup velocities join a dense, dispersive feedback network at the host rate. This hybrid uses a model for the upper spectrum. It omits the frame, suspension and moving damper.
- **Three springs** uses two inversion polarities, three coil spacings, 39, 47 and 55 stretched allpass stages and three lossy recirculating paths. The drive and pickup responses limit bandwidth. It approximates dispersion in a spring, with no cabinet or physical shock input.
- **Gated bloom** builds 96 sign-weighted reflections per side and scatters them through two nine-tap diffusers. Each input makes a new cluster. Length changes fade between fixed taps. The guide shows the main cluster duration in seconds, 0.055 + 0.072 × Tank decay. The lead and diffusers add about 9 ms before filter ringing and any downstream tail. Motion moves the attack. There is no level threshold to miss a quiet hit.

The algorithms use original tuning and component assumptions, with no calibration to a particular hardware unit. Only the selected live engine runs in steady state. When you switch models in WaterfallMusic, the outgoing tank fades its input to zero over 4 ms after the valve filters. That valve pair can then stop processing. Stored echoes continue through the full 200 ms output fade. WaterfallSim keeps feeding the outgoing tank for the whole fade.

Two tanks can sound at once. With both in use, the latest choice starts when the older tank closes. In WaterfallMusic, switching to **Impulse** or turning Tank blend down to zero can leave just the fading tank. You can then bring in a new tank immediately, even for a cue shorter than 200 ms. During export, a tank change between song updates leaves the impulse size alone. The next song update waits for any new response it requests.

If worklets are unavailable or a processor fails, Reverb plays the selected impulse. The next scene can retry.

## Checking the plate by ear

Try a low chime, then a hiss at the same level. With the plate at six seconds, Darkness at 35% and Motion at 32%, the chime should still ring after the high splash fades. A 48 kHz impulse through the isolated tank gave decay estimates of 5.74 s at 125 Hz, 5.29 s at 250 Hz and 1.89 s at 2 kHz. These are fits to the −5 to −35 dB portion of the integrated stereo energy in each analysis band. The room controls, scene reflections, live input and tail extension can change the result at the output.

## Checks

`tests/vintage-room.test.mjs` exercises the models at six sample rates, block boundaries, early arrival, damping, silence and late edits. It drives a manual audio clock through loading, cancellation, failure and retirement. `tests/reverb-insert-render.mjs` compares the two ears of a real insert against the fixed return, checks the blended signal and exercises Master drive. `tests/return-chains.test.mjs` verifies the settings and modulation in scene files, links and A/B slots.

`tests/tank-overlap.test.mjs` counts valve calls in the generated processor and checks the input fade and spring tail. It runs with `node --test tests/reverb-tail.test.mjs` and needs no timing threshold.

For a timing comparison, use Node 24 on the same quiet CPU for both runs. Set `BENCH` to the absolute path of `tests/vintage-room-bench.mjs`. Run the first command from the baseline checkout and the second from the new checkout. Use `--legacy` on the first command only for a baseline that predates the retire message.

```sh
node --single-threaded "$BENCH" --legacy > "$TMPDIR/rooms-before.json"
node --single-threaded "$BENCH" --baseline "$TMPDIR/rooms-before.json" --ratio 1.15
```

The benchmark measures one, two and four independent stereo returns with Valve on and off, both in Spring runoff and during a switch to Steel mist. It alternates the order of the return counts over six passes. Each reading covers 128 frames at 48 kHz across all active processors. The comparison fails if either mean or 95th percentile thread CPU time rises by more than 15% in any case. The report also shows the 99th percentile and maximum. CPU accounting can round short calls to whole milliseconds.

Use `--budget-us 2667` to compare the mean and 95th percentile with the whole callback interval. A browser needs part of that interval for the rest of the graph. The benchmark excludes node setup, message delivery and graph mixing.
