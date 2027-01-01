# Reverb on the Room return

A drummer wants to tighten a gated snare. A second player wants to move the echoes from a sampled hall to the banks on screen. Both should be able to keep their channel balance while they work.

## Lessons from the controls

| Primary reference | What transfers to WaterfallSim |
| --- | --- |
| Universal Audio’s [Lexicon 224 manual](https://help.uaudio.com/hc/en-us/articles/4419497193492-Lexicon-224-Digital-Reverb-Manual) describes the remote’s six main sliders, numerical display and program recall. | Give mix, size, decay and stereo placement permanent positions. Keep precise values visible. Selecting an impulse changes that one field. Loading a complete program takes an explicit Apply. |
| The [AMS RMX16 manual, p. 20](https://www.ams-neve.com/wp-content/uploads/2021/08/rmx-16-500-series-user-manual-issue-2.pdf#page=20) distinguishes a sustained burst with a sharp cutoff from a reverse buildup. [Yamaha’s live sound guide](https://hub.yamaha.com/proaudio/livesound/tools-of-the-trade-using-reverb-and-delay-part-1/) describes the percussive use of gated reverb. | Show the selected impulse shape. A single decay number cannot explain those different rhythms. Keep size beside the extension control so the player can shorten a gate without adding a tail. |
| [FabFilter Pro-R 2](https://www.fabfilter.com/downloads/pdf/help/ffpror2-manual.pdf#page=8) displays the result of combining space and decay controls. | Show the stretched impulse duration and the separate extension. Report the combined left and right pre-delay including tempo, offset and modulation headroom. |

These are interface references. The [audio engine](../../packages/waterfall-core/src/sim/reverb.ts) continues to use WaterfallSim’s own synthesis, recordings and feedback paths.

## Try the two edits

1. Raise Room on a playing drum strip. In Reverb, choose **’80s kit** and press **Apply**. Shorten **Room size**. Compare **Gated snare** with **Reverse gate** in Reverb space. Change **Tail extension** to hear a separate decay behind the cutoff. A lower **Cutoff** darkens repeats.
2. Switch on **Use scene reflections**. **Area blend** sets the balance between the impulse and six scene paths. Select a path on the echo map to inspect its delay and level. Listen to the room and tail on the playing drum strip. Switch off to return to the impulse. The switch remembers the previous blend.

The eleven impulse presets and four [vintage spaces](VINTAGE-ROOMS.md) set the entire reverb, including the scene defaults. The seven scene presets set the reverb and geometry controls while retaining the selected impulse, tank and modulation rate. All preserve strip sends, instrument levels, tempo, routes and master volume.

## Reading the preview

The graph shows a settings preview. Each [thumbnail](../../packages/waterfall-core/src/ui/reverb-profiles.ts) uses 112 equal time windows at 32 kHz. For each window, sum the squared samples in both channels, divide by the loudest window’s energy and convert to decibels. The graph stops at −60 dB. Sources are the four [credited OpenAIR recordings](../../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt), fifteen [synthetic impulses](../../packages/waterfall-core/src/sim/reverb-impulses.ts) and one realization of the [original gorge](../../packages/waterfall-core/src/sim/sound-studio.ts). A stretched recording respects the engine’s length cap.

The dashed line guides the ear toward the requested low-frequency decay time. The actual result also depends on filtering, diffusion, the scene and which sources are playing. Open sends count available routes, including tape returns. Use the mixer meters to check activity.
