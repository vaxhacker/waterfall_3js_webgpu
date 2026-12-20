# WaterfallSim · drawing visible rocks and plants

The changes remove work for hidden scanned rocks, shrubs and ferns. They preserve vertex positions, triangle lists, draw order among retained instances, materials, tessellation, simulation, terrain, camera controls and render targets. All edits are in the office14 copy. The merge list is in `.cache/merge-files.txt`. Use `.cache/renderer.patch` for the two hunks near the shadow refresh and local reflection callback when combining with the shadow map changes.

## What changed

* Each local reflection cube face now uses its own visibility list and bank cache. The first capture can queue six face uploads before submission without overwriting another face, the main camera, the planar mirror or the light. An active cube with scans gets 192 KiB of extra GPU placement storage per renderer. Turning off local reflection releases this buffer. A stable cube reuses its lists on subsequent one-face refreshes.
* Scanned geometry keeps its oriented bounds. Each frustum test projects the three half-axes and independent wind allowance onto the clip plane. A mirror can reject an object when only its submerged part would be in view. A 2 cm margin remains at the waterline. Warped worlds, patterns and snapping styles keep the existing conservative fallback.
* The sun keeps off-camera casters. It excludes instances the shader would collapse to a point at the current shrub and foreground densities. The sun uses the existing first placement slot and refreshes its filtered list on density changes. Light map sizes and scheduling remain unchanged in this copy.
* We retained the original minimum bank gap. A shorter gap removed more bank vertices, but added 21 draws in Hidden Sanctuary and 60 in The Two Operators during the first Low frame. Software-renderer timings were inconsistent. Experimental vertex-shader shortcuts and mesh simplification were also excluded.

## Submitted work

Using the supplied command-accounting device, we ran 11 scenes, three profiles and seven frames per pair. These 231 comparisons did not increase any frame's draw-call count or scan index count. Counts include instance multiplicity. They describe submitted indices, which can reuse vertices on a GPU. They do not establish frame rates or shader invocation counts.

For a 1920 × 1080 viewport the copy chose scene sizes of 429 × 241 on Ultra light, 1100 × 619 on Laptop with Auto size, and 1286 × 724 on Detail 30. We used the settled preset camera and the original device ceilings. In Ultra light, the opening camera, planar mirror and any initial local cube capture submitted the following scan indices.

| Scene | Original | Updated | Reduction |
|---|---:|---:|---:|
| Hidden Sanctuary | 6,485,028 | 6,126,933 | 5.5% |
| Golden Hour | 8,247,702 | 7,983,147 | 3.2% |
| One Step from the Edge | 1,673,520 | 949,344 | 43.3% |
| The Two Operators | 35,288,019 | 14,149,176 | 59.9% |
| Lunar Falls | 23,646,762 | 9,191,514 | 61.1% |
| First Light in Amber | 27,585,252 | 7,543,212 | 72.7% |
| Liquid Mandala | 6,536,262 | 6,536,262 | 0% |

In a separate check of the 455 presets, 24 had potential local reflections. Of these, 19 actually recorded local faces on opening. For those 19 scenes the local faces alone submitted 115,614,891 scan indices instead of 469,270,206, a 75.36% reduction. Per-scene reductions ranged from 68.82% to 82.98%. For The Two Operators, one subsequent face per frame averaged 1,416,194 scan indices over six frames, down from 4,877,745.

A shadow refresh at either Laptop or Detail 30 submitted 2,108,982 fewer plant indices in Rain on the Desktop and 2,045,562 fewer in Hemp Garden. Hidden Sanctuary saved only 40,659 on a shadow refresh because most of its shrubs are enabled. The Ultra light profile has shadows off.

We also checked 180 camera angles for each of nine scenes. Across main and mirror views, every retained list was an ordered subset of the earlier one. Mean main-plus-mirror indices across an orbit fell by 2.7% for Hidden Sanctuary and 15% for One Step from the Edge. Liquid Mandala uses the warped fallback.

## Frame verification

We used the local Dawn binding on Vulkan with Mesa llvmpipe and the shipped material atlas. At a fixed camera pose and simulation time we compared the optimized renderer with full scan and bank submissions. All 42 readbacks were byte-identical across 11 scene/profile runs. They comprised 11 final RGBA8 outputs, 11 main depth textures, 11 planar reflection textures, five six-face local reflection textures at mip 0 and four 3072 × 3072 sun depth textures. These checks use the original shadow size in this copy. They exclude any new shadow resolution changes made outside this copy. They test the scene target before display reconstruction.

* Low at 429 × 241 with shadows off covered Hidden Sanctuary, One Step from the Edge, Golden Hour, The Two Operators, First Light in Amber, Lunar Falls and Liquid Mandala.
* Low at 1100 × 619 with shadows on covered Rain on the Desktop and Nickel Orchard.
* High at 1286 × 724 with shadows on covered Hemp Garden and The Two Operators.

### Reproduce the checks

Use the commands in [Gallery review](../GALLERY-REVIEW.md) to prepare the Dawn binding and material maps. The comparison renders one scene with all instances submitted and repeats it with culling enabled. It checks every byte in the final image, scene depth, reflections and shadow map when present. An independent rerun also returned zero mismatched bytes in all 42 captures.

```sh
node tests/scan-culling.test.mjs
LP_NUM_THREADS=2 CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache node tests/gallery-native.mjs --compare-scans --tag=clipCheck
```

The results are written to `.cache/review-clipCheck/comparisons.json`. The command counts above were measured on a pre-release catalog. Preset framing, vegetation and lighting edits can change how many surfaces a view needs. The image comparison is the regression check. Performance on another GPU needs fresh timings.
