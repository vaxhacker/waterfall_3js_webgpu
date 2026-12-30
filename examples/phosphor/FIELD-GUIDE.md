# Why the picture seemed to play the record

Try **Stereo tide** with **Stereo glass**. Play the same passage twice.
First turn Toaster mix to zero. The two strokes writhe on the waveform
and the center opens on a bass note. Now raise the mix to 86%. A stroke
continues to move across the screen after the sound that drew it ends.
Switch from Tape mirror to Riptide. Watch where the old lines change
direction first. Hold the picture, change the mix, then release Hold.

Three distinct timescales explain much of what I hear in those pictures.
A trace gives the ear a shape right now. A trigger can make one decision
that survives several notes. A warped return remembers the path that led
to the present frame. If every control follows the same loudness curve,
those distinctions disappear. This is an interpretation from source and
preset analysis. The Windows binaries were not run.

## See the movement in Phosphor

Select **Flux spiral** with **Julia glass**. Try a passage with a long
bass note and a second kick. Open **Sens0R** and watch the bass row.
Level can stay near the top while Hit falls back and rises again. A new
attack pushes the camera into the spiral. The camera pulls back briefly
and keeps turning as the note continues. Turn Strength down to zero to
isolate the path that Drift supplies.

Bring Strength back up and compare Trails at 0% and 86%. The waveform
comes from the same 480 pairs of samples in both cases. At 86%, the
WebGL pass carries old strokes across the new fractal. Neighboring rings
turn at different speeds and the bass pushes them out. A screen full of
lines can come from just two live strokes and a moving history.

**Flux phoenix** changes the recurrence itself. The previous point in
each orbit influences the next point. That memory lasts only for the
calculation of one pixel. Trails carry a separate history between frames.
**Flux prism** uses Porthole to wrap the incoming picture around a ring
trap. Try a video with one bright moving edge.

## How a single strike leaves descendants

Try **Split geode** with **Ricochet** and 92% Strength. At zero Trails
the two rims respond directly to the stereo samples. Raise Trails to
94% and watch what happens inside them. Each window reads a wider,
rotated region of the previous field. On the following frame the smaller
windows in that region contain still smaller copies. Hold the picture to
see the separate generations. A bass crossing changes which side leads.
The force supplied by Sens0R affects the size of the gesture and a delayed
answer draws the edge back. Changing models leaves the look in place.

This idea came from the textured shapes in
[Geiss's December 2013 favorites](https://www.geisswerks.com/milkdrop/favorite_presets_2013_12.zip).
Among 1,355 preset entries, 316 enabled at least one shape with its texture
flag set, and 155 enabled two or more. These are saved flags. Equations
could change them at runtime. In the 2.25c source, follow
`vis_milk2/milkdropfs.cpp` lines 2397–2416 to the history texture.
Rovastar, Loadus and Geiss's _Tone-mapped FractalDrop_ in the favorites
uses several textured shapes. Geode uses its own two masks in the
existing fragment pass. The [hardware results](PERFORMANCE.md) show
how this compares with adding an entire second orbit.

## What makes a dense image legible?

The [MilkDrop authoring guide](https://www.geisswerks.com/hosted/milkdrop2/milkdrop_preset_authoring.html)
describes a warp stage and a separate composite. The 2.25c source in
`vis_milk2/milkdropfs.cpp` lines 1095–1140 dispatches the warp, runs
the blur passes, then draws shapes and waves. That ordering gives a
designer a choice about which changes the next frame will inherit.

I checked the two stages separately across the same 44,287 distinct
header-bearing files. I joined numbered warp and composite rows in file
order, removed line and block comments and counted calls to tex2D, its
lod, bias and proj variants, GetPixel and GetBlur1 through GetBlur3.
The counts below are files. They describe text in the presets. Loops,
dead branches, macros and disabled shaders make this an unreliable
estimate of runtime GPU operations.

| Pattern                                                                    |  Files |
| -------------------------------------------------------------------------- | -----: |
| Both stages contain a shader_body marker                                   | 25,919 |
| Three or more sample calls in the warp                                     | 20,644 |
| Three or more in the composite                                             | 20,555 |
| Three or more in each stage                                                | 15,699 |
| Two or more distinct numbered blur references                              | 13,833 |
| A blur helper or blur sampler in each stage                                | 10,268 |
| Direct references to bass, mid, treb or attenuated variants in shader code |  6,008 |

Try **Velvet rift**. The inner pass uses repeated inversion and the
closest approach to a ring and axis to draw nested curves. The old
frame supplies a moving wake. Taking the largest red, green and blue
independently made the first version turn white. Comparing the overall
intensities preserves the hue of a brighter line. The outer pass uses
the unblurred image for thin edges, then reads three coarser mip levels
for a softer pool of light. Its highlights never re-enter the wake.

With **Glass loom**, the same display code draws two long audio traces
over a folded surface. **Double helix** adds a second fractal pass. This
is a convenient comparison when deciding how much detail to spend on a
live stage.

## Follow a single frame

### Winamp predicted when the frame would appear

The original public Winamp repository [was withdrawn in 2024](https://arstechnica.com/gadgets/2024/10/winamp-really-whips-open-source-coders-into-frenzy-with-its-source-release/).
The following observations are from a surviving community mirror at
`0954e03b3acbc11b6c90298598db6b6469568d72`. This is evidence for how the
interface works. It cannot certify the exact executable a listener used in 2001.

- [VIS.H, lines 5–26](https://github.com/alexfreud/winamp/blob/0954e03b3acbc11b6c90298598db6b6469568d72/Src/Winamp/VIS.H#L5-L26)
  lets a plugin request waveform and spectrum channels independently.
  Drawing latency and delay between callbacks have separate fields.
- [VIS.cpp, lines 679–787](https://github.com/alexfreud/winamp/blob/0954e03b3acbc11b6c90298598db6b6469568d72/Src/Winamp/VIS.cpp#L679-L787)
  shows the PCM helper reading the high byte of each interleaved sample,
  grouping 576 values per waveform channel. Mono can fill both ears.
  At 44.1 kHz 576 samples cover about 13 ms.
- [The render loop](https://github.com/alexfreud/winamp/blob/0954e03b3acbc11b6c90298598db6b6469568d72/Src/Winamp/VIS.cpp#L369-L441)
  requests data for output position plus the plugin's latency estimate.
  The [timestamped ring](https://github.com/alexfreud/winamp/blob/0954e03b3acbc11b6c90298598db6b6469568d72/Src/Winamp/VIS.cpp#L528-L595)
  searches by absolute time difference. In this revision the index
  advances before the selected position is saved. That makes a claim of
  sample-perfect nearest-frame synchronization unwarranted.

### MilkDrop had different ears for traces and equations

[Ryan Geiss's original downloads](https://www.geisswerks.com/milkdrop/)
include [1.04b](https://www.geisswerks.com/milkdrop/milkdrop_104b_src.zip)
and [2.25c](https://www.geisswerks.com/milkdrop/milkdrop_225c_src.zip).
These archives give the following reproducible reading order. The source
roots are `milkdrop_104b_src` and `vis_milk2`. Line numbers in the table
refer to the published files, including comments.

| Step             | 1.04b                                        | 2.25c                                        | What reaches the picture                                                                                                                                         |
| ---------------- | -------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host contract    | vis.cpp 44–61, 177–182                       | vis.cpp 56–77, 262–267                       | Two waveform channels and zero host spectra. The callback delay field changed from 0 to 10 ms.                                                                   |
| Frame clock      | pluginshell.cpp 1366–1374, 1620–1725         | pluginshell.cpp 1609–1617, 1895–2000         | The plugin estimates its display rate and requests about one frame of lead.                                                                                      |
| Spectrum         | pluginshell.cpp 1728–1788                    | pluginshell.cpp 2003–2064                    | The plugin computes an FFT per ear for spectrum waves before aligning the traces.                                                                                |
| Trace            | pluginshell.cpp 3099–3244                    | pluginshell.cpp 3353–3499                    | A multi-resolution comparison with the previous waveform can shift each ear independently to stabilize a 480-sample drawing.                                     |
| Equation inputs  | plugin.cpp 5471–5530                         | plugin.cpp 9510–9569                         | A separate FFT takes the aligned left waveform. Three sums cover bins 0–84, 85–169 and 170–255. Fast and long averages produce the level ratios sent to presets. |
| Preset authoring | milkdropfs.cpp 453–458, 1740–1745, 1792–1797 | milkdropfs.cpp 484–489, 2489–2494, 2531–2536 | Frame, shape and wave equations can act on the same six band values in different ways.                                                                           |

An isolated right-channel event can drive a right waveform while barely
touching those equation variables. The shell also computes pitch-spaced
band summaries. Following the assignments to the expressions is what
reveals which measurement actually matters.

Phosphor keeps the useful split. Its three Sens0R instances measure stereo
energy. The **Stereo glass** model also draws 480 simultaneous sample
pairs from the same 576-sample tail. One rising crossing steadies both
ears together. Opposite-polarity samples pull the pen in different
directions. Hold owns a copy so the audio can keep advancing. No
normalizer or second onset detector is involved. There is no new audio
connection for the trace.

### The return was a drawing surface

In 2.25c start at `milkdropfs.cpp` line 752. At 1048 motion vectors
mark the previous surface. At 1089 the mesh receives its blend weights.
Fixed or programmable warping transports the old light. Custom shapes,
custom waves and the stock wave inject new material. A later display
pass can reflect, re-light or color the image. A display reflection that
stays out of the return will never multiply into a hall of mirrors.

| In vis_milk2                                       | What to inspect                                                            |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| state.cpp 540–592, 1264, 1553                      | Initial values, preset import and compilation of expressions.              |
| milkdropfs.cpp 1239–1365, 1514–1548                | How a grid of short vector strokes reads the preceding coordinate field.   |
| milkdropfs.cpp 1764, 1931–1939, 1949, 2173         | Where the motion fields meet, then how the previous image is sampled.      |
| milkdropfs.cpp 2298, 2579, 2765                    | Separate sources of geometry, each with its own possible audio dependency. |
| milkdropfs.cpp 4050, 4372 and plugin.cpp 9572–9635 | The two display paths and generated shader defaults.                       |

Both source versions default to 30 fps and 0.98 decay, subject to
configuration and preset overrides. The continuous approximation for
the generated warp leaves 0.98 raised to 30, about 55%, after a second.
The packed fixed path can instead use 249/255 per picture. See
`pluginshell.cpp` 1024–1026, `state.cpp` 540–578 and `milkdropfs.cpp`
1964–2012 in 2.25c. The half-life of a channel can change dramatically
when a port assumes twice the frame rate.

**Tape mirror** runs the SDK's return math with a 30 Hz reference and a
horizontal reflection applied after saving the return. Other programs
retain their original 60 Hz reference. All Toaster feedback now uses
bilinear sampling and two floating-point buffers at the bounded pass
resolution. The single-frame output is still eight-bit. A test injects
a flat value of 20, switches to black and checks for 11 after one second
at each of 30, 60 and 120 fps.

### A change of preset could steer an existing trail

In 2.25c `plugin.cpp` 7833–7953 builds directional, plasma or radial
arrival maps. The load path at 7993–8147 can stage shader work over
several frames. During a blend each grid vertex has a local clock and
the old and new sampling coordinates move together. A preset rating
influences selection. It has no direct role in the shader.

The defaults changed considerably. Read `plugin.cpp` 630–637 in 1.04b
and 937–944 in 2.25c alongside `milkdropfs.cpp` 679–683 and 793–797.

| Default                               |                 1.04b |                     2.25c |
| ------------------------------------- | --------------------: | ------------------------: |
| Manual blend                          |                 1.1 s |                     1.7 s |
| Automatic blend                       |                   8 s |                     2.7 s |
| Nominal time between automatic starts | 16 to just under 21 s | 18.7 to just under 28.7 s |
| Automatic loudness cuts               |                    On |                       Off |

Phosphor uses a 1.7 s radial handoff when switching between compatible
mesh programs. Both displacement fields continue to move. The visible
finish switches immediately. Geometry, palette, orbit and signal-chain
changes still reset memory. Ordinary scene changes retain a short
image dissolve. There is no automatic DJ or forced track change.

## Which presets to dig out

Three collections answer different questions. The [2001 community listing](https://milkdrop.org/presets/collections/milkdrop-co-uk-2001-all/)
shows 653 early files. [Geiss's December 2013 favorites](https://www.geisswerks.com/milkdrop/favorite_presets_2013_12.zip)
show one author's selection and development folder. [NestDrop's account of its curation](https://thefulldomeblog.wordpress.com/2020/02/21/nestdrop-presets-collection-cream-of-the-crop/)
describes a 9,795-preset VJ selection from about 52,000. These are
different perspectives on a community, with no universal popularity
ranking. [Martin's own collection notes](https://getwacup.com/community/index.php?topic=2158.0)
explain why a familiar name can hide fixes for faster GPUs.

The favorites ZIP contains 1,355 .milk entries, including 26 in
development, 18 under _broken_maybe, five requesting fast hardware and
three requesting a fast song. Across the whole ZIP, 454 entries match
an archive hash, 841 more have only a case-insensitive filename match
and 60 have neither. The last category is relative to the first retained
name for each archive hash. Two names can share one body. Geiss's
development and commented versions of the kaleidoscope template both
match archive ID 15983 exactly.

### The recognizable families

- **Geiss, Liquid Beats**. Six names in the favorites. Archive 18204
  matches by hash. Its warp takes the strongest channel across three
  scales. In the archive the Jelly and Metal Jelly variants keep the
  same frame and warp records and change the finish. Try Silver relief.
- **Eo.S., Glowsticks**. Sixteen names in the favorites. Archive 12270
  carries four 512-sample waves drawn as two lines and two trains of
  dots. A counter reverses motion on every other detected beat. Try
  Switchback with a fixed look and listen across several attacks.
- **Flexi, Lorenz**. Five names. The attractor, an accidental shader-lock
  mashup and a later embossed variation illustrate how a trajectory can
  survive changes to the way light returns. Try Butterfly engine.
- **Geiss, Waterfall**. One exact title in the favorites, matched to
  archive 18495 by name only. Follow the spatial equation in the
  [Waterfall comparison](RESEARCH.md#how-a-waveform-turns-into-a-waterfall).
- **Unchained, Beat Demo**. Five variants in the favorites. A preset can
  remember a count or the last direction and use that choice until the
  next event. The drawing can keep moving while the choice stays fixed.

### The workshop behind the favorites

These are physical line numbers within the favorites ZIP. Archive IDs
are given only for verified byte matches here.

| File or fragment                                                      | Detail worth stealing as an idea                                                                                                                                             |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| flexi, kaleidoscope template, 15983                                   | Lines 267 and 281 separate a slowly darkening Julia return from a mirrored display coordinate.                                                                               |
| Flexi, swimmer fractal template, the freedom of torusland             | Lines 305 and 311 combine three transformed samples into a single channel, then wrap and translate it on display.                                                            |
| Geiss, Game of Life, 18146                                            | Lines 230–241 treat a color channel like a cell grid and sample its eight neighbors. History can store a simulation.                                                         |
| martin, orbit trap playground, while loop                             | Lines 326–353 bound the iteration and remember the closest approach to a point. A very small change in the trap can change a filament without changing the outer silhouette. |
| martin and flexi, polynomial rheotomic in mandelbox code, diag side 2 | Lines 261–307 use green and blue as inputs to a distance calculation and compare neighboring estimates. Reading those channels as final colors would lose the mechanism.     |
| Flexi, motion blurred moebius fractal, early alpha version, 16269     | The mirrored expression at line 287 is commented out. The active return at line 291 wraps the coordinate and retains 94%.                                                    |

## How much of the archive draws audio directly?

Start with the [archive methods and checksum](RESEARCH.md#the-collection).
Of the 44,287 distinct byte strings carrying a preset header, removing
line-end differences alone left 44,287. Trimming and dropping blank
lines left 44,193. Comparing only normalized ordered program records
gave 39,404 nonempty groups and 36 files without such code. This pass
lowercases, removes trailing line indices, comments and disabled slots
and ignores ordinary dial settings. Two files in one group can look
quite different.

Among these header-bearing files 17,650 enabled at least one wave.
Only 5,653 mentioned input samples in an active wave's point equations.
Of those, 3,334 referenced spectrum data and 2,415 waveform data,
with 96 using both. A simple forward scan of assignments found a path
to x or y in 4,607 files. The scan can miss control flow or count a
value that gets replaced later. A further 2,154 stored sample references
only in inactive wave slots. All counts are files, never individual waves.

Check **26560, Mr_Zoolook, Pinwheel**, lines 64–86 for simultaneous
left and right samples displacing an ellipse. Compare **34555, shifter,
Y.A.K.**, lines 82–143, where one spectrum wave really drives a flower
and the next spectrum-enabled wave omits both inputs. That distinction
informed Stereo glass. Phosphor implements original, bounded behaviors
and never executes a downloaded preset.
