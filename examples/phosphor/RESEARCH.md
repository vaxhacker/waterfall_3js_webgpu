# What to keep from MilkDrop

Pick **Liquid helix** and **Afterimage**. Play a track. Watch the paths
traced by the brightest points as the mids change the direction of the
feedback. Switch Toaster to **Riptide** without changing the track or the
sculpture. The same light now moves sideways through ripples.

The [field guide](FIELD-GUIDE.md) follows the Winamp callback, both
MilkDrop sources, the author’s favorites and the waveform code survey.

## The collection

I studied the [MilkDrop 2 preset collection at the Internet Archive](https://archive.org/details/Milkdrop252kPresetCollection.7z).
The [item manifest](https://archive.org/metadata/Milkdrop252kPresetCollection.7z)
identifies the original 172,630,830-byte archive by SHA-1
`18a5a834f5694025a9456f5c7dca8b23338b6634`. The download matched.
The archive credits no single original source. Phosphor includes no preset
files, equations, third-party images or executable code from the archive.
The observations below informed new effects.

I listed the actual 7z directory, selected .mil and .milk files without
regard to case, streamed them in archive order and checked their lengths
and CRCs. This covered 546,303,513 uncompressed bytes. I counted 52,075
entries and 44,379 distinct byte strings after SHA-256 deduplication.
44,287 of the distinct files contained a [preset00] header. The archive's
catalog count and its title are poor denominators for feature counts.

| Pattern in a distinct file                                 |  Count | Application in Phosphor                                            |
| ---------------------------------------------------------- | -----: | ------------------------------------------------------------------ |
| Nonempty numbered per_frame line                           | 43,566 | Evaluate the chosen model once per picture.                        |
| Nonempty numbered per_pixel line                           | 30,676 | Vary the position of an earlier image across a grid.               |
| A bass, mid or treble variable, including attenuated forms | 40,817 | Use three real Sens0R inputs, each with a level and a trigger.     |
| An attenuated music variable                               | 30,104 | Let sustained notes and short attacks affect different properties. |
| An enabled custom shape                                    | 25,533 | Draw the sculpture as a fresh light source before feedback.        |
| An enabled custom waveform                                 | 17,698 | Keep the shape and its response independently selectable.          |
| A warp shader line                                         | 27,040 | Store the warped return between frames.                            |
| A composite shader line                                    | 26,940 | Keep the final blend out of the recursive image.                   |
| A decay assignment in code                                 | 16,516 | Treat the stored decay as a starting value.                        |

These are case-insensitive text matches on files with carriage returns removed.
Comments, default shader bodies and inactive sections can match. Counts overlap.
Byte comparison preserves whitespace changes and remixes. No expression was
evaluated. For the first two rows I looked for a numbered assignment at the
start of a line and a nonblank right-hand side. Shader counts only require
a numbered assignment. Shape and waveform rows use the enabled flags.

A second pass grouped the first filename of each distinct file by words in
the basename. Of 823 matches for fractal, Mandelbrot, Julia, Sierpinski,
Burning Ship or Multibrot, 706 mentioned music variables and 558 enabled
a custom shape. Of 1,520 names containing warp, vortex, spiral, swirl,
whirl or tunnel, 1,076 used per-pixel equations. Among 209 names containing
feedback, echo or delay, 160 did so. Names are hints about artistic intent.
An archive timestamp before 2010 also identified 20,449 distinct files,
15,461 of which used per-pixel equations. Timestamps can reflect file copies.

## From measurements to motion

I sorted the 44,273 stored fDecay values and selected the entries at the
floor of each fractional rank times the last index. The quartiles were
0.94, 0.98 and 1.00. The median of the warp subset was 0.98. The analogous
quartiles for zoom across 44,271 entries were 0.999514, 1 and 1.000509.
A lot can move while global zoom stays near one.

[Ryan Geiss's preset guide](https://www.geisswerks.com/milkdrop/milkdrop_preset_authoring.html)
explains decay and coordinate motion. His [MilkDrop 2 authoring guide](https://www.geisswerks.com/hosted/milkdrop2/milkdrop_preset_authoring.html)
explains the mesh, the persistent warp and the display composite. The
example makes three choices from those observations.

1. Use 94%, 96% and 98% returns. Studio's videoEffectUniforms raises gain
   to the elapsed number of sixtieths. At 98%, an isolated channel takes
   about 0.57 seconds to halve at the nominal rate. Repeated injection,
   tint rotation and quantization can change what the eye sees.
   Tape mirror uses 30 nominal frames per second. It takes about 1.14 s
   to halve a channel. The recursive buffers retain fractional values.
2. Compute displacements at the vertices of 48 by 36 cells and interpolate
   between them. Liquid helix turns two arms. Cathedral splits eight.
   Riptide crosses horizontal and vertical waves. Event horizon contracts
   rings. Tidal bloom fans out five lobes. Undercurrent combines radial and
   sideways motion with the shorter return. The radial and angular terms
   read the model's zoom, ripple, spin and angle each frame.
3. Keep three independent image histories for packet loss, television
   return and mixer feedback. A copy enters mixer memory before its
   final mix. Zeroing that mix clears its memory. Changing the orbit
   clears old returns. Compatible Toaster meshes retain their history
   while a radial transition blends the two motion fields over 1.7 s.
   The visible scene dissolve stays outside the feedback loop.

## A single preset up close

The archive also holds [a Fibers variant by raron and flexi](https://archive.org/details/md_raron_flexi_milkdrop_fibers_07_shortening_on_the_green_channel).
The 23,726-byte .milk file matched its [metadata](https://archive.org/metadata/md_raron_flexi_milkdrop_fibers_07_shortening_on_the_green_channel).
Its initialization comments date the original idea to 5 February 2007.
It enables four 512-sample custom waves, disables the four shapes and
keeps global zoom at unity. Its warp uses local changes in a blurred
image to move color channels separately. The display pass is simple.

**Fiber optics** uses a different construction. It takes four neighboring
luminance samples from the previous frame, moves red and blue in opposite
directions across an edge, and sends green along the edge. The whole
image also moves through a gentle four-lobed warp. High notes in **Signal
break** widen the separation. The signal never alters the saved preset.

## Inside the presets

The second pass looked at 5,003 distinct files chosen by filename and a
regular sample of the remaining entries. I used the preset text to trace
the individual cases below. The IDs are zero-based positions in the 7z
listing after filtering to .mil and .milk files, before deduplication.
Line numbers count physical lines, including blank assignments. The IDs
refer to the specific [archive above](https://archive.org/details/Milkdrop252kPresetCollection.7z).
These are static observations. A preset can leave an impressive amount of
code in a disabled slot.

### How a waveform turns into a waterfall

- **18490 and 18495, Geiss, Waterfall**. The 1.02 file carries a 2002
  modification date. The later file is four times as large. Both describe
  nearly the same movement with one spatial equation. It stretches the
  return vertically by roughly 1.10 in the center and 1.035 at the edges.
  The global zoom stays at one. **Spillway** backtraces a sheet of light,
  increasing speed with depth and softening it near either bank. Pick
  **Living wall** to see what that does to a strand of Silk.
- **18494, Geiss, Waterfall (Living Wall Mix)** keeps the velocity profile
  but feeds it three shapes along one edge. **13565, Fed + Geiss,
  Waterfall** lays out 512 spectrum samples and varies both axes. The
  custom warp drains a fixed amount of brightness despite the stored
  decay setting. The practical lesson is to audition different source
  shapes against a fixed return before adding more motion parameters.
- **25539, martin, royal waterfall**, lines 241–266. An eight-event counter
  changes a target angle, then eases toward it. The display stage combines
  reflected samples. **Royal current** stores one asymmetric sheet and mixes
  in a horizontal reflection only for display. **Switchback** counts Sens0R
  bass crossings and eases the mesh direction through quarter turns.
  The original preset's moving-peak detector is absent.
- **14897, Flexi + Geiss, milky cascade**. The warp sharpens some channels
  and erodes others. The composite treats the preceding colors as spatial
  information. **51990, Geiss, Reaction Diffusion 3 (Lichen Relief Mix)**
  goes further with separate diffusion scales and surface lighting. In
  **Silver relief**, luminance differences displace the displayed image
  and a moving light catches the edge. The stored colors remain unchanged.
  This compact pass approximates relief without a chemical simulation.

The **WaterfallSim** look is an original tribute. Three curtains leave
different heights. Their fall distance grows with the square of flight
time. A packet departing the lip follows the same curve as the thread
under it. Spray follows a second ballistic arc at the pool. Ripples spread
in perspective. An aperture hangs behind the main curtain. The Falls
sculpture still moves with Toaster off. **Ice shelf** adds a refracting
Mandelbrot close-up above the water.

### Geometry and feedback

| Archive case                                                                     | What the active stages do                                                                                                    | Phosphor decision                                                                                                                                     |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 16027 · Flexi, lorenz attractor, lines 198–277                                   | A 495-point wave is disabled. 179 triangle instances advance along a trajectory by similar distances.                        | Integrate the Lorenz system once, discard the opening transient and sample 4,096 points by distance. Use a projected ribbon for **Butterfly engine**. |
| 29717 · raron, sierpinski bermuda triangle of sound 2, lines 64–120              | Two spectrum waves walk three affine maps. Index and band levels influence color.                                            | Inspect the point equations before treating a spectrum flag as evidence of a plotted spectrum.                                                        |
| 15971 · flexi, julia vs. sierpinski, lines 243–483                               | Four textured shapes reproject an earlier image. A cubic map advances across frames and channels sample different positions. | Keep time-recursive returns separate from the escape-time lens. A single frozen frame cannot demonstrate recursion.                                   |
| 00925 · 27_super_goats, mandelbrot, lines 230–303                                | A counter changes the view after groups of attacks. A short orbit loop feeds displaced color samples.                        | The music model can steer the field without changing a saved fractal target.                                                                          |
| 25410 · martin, mandelbulb slideshow_001, lines 280–304 and 349–447              | The shader stores candidate depths in channels and refines neighboring samples over time.                                    | This would need a depth buffer with its own lifetime. Phosphor currently supports planar complex maps and projected curves.                           |
| 33659 · shifter, artefact echo                                                   | Three band clocks move local centers. Each center combines radial and turning forces.                                        | **Three eddies** computes three moving centers and limits the influence of each to a disc with a smooth edge.                                         |
| 20229 · Hexcollie, Telek n Zylot, Knotwerk Fractal and 34095 · shifter, jellybox | Diamond or edge regions steer the return differently from the middle. Jellybox also combines a reflected image on display.   | **Looking glass** blends 40% reflected light after saving the frame. **Knotwork** uses it to weave the two Lorenz lobes.                              |

### Musical memory

A band reading alone cannot tell whether the loud note started now or a
second ago. Sens0R already provides that distinction. Phosphor advances
the following state on audio slices, even if the display misses a frame.

| Model      | Cases inspected                                                                                                                       | Behavior                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flywheel   | 23927 · LuxXx, Beat Machina II, lines 282–335 and 03320 · Aderrasi, Anchorpulse, lines 68–80                                          | Integrate squared bass level and midrange into a phase. Each crossing adds speed that coasts down in 260 ms. The sine turns the picture as the cosine folds it. |
| Switchback | 21995 · Illusion & Unchained, Breathing In, lines 62–125 and 15088 · flexi + nitorami, beat explorer, lines 296–321                   | Use held choices between strikes. Alternate the sign and size of the turn on four steps. Ease the separate eight-strike change over 240 ms.                     |
| Echo line  | 23146 · Krash, cardiac rhythm, lines 72–79, 15702 · Flexi, fractal flower, lines 75–88 and 18204 · Geiss, Liquid Beats, lines 223–245 | Shape a single event twice. The first 170 ms push outward. A quieter reverse arc starts at 185 ms and ends at 430 ms. Midrange weights the return.              |

On seek, source change or a gap longer than the available sample history,
the phase, counter and pending return reset. The trigger envelope can
still light the meter after an attack. Only a zero sensor age advances
the counter. At zero Strength all derived signals are disconnected from
the picture. The models make no tempo or beat-grid estimate.

## Diving into the orbit

The first five choices come from Studio's public orbitRecipes. The Canvas
pass in fractal.ts extends the recurrence with folds before and after
squaring, conjugation, a delayed term, higher powers, root finding and a
rational map. Newton basins use the limiting root angle and convergence
time. For escaping orbits the logarithmic correction depends on the power.
See [smooth coloring and escape time](https://www.beltoforion.de/en/recreational_mathematics/mandelbrot.php).

For each of 29 pictures I searched near its starting center, sampled a
five-by-five grid at successive powers of four and followed late escapes
or slow convergence. The score rewarded a spread of iteration counts at
multiple scales and penalized large moves away from the starting center.
Only the two coordinates travel with each recipe. The renderer approaches
the destination by a factor of two per stop. It adds nine iterations per
stop and reduces the working raster for expensive orbits. Magnification
uses ordinary double precision. Depth 16 adds 65,536× to the recipe's own
zoom. The independent Zoom control and live model can shift that further.

The six additional Picture traps use opposite starting points from six
even-power Julia maps. Negating the initial point gives the same next
iterate for each of these maps. The trap measures distance to a point,
the axes, a ring, a diamond, the diagonals or a grid. The associated
complex coordinate supplies a mirrored texture lookup into the actual
input picture. Proximity sets how much of that sample replaces the
ordinary lens. Like the [playground in Geiss's favorites](FIELD-GUIDE.md#the-workshop-behind-the-favorites),
this keeps a running minimum. Sampling the input at that visit is an
original Phosphor treatment. Refraction at zero removes the displacement
and the texture lookup, leaving the contour light.

## Audio and public SDK boundaries

[Browser capture](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia)
requires a user gesture and the selected surface may supply no audio.
[Chrome's sharing controls](https://developer.chrome.com/docs/web-platform/screen-sharing-controls)
allow a page to request a tab and exclude system sound. The SDK's tabAudio
also checks the reported surface and drops video and unused tracks.
Phosphor never connects the selected stream to the speakers, records it,
or persists it in a look. Use material you have permission to visualize.

There is no Spotify or YouTube API integration. The [Spotify Developer Policy](https://developer.spotify.com/policy)
restricts synchronizing recordings to visual media. The [YouTube API developer policies](https://developers.google.com/youtube/terms/developer-policies)
restrict separating audio from API content. A generic sharing picker offers
no guarantee for either player. Browser support, source restrictions and
permissions still apply. The test uses a synthetic MediaStream.

The SDK could make this example smaller by exporting SceneSensor with just
its four timing fields, the image-space orbit raster independent of the
editor, and Bash patch data independent of the full settings registry.
For now the example uses the public class and typed program data. The
installed consumer checks still exclude the simulator application, GPU
renderer and full settings registry.

## Video, tab audio and output

WaterfallSim's Tab audio button in `packages/waterfall-core/src/ui/input-source.ts` uses
`packages/waterfall-core/src/sim/input-source.ts`, which calls the public
`@waterfallsim/studio/scene/sidechain-capture`. Phosphor calls the same
tabAudio and tabFailure functions directly. They let the player keep
its own playback clock and route only a passive tap to Sens0R. This
avoids coupling the example to the simulator's Input analysis graph.
The separate video gesture requests a silent picture and checks the
selected surface. The audio helper deliberately stops its video track.

The public Studio package supplies the fitting, sweep clock, broadcast
size, outgoing frame, Twitch ingest constant, negotiation and connection
loss handling. The example owns the two sources and the stop controls.
The full Broadcast controller expects FallsAudio, and the scene
crossfader imports the settings registry. Neither is necessary for
one local playback bus with an optional silent picture.

The SDK describes its Twitch WHIP endpoint as unadvertised.
[Twitch's published ingest guide](https://dev.twitch.tv/docs/video-broadcast/)
uses RTMP. The [OBS Quick Start Guide](https://obsproject.com/kb/quick-start-guide)
covers capturing a window and checking the audio mix before going live.
Phosphor does not perform a real broadcast in tests.
