# Low renderer review

WaterfallSim keeps separate rendering paths for constrained devices and high detail. The original eight-scene measurement isolates changes to terrain, reflection meshes and shadows. The second run adds the rest of the low-profile changes. Their results overlap.

## Combined playtest build

The second run rendered **900 frames** on the same two-thread software WebGPU adapter. Each of the ten scenes ran for 15 frames in both builds and all three profiles. The first three frames per scene warmed the renderer. The comparison enables the depth prepass, fixed shadow reuse, smaller reflection meshes, reduced bird geometry and the compact pool reflection where eligible. Mirror-like liquids, warped worlds and photo output retain the detailed reflection. High and Ultra keep their detailed paths.

The total is the sum of the ten scene medians, giving each scene equal weight. The 95th percentile pools the 120 warm samples for each build and profile. Times measure preparation through GPU queue completion. These runs shared the CPU with other work, so use them to find expensive scenes and compare paths. Hardware frame rates, including those of the intended office PCs and phones, still need separate measurement.

| Profile | Total ms before → after | Change | 95th percentile ms |
| --- | ---: | ---: | ---: |
| Ultra light | 5014 → 3004 | -40.1% | 661 → 475 |
| Battery | 13119 → 6419 | -51.1% | 1782 → 962 |
| Laptop | 16242 → 9801 | -39.7% | 2149 → 1289 |

Warm frame time per scene in milliseconds, before → after.

| Scene | Ultra light | Battery | Laptop |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary | 621 → 330 | 1550 → 772 | 1914 → 1169 |
| A Fire in the Snow | 541 → 338 | 1356 → 673 | 1794 → 1012 |
| Hemp Garden | 505 → 262 | 1669 → 640 | 1974 → 1040 |
| The Two Operators | 634 → 383 | 1717 → 785 | 1920 → 1186 |
| After Closing | 126 → 80 | 480 → 244 | 520 → 325 |
| Rain on the Desktop | 337 → 249 | 978 → 493 | 1084 → 588 |
| Liquid Mandala | 549 → 464 | 1415 → 967 | 1882 → 1280 |
| Rainforest A.M. | 591 → 305 | 1568 → 673 | 2023 → 1106 |
| The Birds Answer First | 605 → 329 | 1283 → 650 | 1685 → 1136 |
| Clear Return | 504 → 264 | 1104 → 522 | 1445 → 960 |

For a picture check, the two builds presented matching camera and simulation times. Mean absolute RGB change, averaged over the ten final frames, was 1.00 levels on Ultra light, 1.02 on Battery and 0.03 on Laptop out of 255. The fraction of pixels changing by over ten levels in any channel averaged 4.19%, 4.31% and 0.09% respectively. The greatest change was Hidden Sanctuary on Battery (9.52%), where a 960-pixel view uses the cheaper pool reflection. The 1,100-pixel Laptop comparison keeps the planar pool pass. Use `--indices=0,73,28,235,297,362,33,80,259,263` in the commands below to reproduce the ten-scene selection.

## Original eight-scene study

## Method

Dawn identified the Vulkan fallback adapter as Mesa 25.2.8 llvmpipe
with LLVM 20.1.2. This Linux run used two llvmpipe threads. The runner
stepped the live settings, sidechain, camera and physics at the selected
device profile's simulation interval. It measured each frame
from preparation to queue completion. Each scene had three warm-up frames
followed by twelve samples. That gave 720 frames across three profiles,
eight scenes and two revisions. Each world started with a fresh stage
and reused the renderer. The last frame was read back after timing. Material
loading, PNG encoding, the optional coverage probe and the first pipeline compilation
are outside the warm medians. Shared host load, JIT work and driver scheduling
add noise, especially to individual maxima.

These are costs on a CPU software rasterizer. They do not estimate real-time
FPS, battery draw or tail latency on an integrated GPU. The harness serializes
submission and completion. Browser compositing, UI, networking, input latency
and overlapped frames need separate testing on physical devices.

| Profile | Internal pixels | Presented pixels | Material atlas | Tick | Sun shadows |
| --- | --- | --- | --- | --- | --- |
| Ultra light | 429 × 241 | 640 × 360 | 512² | 24 Hz | Off |
| Battery | 960 × 540 | 960 × 540 | 512² | 24 Hz | Off |
| Laptop | 1100 × 619 | 1100 × 619 | 1024² | 30 Hz | Scene setting |

The viewport was 1920 × 1080 at DPR 1. Both revisions used the same selected
presets, source maps, simulation steps, output size, reconstruction, detail
and post-processing budget. The original renderer was measured with the new
test harness. The renderer revisions preserve both internal and display
resolution.

## Warm frame time

Each cell shows the original followed by the revision, in milliseconds
unless labeled otherwise. The last four rows summarize the eight scenes.
The pooled percentiles, submission medians and counts use 96 warm frames
per profile. The submit interval starts after simulation preparation and
ends when the CPU has handed the frame to Dawn.

| Scene | Ultra light | Battery | Laptop |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary | 715 → 473 | 1,486 → 963 | 2,314 → 1,315 |
| A Fire in the Snow | 569 → 518 | 1,146 → 926 | 1,702 → 1,044 |
| Hemp Garden | 623 → 424 | 1,408 → 907 | 1,983 → 1,141 |
| The Two Operators | 760 → 590 | 1,534 → 958 | 2,117 → 1,281 |
| After Closing | 139 → 105 | 426 → 276 | 549 → 363 |
| Rain on the Desktop | 352 → 334 | 855 → 493 | 1,141 → 651 |
| Liquid Mandala | 622 → 512 | 1,330 → 931 | 1,938 → 1,493 |
| Rainforest A.M. | 675 → 501 | 1,629 → 939 | 2,139 → 1,143 |
| **Change in sum of medians** | −22.4% | −34.9% | −39.3% |
| P95 elapsed | 811 → 600 | 1,640 → 990 | 2,331 → 1,521 |
| Median submit | 1.83 → 1.85 | 1.89 → 2.05 | 1.89 → 1.89 |
| Submissions above 20 ms | 12 → 15 | 25 → 31 | 10 → 13 |

The end-to-end medians and upper percentiles improved in this sample.
CPU submission still showed occasional long stalls. A Fire in the Snow also
needed roughly 5–7 ms of preparation on many frames. Browser and physical
adapter measurements are necessary before drawing conclusions about
sustained frame pacing. In particular, the extra draws can have a different
tradeoff on a tile-based mobile GPU or a CPU-limited browser.

Dawn warned about a pre-existing zero-height compute dispatch on the last
mip of the 2:1 compact sky panorama. Both sides ran the same upload path.
No WebGPU validation errors were reported.

## What changed

- The first triangles cover the pool bed and ridge. A cheap depth fill lets
  the depth test reject hidden wet rock fragments before the material work.
  This reuses the existing vertex pipeline, less-equal test and attachments.
  The shaded draw retains its original order and vertex IDs. Reflections
  on Low and miniatures keep their single bank draw. High and Ultra fill
  depth completely, in the main view and the reflection.
- Low skips the fill below 65,536 internal pixels or above 18 solid vertices
  per pixel. Above six per pixel and with at least 35° vertical field of
  view, the depth draw favors foreground blocks. The camera direction and
  existing block bounds determine which groups are near. The half-metre
  overlap around the origin keeps the middle ledges. Nonlinear projections
  retain a full fill. A narrow lens also keeps the full fill because distant
  rock can cover the frame. These thresholds are measured heuristics.
- The Low planar mirror and local probe can use a second index list for
  the five rock scans. Nearby vertices with similar normals and texture
  coordinates share an original vertex, while duplicated positions at UV
  seams stay fixed. Degenerate triangles are removed. This uses 80,244
  indices instead of 195,447 per set of five scans. The 160,488-byte GPU
  buffer is built once on demand and shared by transition partners. A
  standalone Node command-device check on this host took about 14 ms on
  its first build. Cold cost on a slower CPU remains a risk. There is no
  new network asset or render pipeline.
- Main camera rocks, foliage, sunlight, collisions, miniature views,
  photographic exposures, High and Ultra retain their original indices.
  A trial applying stronger simplification to the main view changed 6,707
  pixels by more than eight channel levels on a 640 × 360 opening frame.
  That approach was discarded.
- A changing wind value alone no longer refreshes the light map in a bare
  landscape. A Fire in the Snow animated wind while there were no plants to
  bend. Animated foliage still refreshes. Low also reuses the existing fixed
  sun-depth path after a second animated refresh with the same light in an
  ordinary gorge. The 1024² copy costs 4 MiB when active. Only one stage
  sharing those assets can reserve it. It is released on light, terrain or
  shadow configuration changes.

## Coverage and geometry

The optional `--bank-cost` probe replays the final camera's bank draws
after presentation and timing. It keeps the actual vertex shader, camera
uniforms, draw ranges and depth comparison. An additive fragment output
increments a material or depth channel on surviving samples. No counter
saturated. These are counts passing the depth test in a bank-only replay.
Hardware early rejection, quad helpers, tile stores and actual fragment
invocations can differ.

The table compares material samples without priming against the selected
priming strategy. Percentages give the reduction.

| Scene | Ultra light | Battery | Laptop |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary | 542,386 → 126,403 (77%) | 2,719,328 → 516,901 (81%) | 3,571,238 → 679,036 (81%) |
| A Fire in the Snow | 555,076 → 124,748 (78%) | 2,782,780 → 497,412 (82%) | 3,654,158 → 653,292 (82%) |
| Hemp Garden | 636,156 → 133,363 (79%) | 3,189,714 → 668,885 (79%) | 4,190,429 → 878,448 (79%) |
| The Two Operators | 516,551 → 153,470 (70%) | 2,589,470 → 501,748 (81%) | 3,401,522 → 658,952 (81%) |
| After Closing | 320,358 → 103,762 (68%) | 1,609,173 → 520,776 (68%) | 2,087,606 → 681,881 (67%) |
| Rain on the Desktop | 369,286 → 106,986 (71%) | 1,851,598 → 391,911 (79%) | 2,432,138 → 514,821 (79%) |
| Liquid Mandala | 506,052 → 103,410 (80%) | 2,537,049 → 518,535 (80%) | 3,334,638 → 681,051 (80%) |
| Rainforest A.M. | 537,980 → 185,785 (65%) | 2,696,653 → 510,329 (81%) | 3,541,536 → 670,242 (81%) |

A separate command-device replay used the same ticks, cameras and settings
with `tests/gpu-commands.mjs`. For each draw, multiply vertex count or index
count by instance count, then sum the result for the frame. These counts
include all passes. An index reference does not imply a separate vertex
shader invocation.

| Warm mean per frame | Ultra light | Laptop |
| --- | ---: | ---: |
| All submitted references | 6.47M → 6.11M | 8.53M → 7.34M |
| Main and reflection scan indices | 4.31M → 3.35M | 4.31M → 3.35M |
| Sun geometry | 0 → 0 | 2.06M → 0.96M |
| Added depth vertices | 0.60M | 0.86M |
| Draw calls | 52 → 78 | 54 → 61 |

For example, the bare fire scene avoided 4.76M warm shadow references
per Laptop frame. Rain on the Desktop has no planar mirror to simplify.
The Ultra light priming pass added about 569k references there. A full
depth fill regressed its first measurement from 352 to 371 ms, motivating
the foreground subset. On the opening, the subset cut extra depth vertices
from 977k to 625k. Priming fewer triangles leaves more material samples
than a full fill, but can cost less overall. A separate test adding a depth
branch to the vertex shader showed no consistent gain and was dropped.

In a short timestamp-query trial, alternating strategies on the same adapter
at 429 × 241, the opening main render pass went from 310 ms with a full fill
to 281 ms with a foreground fill. Rain on the Desktop went from 253 to 218
ms. The narrower view in Hemp Garden moved the other way, from 200 to
220 ms. That led to keeping the complete fill below 35°. The trial used
four warm samples per strategy. It informed the thresholds, while the
frame-time table uses the longer live runs.

## Image checks

The final presentation images were compared as 8-bit RGB. The table
reports the minimum peak signal-to-noise ratio and the largest per-scene
values for mean absolute channel error, pixels with any channel difference
above eight, and maximum individual channel difference. Small bright
reflected highlights can change substantially even when the mean is low.

| Profile | Minimum dB | Mean error | Pixels over eight | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Ultra light | 59.2 | 0.0195 | 83 | 64 |
| Battery | 50.5 | 0.0298 | 714 | 108 |
| Laptop | 48.4 | 0.0341 | 890 | 96 |

In a separate fixed-clock mirror comparison at 1100 × 619, all 17 paired
stills had mean absolute channel error below 0.096. The worst was The Mirror
Gives Way at 44.5 dB, with 3,173 pixels above eight. The largest single
channel change was 191 in Nickel Orchard. The close-up One Step from the
Edge matched exactly. First Light in Amber differed by at most one level.
The comparison held the camera at the end of its entry, simulation time
at 3.17 seconds, shadows and shutter off. It changed only the Low reflection
rock indices. Live shimmer or prolonged motion still needs hardware review.

The native `--compare-scans` run separately compared full and culled draw
lists using the same mesh detail. All 41 output, depth, shadow, planar and
cube readbacks across 11 scene and quality pairs matched byte for byte.
The command tests also exercise a 64-pixel local cube surviving a quality
change. A switch back to full geometry refreshes all faces before a High
frame or photo samples them.

## Reproduction

Use a local Dawn binding and the gallery review's material setup. Run
one native study at a time. The profile controls the sizes and settings,
including the default Low detail. The ordinary gallery command is unchanged.

```sh
export LP_NUM_THREADS=2 CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache
node tests/gallery-native.mjs --low-study --profile=Ultra-light --bank-cost --tag=light
node tests/gallery-native.mjs --low-study --profile=Battery --bank-cost --tag=battery
node tests/gallery-native.mjs --low-study --profile=Laptop --bank-cost --tag=laptop
node tests/gallery-native.mjs --compare-scans --tag=visibility
npm run check
node --test --test-concurrency=1 tests/low-gpu.test.mjs tests/webgpu-audit.test.mjs tests/scan-culling.test.mjs
```

Each study writes the per-frame times and optional coverage counts to
`.cache/review-<tag>/low-gpu.json` plus a presentation PNG per scene.
The default sample uses `--indices=0,73,28,235,297,362,33,80` and
`--frames=15`. To compare revisions, keep the same study scripts and
change the source tree only. Record each result under a different tag.
