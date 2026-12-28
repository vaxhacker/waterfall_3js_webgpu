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

- **Clock hall** runs through the [common variable clock](../../src/audio/variable-clock.ts) at up to 24 kHz. Eight early reflections feed the output alongside an eight-line feedback network with a normalized Walsh–Hadamard matrix, frequency-dependent loss and fractional motion. Delay memory uses a 14-bit signed mantissa with a shared exponent per block of 32 frames. A large transient can raise the exponent early.
- **Steel plate** calculates the low eigenfrequencies of a simply supported 1.92 × 1.14 m sheet, 0.58 mm thick, under 4,800 N/m edge tension. Driver and two pickup positions set the signs and amplitudes. The 331 modes from 78 to 390 Hz run at 4 kHz. Pickup velocities join a dense, dispersive feedback network at the host rate. This hybrid uses a model for the upper spectrum. It omits the frame, suspension and moving damper.
- **Three springs** uses two inversion polarities, three coil spacings, 39, 47 and 55 stretched allpass stages and three lossy recirculating paths. The drive and pickup responses limit bandwidth. It approximates dispersion in a spring, with no cabinet or physical shock input.
- **Gated bloom** builds 96 sign-weighted reflections per side and scatters them through two nine-tap diffusers. Each input makes a new cluster. Length changes fade between fixed taps. The guide shows the main cluster duration in seconds, 0.055 + 0.072 × Tank decay. The lead and diffusers add about 9 ms before filter ringing and any downstream tail. Motion moves the attack. There is no level threshold to miss a quiet hit.

The algorithms use original tuning and component assumptions, with no calibration to a particular hardware unit. Only the selected live engine runs in steady state. During an edit the earlier voice fades for 200 ms. Later requests coalesce while the two voices overlap. If worklets are unavailable or a processor fails, Reverb plays the selected impulse. The next scene can retry.

## Checking the plate by ear

Try a low chime, then a hiss at the same level. With the plate at six seconds, Darkness at 35% and Motion at 32%, the chime should still ring after the high splash fades. A 48 kHz impulse through the isolated tank gave decay estimates of 5.74 s at 125 Hz, 5.29 s at 250 Hz and 1.89 s at 2 kHz. These are fits to the −5 to −35 dB portion of the integrated stereo energy in each analysis band. The room controls, scene reflections, live input and tail extension can change the result at the output.

## Checks

`tests/vintage-room.test.mjs` exercises the models at six sample rates, block boundaries, early arrival, damping, silence and late edits. It drives a manual audio clock through loading, cancellation, failure and retirement. `tests/reverb-insert-render.mjs` compares the two ears of a real insert against the fixed return, checks the blended signal and exercises Master drive. `tests/return-chains.test.mjs` verifies the settings and modulation in scene files, links and A/B slots.
