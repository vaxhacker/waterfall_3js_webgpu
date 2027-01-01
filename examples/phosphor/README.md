# Phosphor

Play a track and pull a ring of light into a knot. Phosphor is a standalone
WaterfallSim example built with the public Core and Studio packages. It works
offline in a single HTML file. No server, WebGPU adapter, camera, microphone
or account is needed.

## Try it

From the repository root with project dependencies installed, run

```sh
npm run test:sdk:studio -- --keep
```

Open `.cache/sdk/phosphor.html`. Copy just this file to take the player
and demo with you. The generated consumer project has `local/phosphor.html`.
Its Apps menu includes Phosphor. The simulator's regular builds are unchanged.

1. Press Play for _Afterglow_, or Load audio to choose a local recording.
   Playback stays local unless you explicitly broadcast it. A valid
   recording replaces the previous one and starts at zero. A failed load
   keeps the old track.
   Seek on the waveform. Loop repeats the whole recording.
2. Press **Flux** in Light sculptor to cycle through Spiral, Phoenix and
   Prism with the Julia glass model at 92% strength. Bass moves the camera.
   The stereo waveform draws into the trails. Raise **Drift** to speed up
   the orbit between hits or lower **Trails** to shorten the wake.
   For a recursive picture, open the look menu beside Flux, choose
   **Split geode**, then choose **Ricochet** in Music model.
   The look menu keeps your current model and strength.
3. Try **Pirate signal** with **Signal break**. In Video FX change
   Glitch & Bash to **Motion leak** and the Analog rack to **Broken Broadcast**.
   Add **Color spiral** in Toaster. Each stage has an independent mix.
   Choose Off or set a mix to zero to bypass it.
4. In Sculpt, drag the viewfinder to twist and fold the light. Use arrows
   for 1% steps or Shift for 10%. Escape cancels a drag. Undo takes back
   one gesture. Each Explorer row reveals the corresponding control.
5. **Clear** returns to Clean halo with the effects and trails off. Undo
   restores the look. Playback, Boost, video input and pins stay in place.
   Use the star to pin a variation. To remove a pin, select it and press
   the filled star. Up to 12 fit.
6. Close the windows for an unobstructed picture. Hold freezes the image
   while the music plays. Full screen hides the desk. Use the corner button
   or Escape to return. In a browser without native full screen the picture
   fills the tab.

## Set up a display

Open the meter beside **Hold**. Its **Graphics**, **Monitor** and
**Benchmark** tabs use the same Studio controls as WaterfallSim.

- **Graphics** opens on **Auto fit**. It watches drawing times and adjusts
  detail and resolution during motion. **Detect** optionally asks WebGPU
  for the browser's adapter label and texture limit. Drawing works without
  adapter detection. Phosphor composites onto Canvas 2D and uses WebGL 2
  when available to draw the fractal at the stage's pixel dimensions.
- For a fixed 7680 × 4320 stage, choose **8K** under **Resolution** on
  desktop. If you set a manual profile, choose **Unrestricted** first.
  A resolution cap is a ceiling. Render scale below 100% reduces the
  number of pixels drawn. The **Stage** readout shows the result.
  Fixed sizes use 16:9. Handheld output goes up to 4K. Large canvases
  can be slow. Use **Hold** to examine one frame before playing.
- **Effects** reports the actual working dimensions. To see the difference,
  choose **Blue seahorse**, then select **4K** or **8K**. At any detail
  level, **WebGL 2** indicates a native fractal pass, including refraction
  of a camera, tab or video. At extreme magnification a double-precision
  CPU pass preserves neighboring orbit coordinates. It stays on until the
  view has been clear of that limit for 12 seconds, so a beat cannot switch
  passes back and forth. A slow drift can still cross the limit. Each
  return doubles the wait, up to 96 seconds, until you change the fractal,
  Depth or Zoom. Stopping all motion draws the picture afresh. Unavailable
  WebGL and unsupported canvas sizes use that fallback too.
- **FX** reports the smaller raster used by downstream CPU inserts.
  At unrestricted UHD settings these use up to 1280 × 720 during motion
  and 1920 × 1080 on Hold. When a CPU insert takes over 17 ms four frames
  in a row, its working raster steps down. A run of 120 frames below 6 ms
  lets it step back up. This leaves the stage and orbit size unchanged.
  The dry part of the picture stays full size.
  Bloom and the underlying sculpture trails use smaller buffers. The WebGL
  fractal trails use a full stage texture. The separate Twitch output stays
  at 720p30.
- **Nova**, **Weave**, **Rift** and **Geode** use two alternating WebGL textures.
  Effects shows both the field and the output. The field's longest side
  is capped at 3840 pixels on Ultra, 1920 on High and 1280 on Low.
  The final lighting runs at the full stage size, including at 8K.
  A Canvas approximation takes over if WebGL 2 is unavailable.
- **Monitor** plots submitted frame intervals. **Benchmark → Run quick
  check** times the current picture under the current caps. It reports
  FPS and 1% low. It doesn't run the simulator's three-scene score.

Manual limits live in `phosphor.display.v1` when local storage is available.
The fixed output size lasts for this session. Choose **Auto fit** to clear
manual limits and return to a window-shaped picture. Holding the picture
or requesting reduced motion keeps slow callbacks out of Auto fit.
Display choices leave Sens0R, music models and saved looks alone.

## Listen to a browser tab, including Spotify or YouTube

On a desktop browser that supports tab audio, play material you can share
in another tab. Press **Listen to tab**, choose that tab and enable **Share
tab audio**. Choose the tab itself. Whole windows and screens are excluded.
The browser may ask about video as well. The app drops the video track
immediately and only measures the audio. The browser tab owns playback,
seeking and volume. A successful share pauses the local track at its cue.
**Stop listening** releases the track and shows the local player again.

Open **Sens0R** in the top bar to see separate Level and Hit meters for
bass, mids and highs. Light sculptor holds the model and Strength controls.
The panel and the player share one Boost slider setting for tab audio.

Keep the source tab at a comfortable volume. Raise **Boost** in the bottom
bar to make quieter audio move the picture. Try +18 dB first. The number
beside Tab audio is the incoming peak in dBFS. The orange bar shows the
strongest Sens0R band after boost. If it stays full, back off a little.
**Silent** means the source is sending no measurable signal. Check playback
and the share picker. Boost runs from 0 to +42 dB and changes the visual
sensors and stereo trace only. It leaves the speakers, stream and local
player alone. The reset button returns to 0 dB. The slider remembers its
position on this device when storage is available.
Canceling the picker leaves the previous track playing.

There is no URL importer or Spotify or YouTube sign-in. Source restrictions
and browser support can prevent sharing or produce silence. See the
[research notes](RESEARCH.md) for the API constraints and test coverage.

## Put a video inside the picture

In **Light sculptor → Video FX** choose **Load video** for a looping local
clip, **Camera** for live video, or **Tab video** to pick a browser tab.
Grant access only to a picture you intend to show. The camera requests
video alone. The tab must identify itself as a browser tab. Protected
content may appear blank. This is a separate picker from Listen to tab.

**Video mix** fades between the sculpture at 0% and the incoming picture
at 100%. **Fade** travels to the opposite side using the Studio sweep clock.
Hold freezes the sampled image and fade while the source keeps running.
The picture enters before the fractal, Glitch & Bash, analog and Toaster
passes. All four can therefore change the input pixels. The clip's audio
is muted. A single music model moves the effects on the combined image.

Try **Crystal television** and 100% video. In Fractals select the
**Picture traps** group. A trap remembers the coordinates of the nearest
visit along an orbit. Each branch can pick up details from a different
part of the same moving image. Compare Porthole with Lattice. At zero
Refraction the original picture coordinates come back.

Try 100% video with **Blue seahorse**, then lower Fractal mix until the
subject comes back into view. Choose **Packet rain** and **Broken Broadcast**
for a damaged signal. Finish with **Tape mirror** for long trails. **Stop
video** releases the feed and clears its return, even during Hold. Source
permissions, files and the mix position stay out of saved looks.

## Optional Twitch output

**Video FX → Twitch output** uses Studio's experimental Twitch WHIP
connection at 720p30. Anything visible on the stage can be transmitted,
including camera and shared pictures. The controls stay outside the
outgoing canvas. Leave the audio checkbox off for a silent broadcast.
Enabling it includes the local player after volume. Shared tab audio
never enters that bus. Use only material you have permission to broadcast.

Enter a stream key locally and use **Go live on Twitch** only when ready
to publish. The app clears the field on submission and never stores the
key in a look. **Cancel stream** and **Stop stream** also work in full
screen. Keep the page visible. The service may reject the browser
transport. Use OBS Window Capture with the full-screen picture if you
need the documented Twitch ingest route. The browser test covers an
offline failure and teardown. No stream was sent to Twitch.

## Travel through the picture

The 44 looks combine ten sculptures with 35 orbits, 12 digital programs,
eight analog performances and seventeen mixer programs. Try these starting points.

| Look               | Music model  | Try this                                                                                                                                  |
| ------------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Split geode        | Ricochet     | Choose this pair at 92% Strength. Watch each opening carry a smaller copy of the other. Set Trails to zero to see the two original edges. |
| Nova engine        | Julia glass  | Kick drums open a tunnel of contracting and expanding crowns. Lower Trails to isolate the live strokes.                                   |
| Glass loom         | Julia glass  | Follow the two channels across a pair of woven ribbons. Twist changes the angle of their folds.                                           |
| Velvet rift        | Julia glass  | Move Fold slowly. Each repeated inversion makes a new opening in the lattice.                                                             |
| Double helix       | Julia glass  | Weave passes through a second orbit. Set Fractal mix to zero to compare the original image.                                               |
| Solar corona       | Julia glass  | Nova bends through an eighth-power orbit. Select a different palette to change the highlights.                                            |
| Crystal television | Julia glass  | Feed a video through Porthole. Turn Refraction up to find the picture repeated inside each branch.                                        |
| Stereo tide        | Stereo glass | Watch the left and right waveforms cross. Change Toaster from Tape mirror to Riptide to steer existing trails.                            |
| WaterfallSim       | Echo line    | In Sculpt choose Falls. Twist steers the water and Fold curls the lip. High notes scatter spray.                                          |
| Royal falls        | Switchback   | Use full Strength and follow the change of current every eight bass crossings.                                                            |
| Milky cascade      | Julia glass  | Set Toaster mix to zero to see the difference the surface lighting makes.                                                                 |
| Butterfly engine   | Flywheel     | The Lorenz path turns as the low end gathers momentum.                                                                                    |
| Infinite fjord     | Undertow     | Open Fractals. Increase Depth one stop at a time to follow the boundary.                                                                  |
| Nautilus           | Julia glass  | At Depth 16, turn Zoom down and Contours up to separate the filaments.                                                                    |
| Newton glass       | Colour organ | Switch between Newton III and Newton IV to see the basins divide.                                                                         |
| Ghost signal       | Signal break | Try Lost keyframe, then change the rack while the old frame decays.                                                                       |
| Fiber optics       | Signal break | High notes split the return into three colored filaments.                                                                                 |
| Liquid helix       | Afterimage   | In Video FX, change Toaster to Cathedral, Riptide or Event horizon.                                                                       |

The arrows above the fractal previews step through six groups.
The Fractal list goes directly to any orbit or Off. Each stop doubles
magnification. At Depth 16 the view is 65,536 times closer than the same
recipe at Depth 0. Each orbit has a chosen destination. See the
[archive survey and rendering notes](RESEARCH.md) for the feedback and
fractal techniques behind the looks.

## How music moves a picture

A model is a collection of mappings from Sens0R levels and triggers. Choose one
for the whole picture. Strength scales all its movements together. At zero
the input meters keep reading while the music leaves the picture alone.
A model never switches on an insert. Each Sens0R bar shows the current
level of a frequency band. The dot beside it shows the trigger on a fresh
crossing. A held bass note can keep the shape open while its trigger fades.

| Music model  | What to watch                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------- |
| Julia glass  | Bass opens the orbit, chords turn the lens and treble changes the contours.                       |
| Kick test    | Percussion punches the outline and interrupts the video signal.                                   |
| Colour organ | Midrange rotates the palette while the top end lights the sparks.                                 |
| Afterimage   | Bass bends the lens and the higher bands pull out the trails and echoes.                          |
| Signal break | Attacks disturb data packets, pull tracking and split the colour.                                 |
| Undertow     | Bass magnifies the orbit while sustained mids unwind the shape.                                   |
| Classic      | Bass swells the shape, mids ripple the strands and highs excite the dust.                         |
| Flywheel     | A bass crossing accelerates rotation. Sustained notes keep the phase moving.                      |
| Switchback   | Alternate twist on bass crossings and steer the feedback field in groups of eight.                |
| Stereo glass | Two strokes use the signed stereo waveform. Sens0R supplies their intensity and moves the return. |
| Ricochet     | A hard bass strike pushes farther than a soft one. The next strike changes sides.                 |
| Echo line    | The first pulse opens the picture. A delayed pulse folds it back in.                              |

The browser stores settings and pinned variations locally when available.
The first version's three response depths become its Classic model. Existing
looks start with the added effects off. Playback position, volume, history and
local recordings stay in memory. Moving the HTML can change its storage
location. A recording decodes in full, so prefer short files on phones with
limited memory. Format support depends on the browser.

## Script a picture

Open **WaterfallScript** at the bottom of **Light sculptor**. Run the
starter script, then press **Play** to hear the demo.

```waterfallscript
look({name: "Split geode"})
response({model: "Ricochet", strength: 92})
```

One Undo restores both settings. If a command fails, the entire submission
leaves the picture alone. Run `catalog()` to list the built-in looks and
models, `picture()` to read the current settings, or `sculpt({twist: -25,
drift: 85})` to shape the motion. The same commands use the `phosphor_`
prefix in WebMCP. Only the picture is scriptable. Playback, files, device
access, tab sharing and broadcast stay under manual control.

The launcher in `main.ts` imports `@phosphor/sdk/studio` and registers the
page tools. Hosts can import `@phosphor/sdk/music` for the response models
or `@phosphor/sdk/model` for the picture and history without starting a desk.

## Under the hood

- `player.ts` owns playback. In `music.ts`, Core stereo analysers feed
  a stereo crossover at 190 and 2400 Hz. Each band has its own Studio
  `SceneSensor` with independent level, threshold trigger, cooldown and
  decay. Each 3 ms slice compares the last 24 ms of stereo RMS with the
  previous 24 ms. A fresh attack can trigger a hit above a sustained note
  without waiting for the level to drop to silence. The fixed band trims are
  6×, 12× and 32×. Above 0.65, a fixed curve preserves headroom in each
  continuous level. Strike detection still sees the full attack. After
  an analyser overrun, both comparison windows prime before a new strike
  can fire. All models use the same sensors. Phase, turn and
  echo timing also use the age of a bass crossing. Each frame
  starts from the user's dry values. No visual change writes to the player.
- `light.ts` projects curves and particles and adds trails and bloom.
  `falls.ts` projects the waterfall and a Lorenz trajectory sampled at
  equal distances. Both can feed any combination of effects.
  `fractal.ts` runs the public JUL1A orbit recipes against this live image,
  from the quadratic spiral to a folded Burning Ship and cubic islands.
  Additional orbits use powers up to eight, Newton basins, a second-order
  Phoenix recurrence and a rational Magnet map. The WebGL 2 fragment shader
  in `orbit-pass.ts` uses the same camera, palette and music inputs and
  reads the mixed video texture directly. With Trails on, each moving
  fractal frame samples the previous one in a rotating flow field. Bass
  expands it and midrange bends it. Clear, a new scene or a changed input
  discards the history. Software fallback uses the canvas trails.
- `filaments.ts` injects two audio channels into a GPU field. Two render
  targets exchange roles each frame. The display pass samples three
  coarser levels for glow and applies a sharper, split-color exposure.
  Display highlights stay out of the next frame. Shake, rotation and
  brightness all come from the selected model and authored dials.
- `signal.ts` adapts a selection of Glitch & Bash programs and analog
  VideoRack performances. It processes scanlines, blocks, motion estimates
  and delayed chroma. `video.ts` finishes with Toaster's video programs and
  timing math. Thirteen new feedback programs displace the previous frame across
  a 48 by 36 grid. These are bounded Canvas implementations of the effects.
  Resolution adapts to the device. They do not require the simulator's
  GPU renderer, water masks or full settings registry.
- `live.ts` owns the silent video feed and outgoing session. Studio supplies
  fitPicture, StreamPicture, SweepClock, streamSizes and the WHIP client.
  Phosphor uses the public sidechain-capture helper for tab audio.
- `model.ts` owns validated dial values, pins and document history.
  `studio.ts` hosts Studio Desktop and the transport. `editor.ts` uses Core
  controls for the viewfinder, exact fields, selectors and Explorer. The
  stage takes no input and controls never write the live offsets to history.

Run `node --test tests/sdk-phosphor.test.mjs` for isolated model, orbit and
signal tests. Run `npm run test:sdk:studio -- --keep --check --browser` to
type-check the installed consumer and exercise its HTML in muted Chrome.
Phosphor runs at 1420, 390 and 320 pixels. Run
`node tests/sdk-phosphor-orbits.mjs` after building the example to verify
movement across all three Flux looks and held 1080p, 4K and 8K fractal
frames with software WebGL 2. See [hardware timing](PERFORMANCE.md)
for the RTX 3060 results, method and reproduction commands.

For the source walkthrough, preset families and exact differences between
Winamp, MilkDrop and this example, read the [field guide](FIELD-GUIDE.md).

## Audio credit

_Afterglow_ is an original 32-second electronic instrumental generated for
this example with OpenAI Sound. The bundled MP3 has short fades at the two
ends to soften the repeat boundary.

## Embed the visualizer

Import `@phosphor/sdk/visualizer` to register `<phosphor-visualizer>`. It draws
a silent light field by itself. It uses the size of its container and exposes
the canvas as `::part(canvas)`. Set a height for a full window or leave it at
the default 16:9 aspect ratio.

```ts
import "@phosphor/sdk/visualizer";
import { dials, looks } from "@phosphor/sdk/model";
import { MusicSensors } from "@phosphor/sdk/music";

function mountLight(
	parent: HTMLElement,
	context: AudioContext,
	tap: AudioNode,
) {
	const view = document.createElement("phosphor-visualizer");
	view.scene = { ...dials.defaults, ...looks[0]!.values };
	view.openSignal = () => new MusicSensors(context, tap);
	parent.append(view);
	return view;
}
```

Pass an existing tap from the host’s audio graph. Keep the factory stable
across renders. A reader implements `read(trace)` and `close()`. The element
releases it on pause, tab hide, replacement or removal. A fresh reader opens
when motion resumes. The host keeps its transport, output and audio context.
Replace `scene` to change looks without replacing the canvas.

By default the element follows the system’s reduced motion preference.
Use `paused` to hold a frame, or set the property to `false` for an explicit
resume. Removing the element stops it. Call `close()` if the host shuts down
while the element stays mounted. A rendering failure stops the loop and
dispatches `phosphor-error` with the cause in `event.detail`.
