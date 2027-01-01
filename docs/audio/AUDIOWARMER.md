# AUDIOWARMER

One big dial that makes a sound warm and thick. Open **Mixer**, select an instrument, a return or Master, then choose **Add effect → AUDIOWARMER**. It works alone or together with any other effect, in any order.

Turn up **Heat**. Loud parts are pressed together and grow rich in harmonics, while the loudness stays about the same. That way you hear the warmth and not just more level.

The left needle shows how hot the sound goes in, the right one by how much it is pressed. The warm colors of the pool spread as the sound takes more heat.

| Sound | Made for |
| --- | --- |
| Bath temperature | Anything. The place to start. |
| Drums in hot water | Drums. Fast, with lows, middles and highs apart. |
| Slow and thick | Drones, strings and voices. |
| Boiling over | Sounds that may burn. |

## Vintage model

Open the selector above **Low**, **High** and **Speed**. Each strip remembers its own model. Browsing only draws the selected circuit. Click a name or press Enter to hear it. Escape keeps the current choice.

| Model | What changes | Try it on |
| --- | --- | --- |
| Original | The original soft bend and bright shelf. This is the default for new inserts and earlier saves. | An existing mix |
| Studio 15 | A 15 ips tape response with a 63 Hz head bump, magnetic memory and softened highs | Bright drums |
| Triode | A single-ended valve adds even harmonics and changes bias as notes sustain | A voice or a lead |
| Line Iron | A transformer core saturates low notes earlier than high ones | A bass line |
| Germanium | An opposed diode pair with a firm knee and rounded highs | A parallel drum return |
| Original HD | The bend of Original with far less digital harshness from loud highs | Cymbals, bright synths, high Heat or Warmth |

The dashed trace is a 240 Hz test tone. The solid trace shows the color stage at the current Heat setting, including any Studio 15 stock. It isolates that stage from the band settings and optional input valve. The display normalizes both peaks so the shape is easy to compare. It runs silently and uses no audio input.

## Controls

- **Low** and **High** come before the heat, so more bass also makes the whole sound move with it.
- **Speed** sets how fast the sound springs back. After a short hit it is always faster than after a long loud part.
- **One band** presses the whole sound at once. **Three bands** keep a kick from pulling the rest down.
- **Ceiling** is the loudest the effect lets out, whatever the other dials do. **Output** comes just before it.
- On **Master** the volume of the whole scene comes first. Turning it down makes the sound quieter and keeps it as warm.
- **Mix** blends in the original. A preset leaves the model, Mix and power as they are.

## Grey dials

A dial that nothing plays is grey. Its value stays in the song and it can still be turned, connected and pinned. **Input low cut**, **Crosstalk** and **Desk noise** wake with a **Console**, the two splits and the dials of each range with **Three bands**, **Grid**, **Cathode** and **Sag** with a **Valve**, and the tape settings with **Studio 15**.

## Three-band mastering

Start with **Steady current** on a field recording or the Falls strip. Use Mix around 70%. Listen for the splash to stay clear over a deep surge. Switch to **Basin fog** at 37% on a slow drone. For percussion, select **Studio 15**, then **Ember press** to hear the Ferric recording path.

- **Knee** changes the transition to a 3:1 slope. At zero it starts abruptly at −14 dB. At the original 24 dB it starts near −26 dB. **Release** scales both the short and sustained recovery times. Increasing Speed still makes recovery faster.
- In **Three bands**, set **Low split** just above the rumble, then set **High split** just below the spray. The two crossovers follow the dry path as well. The high split stops at 44% of the sample rate on low-rate devices.
- Each **Limit** offsets the threshold in dB. Try −3 dB in the highs, with **High release** at 0.65× and **Low release** at 1.6×. Each band links the two ears. The graph shows the steady gain law and the bars show measured reduction. **Warmth** bends only that band after gain reduction. Zero skips this bend.
- Choose the independent **12AX7** or **12AU7** circuit to drive the selected color model. Its display shows the idle plate voltage and current. The original **Triode** color remains a separate option. Selecting both places the two stages in series.
- **Studio 15** accepts the same Ferric or High output coating as Tape. Bias adjusts how readily magnetization follows the field. Saturation sets the field strength. Original stock or zero Saturation restores the old Studio 15 response. Other models leave the stock settings parked.

Changes to the valve, coating and band controls are saved per strip. Applying a preset recalls these controls while leaving the color model, power and Mix in place. Each earlier preset starts with clean band controls, the extra valve off and Original stock.

The two crossover frequencies default to 170 Hz and 2.8 kHz. Band saturation adds the nonlinear difference at 4× below 80 kHz and 2× at higher rates. The shared [valve and magnetic models](VALVES.md) and the sample ceiling run at that same internal rate. The ceiling bounds output samples. Reconstructed peaks can still be higher. Budget extra CPU for valves, coating and active band warmth.

## Next to Glue and Tape

[Glue](GLUE.md) can keep a mix transparent with Clean or add harmonics with its six vintage circuits. **Tape** adds the color and the wobble of a machine, and has no compressor. AUDIOWARMER presses and colors at once from one dial, without wobble, and keeps the loudness level.

## Engineering notes

The [kernel](../../packages/waterfall-core/src/sim/audiowarmer-kernel.ts) oversamples the color stage and ceiling to reduce aliasing. A 12 ms crossfade changes models during playback. A change during that fade queues the latest choice. The envelopes, mix and ceiling stay common to all models.

**Original HD** uses a first-order antiderivative form of the soft bend, of the three band **Warmth** bends and of the CR-1604 console knee. It takes the mean of the curve between two oversampled points instead of the curve at each point. The three stages delay the sound by 3.5 samples at the internal rate, about 18 µs at 48 kHz, and a short filter makes up for their treble loss within 0.05 dB up to 20 kHz. The dry side of **Mix** takes the same way. Tones that fold back below 20 kHz, against the sound itself, for a sine at −8 dBFS and 48 kHz:

| Setting | Tone | Original | Original HD |
| --- | --- | --- | --- |
| Heat 12 to 36 | Up to 5 kHz | −80 dB or less, set by the compressor | The same |
| Heat 36 | 9.8 kHz | −66 dB | −87 dB |
| Heat 36 | 12.7 kHz | −52 dB | −80 dB |
| Heat 18, Warmth 12 | 12.7 kHz | −61 dB | −86 dB |
| Heat 18, Warmth 24 | 12.7 kHz | −37 dB | −63 dB |
| CR-1604, Heat 24 | 7.1 kHz | −81 dB | −94 dB |

**Original HD** also keeps the start of a loud part. Heat lifts quiet sound far more than loud sound, and in WaterfallSim the other models still average the quiet part when a loud one begins. That holds the entry down for up to half a second. Original HD averages the change by how loud the original is. A 1 kHz tone that jumps from −50 to −12 dBFS after three seconds, against its settled level:

| Setting | 2 to 6 ms, Original | Original HD | 10 to 20 ms, Original | Original HD |
| --- | --- | --- | --- | --- |
| Heat 12 | −5.3 dB | −0.9 dB | −2.4 dB | −0.2 dB |
| Heat 24 | −10.2 dB | −1.3 dB | −4.9 dB | −0.2 dB |
| Heat 36 | −17.1 dB | −2.0 dB | −9.9 dB | −0.3 dB |

WaterfallMusic turns `warmthFollowsSteps` on. There every model rematches a loud entry: Original is at −1.0 to −1.3 dB after 2 to 6 ms and within 0.1 dB after 10 to 20 ms. Original HD sounds the same with it on or off.

It costs about a third to a half more CPU, and about twice as much with the CR-1604 console. The other models, consoles and valves keep their own folding. So does the sample ceiling: once a loud sound runs into **Ceiling**, its last clamp at the host rate folds −20 to −50 dB in every model. Lower **Output** or raise **Ceiling** to stay clear of it.

The [color stages](../../packages/waterfall-core/src/sim/audiowarmer-color.ts) approximate circuit families. They use a magnetic feedback path, a loaded three-halves valve law with cathode recovery, a frequency-dependent saturating core or a tabulated diode equation. These are original emulations. Their coefficients have not been calibrated to a specific physical unit.
