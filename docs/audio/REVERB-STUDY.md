# Reverb on the Room return

A drummer wants to tighten a gated snare. A second player wants to move the echoes from a sampled hall to the banks on screen. Both should be able to keep their channel balance while they work.

## Lessons from the controls

| Primary reference | What transfers to WaterfallSim |
| --- | --- |
| Universal Audio’s [Lexicon 224 manual](https://help.uaudio.com/hc/en-us/articles/4419497193492-Lexicon-224-Digital-Reverb-Manual) describes the remote’s six main sliders, numerical display and program recall. | Give mix, size, decay and stereo placement permanent positions. Keep precise values visible. Selecting an impulse changes that one field. Choosing a preset recalls a complete program in one edit. |
| The [AMS RMX16 manual, p. 20](https://www.ams-neve.com/wp-content/uploads/2021/08/rmx-16-500-series-user-manual-issue-2.pdf#page=20) distinguishes a sustained burst with a sharp cutoff from a reverse buildup. [Yamaha’s live sound guide](https://hub.yamaha.com/proaudio/livesound/tools-of-the-trade-using-reverb-and-delay-part-1/) describes the percussive use of gated reverb. | Show the selected impulse shape. A single decay number cannot explain those different rhythms. Keep size beside the extension control so the player can shorten a gate without adding a tail. |
| [FabFilter Pro-R 2](https://www.fabfilter.com/downloads/pdf/help/ffpror2-manual.pdf#page=8) displays the result of combining space and decay controls. | Show the stretched impulse duration and the separate extension. Report the combined left and right pre-delay including tempo, offset and modulation headroom. |

These are interface references. The [audio engine](../../src/sim/reverb.ts) continues to use WaterfallSim’s own synthesis, recordings and feedback paths.

## Try the two edits

1. Raise Room on a playing drum strip. In Reverb, choose **’80s kit**. Shorten **Room size**. Compare **Gated snare** with **Reverse gate** in Reverb space. Change **Tail extension** to hear a separate decay behind the cutoff. A lower **Cutoff** darkens repeats.
2. Switch on **Use scene reflections**. **Area blend** sets the balance between the impulse and six scene paths. Select a path on the echo map, then use **Ping path** to hear the first reflection or **Ping mix** to hear the room and tail. Switch off to return to the impulse. The switch remembers the previous blend.

The eleven impulse presets and six network presets set the entire reverb, including the scene defaults. The seven scene presets set the reverb and geometry controls while retaining the selected impulse and modulation rate. Both preserve strip sends, instrument levels, tempo, routes and master volume.

## Evolving IR

Use the same Reverb on Return B or an insert. Leave **Area blend** at zero for the clearest comparison. With **Evolving IR** off the selected space plays on its own. Choose **Second space** to blend that primary space, including a vintage network, with one of the twenty impulses. The second response uses its original size. **IR morph** fades between the two paths linearly. The preview still shows the primary space.

Try **Wandering hall** with **Pine clearing** as the second impulse. Set **IR morph** to 50%. In LFO Studio choose **Brownian** on a free channel, enable **Sync**, choose **÷8** and set **Depth** to 50%. Connect that channel beside **IR morph**. The hall slowly recedes and returns. Switch to **Probability gate** for occasional jumps.

With **IR position** and **IR granulation** at zero you hear the full second impulse. Moving either control works on a window of up to 750 ms. Position moves its start. Granulation overlaps and rearranges short fragments every few tenths of a second, using the same timing in both ears.

**Live capture** replaces the second space with successive half-second blocks of this unit’s filtered, pre-delayed stereo input. Silence leaves the last response in place. On Return B this input includes the strips you send there. On a strip insert it comes from that point in its chain. No microphone is opened. **Hold capture** keeps the current response, or waits for the first one. A new hit is needed to hear it. Switching the mode off discards the capture.

**Spectral freeze** holds the wet output across both channels. Release it to fade back to the running reverb. Turning Area blend to 100% temporarily silences the frozen return. Turn it back down to hear the held spectrum or use the captured impulse again. Switching Evolving IR off clears both. Capture and spectral freeze require AudioWorklet. Without it the library blend still works and Live capture leaves the primary space audible. Only settings travel with a scene or link. Captured sound and frozen spectra stay in memory.

## Reading the preview

The graph shows a settings preview. Each [thumbnail](../../src/ui/reverb-profiles.ts) uses 112 equal time windows at 32 kHz. For each window, sum the squared samples in both channels, divide by the loudest window’s energy and convert to decibels. The graph stops at −60 dB. Sources are the four [credited OpenAIR recordings](../../public/THIRD-PARTY-NOTICES.txt), fifteen [synthetic impulses](../../src/sim/reverb-impulses.ts) and one realization of the [original gorge](../../src/sim/sound-studio.ts). A stretched recording respects the engine’s length cap.

The dashed line guides the ear toward the requested low-frequency decay time. The actual result also depends on filtering, diffusion, the scene and which sources are playing. Open sends count available routes, including tape returns. Use the mixer meters to check activity.


## Live vintage networks

Choose a preset on Return B or a strip’s Reverb insert. A preset loads the program together with diffusion, tone, modulation and timing. The numbered space selector changes only the program. IDs 0–19 retain their convolution paths. The graph for IDs 20–25 shows a decay guide. The curved attack is illustrative and the meter reports the requested midrange time. Zero selects that program’s natural decay. A relative modulation on an impulse keeps the original 0–19 span. To reach a network, choose a network as the base or map an explicit range covering its ID.

| Space | How the tail develops |
| --- | --- |
| 20 Wandering hall | Staggered stereo inputs build gradually. Eight smoothly randomized delay reads move inside the feedback paths. Bass lives longer than the mids. |
| 21 Silk plate | Short lines and dense diffusion bring the attack forward. The preset leaves pitch modulation off and shortens the bass tail. |
| 22 Glass chamber | The short lines, reduced input precision and limited bandwidth suit tight percussion. |
| 23 Prism cloud | A second staggered pattern, wider spacing and a slow random sweep spread sustained sounds. |
| 24 Dusk room | Coarser input quantization, a dark return and a longer bass decay soften the tail. |
| 25 Steel room | Strong diffusion and close spacing produce a quick, bright response. |

The [worklet](../../src/sim/room-worklet.ts) sits between the filtered stereo pre-delay and the width matrix. It loads only when a network is audible. If the browser refuses audio modules, the existing gorge remains available. At 100% Area blend only the scene is audible. The field microphones stay independent.

The [network](../../src/sim/room-network.ts) diffuses each input through four all-pass sections. Six taps feed the early reflections. Each of eight late paths has a delay, a lossless diffuser and frequency-dependent loss. A normalized Hadamard or Householder matrix mixes the paths on every pass. A line with mean transit time d and target decay T retains 10^(−3d/T) per pass. The bass correction changes this below 320 Hz. Interpolation, damping and path lengths affect measured decay. Size changes the transit times. Modulation changes delay reads even during silence.

The hall and plate draw on the behavior described in the Lexicon 480L v4 Random Hall program notes (pp. 10-2 through 10-5) and PCM 70 v3 Rich Plate notes (pp. 4-12 through 4-13). These are original stereo designs. The shared pre-delay also delays the early paths. Shape, spread and bass ratio are built into each design. Hardware calibration would require wet captures at matched settings and levels.

To check the difference, send a single short hit with Area blend off. After the input stops, increase Mod depth on Wandering hall. The energy still circulating changes pitch and color. On a fixed impulse the modulation affects the next arrivals. Compare Silk plate at the same pre-delay and level. Its attack should fill in sooner. The automated checks in tests/reverb-tail.test.mjs exercise the minified processor directly. tests/reverb-insert-render.mjs compares the wet insert to Return B in an offline audio context.
