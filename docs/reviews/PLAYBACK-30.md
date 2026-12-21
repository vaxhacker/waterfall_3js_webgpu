# What a note costs in Into K-Space

A listener reported uneven playback on a MacBook after a few minutes in several scenes. We can measure three failures independently. The scheduler can miss an attack, the sound graph can go silent, and the browser can miss an output deadline even with audio ready inside the graph. The last case is why the [long playback test](../../tests/audio-lifecycle.mjs) now reports the device counter alongside its signal checks. A browser without that counter reports **unmeasured**.

## How much work changed?

The synth and Euclidean percussion now keep a small set of [output paths](../../src/sim/note-output.ts). A path becomes available only after its previous note and any filter release have ended on the audio clock. The player matches the wiring and creates a fresh oscillator or sample source and resonant filter for each note. If the 16 saved paths are all busy, the next attack plays on a fresh path.

The [counting test](../../tests/synth.test.mjs) scheduled 300 seconds of Into K-Space at 48 kHz with a 40 ms refill interval. It compared forcing fresh paths with permitting reuse. The counts cover those two players, including their three persistent gains. They exclude the rest of the mix.

| Web Audio objects created | Fresh paths | Reuse |
| --- | ---: | ---: |
| Gains | 12,883 | 1,563 |
| Panners | 3,680 | 13 |
| Oscillators | 8,480 | 8,480 |
| Sample sources | 1,280 | 1,280 |
| Filters | 2,800 | 2,800 |
| **Total** | **29,123** | **14,136** |

Both versions started all 9,760 sources. A 51.5% reduction in node creation measures allocation only. CPU time, power, graphics frame rate and device dropouts each need separate measurements.

## Does it change the sound?

The [offline render](../../tests/tone-pools-render.mjs) compares the two ears of each player with identical noise and humanization. In a separate comparison with the Preview 29 source, each five-second render created 11 panners instead of 46. The maximum absolute per-sample difference was 0.000000153 at 44.1 kHz and 0.000000081 at 48 kHz. The regression test requires every channel to produce a peak above 0.01 and every absolute difference to stay below 0.00001.

## How does it play over time?

The [probe](../../tests/playback-soak.mjs) reads the master signal in an AudioWorklet. We subtract the [browser's output counter](https://developer.mozilla.org/en-US/docs/Web/API/AudioPlaybackStats/underrunEvents) at the end of warmup, after four deliberate interruptions. This isolates the sustained portion of a run. The scene settings update at roughly 30 Hz. This test uses Chrome on Linux and omits the 3D renderer.

```sh
node tests/synth.test.mjs
npm run play -- --test --background --audio
npm run play -- --test --background --audio-soak --two-cores --reported-cpus=8 --seconds=320 --steady='Into K-Space'
```

Two logical CPUs are available to each browser while the page sees eight and requests 24 ms of playback latency. The process runs at low scheduling priority. That combination is deliberately demanding. See the [earlier run under contention](PLAYBACK-17.md#under-cpu-contention) for why the browser's reported core count matters.

In separate single runs, Preview 29 recorded zero output loss and Preview 30 recorded 21 underruns totaling 504 ms. The latter first registered losses between 120 and 150 seconds. The master probe found no silence in either run. We then tested both versions simultaneously for 320 wall-clock seconds at a time. We gave the browsers distinct pairs of logical CPUs on the same machine and exchanged assignments in the second run.

| Paired run | Source | CPU pair | Pulses skipped | Master silence | Output events | Missed output |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | Preview 29 | 20, 21 | 0 | 0 ms | 112 | 2,688 ms |
| 1 | Preview 30 | 22, 23 | 0 | 0 ms | 67 | 1,608 ms |
| 2 | Preview 29 | 22, 23 | 0 | 0 ms | 3,909 | 93,816 ms |
| 2 | Preview 30 | 20, 21 | 0 | 0 ms | 2,351 | 56,424 ms |

Both pairs favored the newer code. Output loss varied dramatically across runs, and the second pair was heavily overloaded. Its one-minute host load average was about 40 on a machine with 32 logical CPUs when the run finished. Queued attacks remained intact even as the output missed deadlines. These measurements do not establish a typical improvement or solve audio delivery on an overloaded computer.

## Ordinary browser scheduling

The Preview 30 repeat with normal priority, 32 available logical CPUs, a 24 ms output buffer and no simulated core count ran for 320 seconds at 48 kHz. All 2,732 scheduled pulses arrived, with **0 ms of master silence and 0 reported output underruns**. The priority and available CPU budget both changed. This run cannot distinguish their contributions. A graphics workload can also change the result.

```sh
npm run play -- --test --audio-soak --seconds=320 --steady='Into K-Space'
```

## The MacBook check remains open

The [WebKit AudioContext interface](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/webaudio/AudioContext.idl) checked for this review did not expose the same playback counters. Its [constructor source](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/webaudio/AudioContext.cpp#L114) also left the latency hint unresolved. Installed Safari versions can differ. A requested buffer length is insufficient evidence of what the Mac played.

On the affected hardware, run Into K-Space and The Big Drip separately for at least five minutes. For each, repeat with SCENE.EXE and Mixer open. Record the preview number, Safari and macOS versions, audio output, sample rate, first audible gap, whether the meters still move, and whether bringing the window forward changes anything. Keep an independent audio recording when checking the timing of gaps. Comparing the recording with the app’s meter helps distinguish a silent signal from missed playback.
