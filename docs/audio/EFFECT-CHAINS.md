# Editable signal chains

A bell boost before Tape drives that frequency into saturation. Move EQ after Tape and the same bell shapes the recorded sound, including the harmonics. Glue listens at its own position in the chain. Moving it ahead of EQ changes what reaches its detector.

## Routing

To move an effect, tap the arrows in its title bar. You can also drag its handle to another unit. The line marks where it will land. Hold near the edge to scroll, or press Escape to cancel. With the handle focused, use Up, Down, Home or End.

**Used routes** in a window title hides unused A–D and sidechain rows. The dials stay in place. Use the same symbol on a device to change just that unit. Changing the window setting again applies it to all its devices. These choices leave the scene and signal path alone.

Select a channel by name in Mixer. The rack reads from top to bottom. Opening an instrument from Apps gives you the same controls and order. The strip’s **Tone** controls stay attached when the list of effects is empty.

| Strip | Fixed input | After the input | Output |
| --- | --- | --- | --- |
| Each source | Instrument or recording | Strip tone → inserts in the order shown | Pan, then independent Dry, A and B feeds |
| Return A | Echo or Multitap | Strip tone → inserts | Return pan and level into Master |
| Return B | Reverb | Strip tone → inserts | Return pan and level into Master |
| Master | Dry mix and both returns | Strip tone → inserts | Limiter, peak guard, speakers and capture |

**Fixed** means the source, a return generator, or the last Master limiter. Each strip also has a fixed Tone section. **Insert** means you can move or remove that device. Add effect only lists the devices missing on the selected strip. Opening a preview makes no change. One copy of each effect fits on a strip. Each strip has its own settings.

| Add effect | What to try |
| --- | --- |
| [EQ+](VINTAGE-EQ.md) | Choose a vintage equalizer by its response picture. Try it before or after Tape. |
| Equalizer, Tape, [Glue compressor](GLUE.md) | Move EQ ahead of Tape to drive its input. Move Glue after Tape to control the result. |
| Bitcrusher | Start with Eight-bit tails, then Broken pocket. Rate and Bits work independently. |
| Reverb, BLKH0LE | Add a local space while keeping both returns free. |
| [SPACEDUB and Comb filter](SPACEDUB.md) | Feed a drifting chamber, play an input-driven drone or throw tape echoes. Tune the separate resonator before or after the room. |
| FUMAR0LE | Sweep two resonant filters in series or parallel. |
| Gate | Close below the threshold. Use Hold and Release to let the end of the sound through. |
| [AUDIOWARMER](AUDIOWARMER.md) | Choose a vintage model above Low, High and Speed. Compare tape, valve, transformer and diode saturation with the same Heat and bands. |
| [TURBULENCE](TURBULENCE.md) | Gate a source on sixteen steps. Switch to Studio to draw levels, add valves and set the two repeat times. Drag the plane for cutoff and echo. |
| Spectral delay | Set eight delay times from bass to treble. Spread alternates the bands between ears. |
| Dotted echo, Stereo trails | Use a dotted eighth repeat or unequal crossing delays on a single strip. |
| Overdrive | Saturate one channel and filter the new harmonics. |
| [RIPTIDE](RIPTIDE-MISTBANK.md#riptide) | Keep bass clean, drive a resonant band through a germanium pair and filter the harmonics. |
| [MISTBANK](RIPTIDE-MISTBANK.md#mistbank) | Set the early walls and the moving tail independently. Duck both behind the dry attack. |
| [UNDERTOW](UNDERTOW.md) | Split the sound into four bands. Shape each attack, tune feedback and morph between distortion presets. |
| Peak limiter | Limit sample peaks at this point in the chain. The final Master protection stays in place. |

**Saved scenes.** Older scenes without an explicit order use Tape → EQ → Glue, then Bitcrusher on Master. Its saved device ID remains `Converter`. The editor shows the configured and modulated effects. The first rack edit stores the visible order in `effectChains`. An explicit `[]` leaves only the fixed stages. A legacy EQ+ saved on the strip appears first. It stays fixed after Tone until you move or remove it.

With Echo or Reverb bypassed, a return can still supply parallel tape, EQ or compression. If every remaining insert is empty, bypassed, flat or waiting for an external key, the return stays silent. An open spatial effect supplies only its wet sound. A silent Multitap pattern therefore stays silent.

To hear the last Stereo or Multitap repeat, lower the playing strip’s A send to −60 dB. This stops new input and lets the delay decay. To cut the repeats, mute Return A or lower its level to −60 dB.

For linked stereo protection after the rack, see [Master limiter](MASTER-LIMITER.md) for algorithms, oversampling, hold, knee and meter readings.

## Playback and transitions

- Each source and return belongs to its cue. An implicit order and a separately saved copy of the default order compare equal. A change to a source or return order distinguishes cue patches during a morph. A Master order edit keeps the sequencers and room tails running.
- In the original routing Tape and EQ run on each cue before its soft clip, listener gain and crossfader. Glue, Bitcrusher and the optional inserts run on the shared mix. When one of those active processors precedes Tape or EQ, the full ordered rack runs after the crossfader. The level reaching those processors can consequently change. Both cues use the same Master order, and the shared Mix detector and capture output keep their connections.
- The incoming path fills for 38 ms, then complementary linear gains transfer the signal over 16 ms. A device moving across the crossfader finishes fading out on one side before fading in on the other. An edit during warmup replaces the pending path. Parameter edits in an unchanged order reuse the existing processors.
- A removed Glue contributes no delay or detector request. An empty strip still waits for the longest chain of Glue lookahead and Bitcrusher sampler delay in its parallel stage. The dry mix waits for both returns. The two cues keep a common delay through a handoff. Master adds its own Glue and Bitcrusher delays once.
- The EQ plots follow the actual EQ input and output. Closing a plot releases its analysers. Audio-clock events release superseded paths and bypassed worklets even if the graphics loop stops sending updates.

## Reusing insert controls

[InsertDevice](../../src/ui/insert-device.ts) extends OutputDevice. Give it the effect’s dial catalog and bypass key. Use `strip` with a stable preset collection to bind power, recall and modulation to this track. The collection supplies the fields to recall. Leave Mix, bypass and performance switches out to preserve them when changing programs. `knobs`, `choice`, `pictures`, `pictureMenu` and `latch` use the catalog labels and the same setting addresses as Explorer.

For a running strip worklet, [MeteredInsert](../../src/ui/insert-status.ts) reads the existing unit without starting playback. [InsertPad](../../src/ui/insert-pad.ts) gives its interactive display the track’s keys, live values and visible meter. Draw from `shown` and edit `settings` so automation stays separate from the stored values. [Gate](../../src/ui/gate-device.ts) demonstrates a single bank. [SPACEDUB and Comb filter](../../src/ui/space-device.ts) demonstrate two independent banks on a shared panel.

## Render checks

Run `npm run play -- --test --background --audio`. The [effect-chain fixture](../../tests/effect-chains-render.mjs) uses production-minified processors in Chrome’s `OfflineAudioContext` at 48 kHz. It sends a changing stereo test signal through both the rack and a separately wired reference, recording the two results in one four-channel buffer.

| Check | Observed in the focused run |
| --- | --- |
| All six orders on Falls and both returns, all 24 Master insert orders, one reordered path on each other source | 62 stereo comparisons, zero maximum sample error |
| Closest two permutations on the final 2,048 left-channel samples | 0.000700 RMS difference |
| Empty and fully bypassed source and return chains with active sends | Exact dry signal, zero worklets opened |
| Rapid moves with unity processing and lookahead changes | Maximum sample error below 0.00000024 |
| Empty source next to 1 ms of source lookahead and 10 ms on a parallel return | Both contributions arrived 528 frames after the pulse |
| Empty return inserts with Echo or Reverb enabled | First wet samples at 12,000 and 2,880 frames for the test delays |
| Two-bit Converter before Glue versus Glue before Converter | Zero versus 0.125893 at the −18 dB limiter ceiling |
| Worklet shutdown after moves, bypass, removal and close | No tracked port left open |

The fixture also checks mute, solo, a disconnected key, failed module loading, cancellation during startup, EQ taps across a live Master move and cue identity. These are browser signal measurements. Hardware latency and listening quality require separate checks.

## Master channel

The direct mix and both returns meet at the Master channel. Use the channel's Tone controls for the combined sound. For repeats from one instrument, raise its Return A send or add Dotted echo or Stereo trails on that instrument. Use Overdrive on the strip that needs saturation. An empty Master rack leaves only the channel and output protection.

Older projects can sound different. Loading one ignores the former direct-mix controls and their automation. It keeps the channel gains, inserts and return settings you saved. A PX-24 lane that used one of those controls keeps its steps and stays muted. Choose a destination in PX-24, then unmute the lane to use it again.

The older Shared sound instrument has been retired. Find the two water routes at Sens0R → Water pickup. They remain independent of mixer macros.
