# Bringing Multnomah Falls into WaterfallSim

This feature is proposed for the release after 1.19. The branch starts from 1.18 at `066058c1e`. Keep the terrain, model, footing and color changes together with the [example files](MULTNOMAH.md#scenes-to-import). The release lead owns the release branch, publication and final gallery.

## What a scene author can do now

1. Open Multnomah Falls in Scenes. In a different landscape choose **World → Basalt gorge → Open arch → Apply**. This selects the same formation and keeps the other scene's water, lighting and camera. Frame the crossing with **Apps → Video → LENS → Benson Bridge**.
2. In **World → Basalt gorge**, switch **Footbridge** to **None**. The gap, trees and two courses of water remain. Select **Concrete arch** to restore the crossing. High arch and Bare ravine are starting points. Applying a starting point also resets the other controls in this group.
3. Adjust **Arch rise** and **Arch thickness** independently. **Side arches** counts openings on each side. The range is two to six. Move **Footing projection** from 0.70× to 1.30× to shift the inner faces of the supports. Each bearing follows the rise of the arch and the bank follows the bearing. The deck stays anchored, and the sun uses the same model. The documented dimensions and photo estimates are in [the field notes](MULTNOMAH.md).
4. Use **Ledge plants** to thin whole clumps. Use **Ledge plant size** to shorten the survivors without reseeding the rock. In **Growroom** adjust shrub density and silver grass. Search settings for **Lichen**, **Moss cover**, **Wetness** and **Texture scale**. Check the lower pool with Lichen at zero before bringing the pale patches back.
5. Save the scene, change a setting and load the file. Repeat with a tour cue. A saved scene needs a build that contains this formation. The crossing and atlas travel with the app. The file holds native settings and camera state.

| Control | Autumn preset | What to compare |
| --- | ---: | --- |
| Arch rise / thickness | 100% / 100% | Upper pool visible through the crown, no gap at either bank |
| Side arches | 4 | View from below, silhouette of openings and piers |
| Footing projection | 1× | View both end posts from the deck, then check the bearing ledges from below at both extremes of Arch rise |
| Ledge plants / size | 61% / 0.74× | Scattered clumps with bare dark rock between them |
| Fine detail / Texture scale | 0.58× / 2.65× | Pits in the concrete and edges of wet joints as the camera moves |
| Moss cover / scale / pile | 0.80 / 0.42 / 0.15 | Finer shoots on ledges in Wet stone |
| Wetness / Lichen | 72 / 0.12 | Glints in spray and smaller pale areas above the lower pool |
| Vibrance / Contrast / Atmosphere | 94% / 1.05× / 0.74× | White detail in the falling sheet against shadowed basalt |
| Autumn color / Light intensity | 72% / 0.93× | Gold maple leaves and green firs at the overlook |
| Pool saturation / brightness | +18 / +1.50 | Teal reflections beneath the lower drop and white foam at impact |
| Flow / mist / impact mist | 12.8 / 19 / 32 | Lip breakup, upper impact behind the arch, lower pool edge |

## Where the boundary lies

The formation owns the two drops, bed, impact locations, tree sites and bridge anchors. Any landscape using it can use these controls. The presets, seasonal changes and camera positions are data. There is no scene-name check for the model. The engine still has a dedicated Basalt gorge terrain and shader variant, including a separate rail pass. The deck length, width, rail height, bay layout of the parapet and deck mounting points are fixed. The bridge is not a free-standing object that can be dropped on an arbitrary bank.

The dial group is appended in `packages/waterfall-core/src/sim/setting-groups.ts` for stable saved ordering. Its six geometry controls stay out of continuously driven modulation. The field key changes with the model, and excludes inactive controls. Ledge edits leave the bed key unchanged. Growroom density changes use the existing forest uniform. A selected cinema scan takes precedence over the gorge's [four photo tiles](MULTNOMAH-MATERIALS.md).

## Integration order

1. Start a separate integration branch from the actual released base once the release lead assigns it. Recheck the proposed head, base and overlaps, including other post-1.19 additions to the catalogue and settings. Keep existing settings, scenes, tour and region indices stable. Append new entries after the entries on the destination branch. Regenerate setting locations in the integrated app.
2. Port the feature as a unit. A scratch `git merge-tree` rehearsal against the 1.19 candidate `900c26395` found the following conflicts. Recheck them at the real base. Do not copy the old pipeline graph over the release version.

| Path | Resolution to verify |
| --- | --- |
| packages/waterfall-core/src/gpu/materials.ts | Keep the newer mip shader loader and the extra on-demand atlas. Verify its mip levels, quadrant boundaries and fallback. |
| packages/waterfall-core/src/gpu/pipelines.ts | Keep the 1.19 shader library and loader split. Move the fourth rock mode, both gorge bank variants, water courses and the rail pass into the equivalent shader-library and shader-text paths. |
| packages/waterfall-core/src/gpu/common.wgsl | Preserve uniform alignment. Add the formation predicate alongside the lake predicate. |
| packages/waterfall-core/src/gpu/scene.wgsl | Keep the new bank layout and integrate the gated stone, planting, frost, cutouts and rail occlusion paths. Check ordinary banks compile without them. |
| packages/waterfall-core/src/gpu/pool.wgsl | Reconcile the upper basin, lower impact and reflections with the new water source. Inspect the lip and both waterlines in motion. |
| packages/waterfall-core/src/gpu/shader-source.ts | Keep variant stripping for formations and objects, including their combined case. |
| tests/shader-source.test.mjs | Preserve the current shader size limits and stripping tests, then add the gorge combinations and updated labels. |
| packages/waterfall-core/src/ui/image-apps.ts | Keep the 1.19 split. Add `multnomah benson bridge` to the LENS search words in `packages/waterfall-core/src/ui/config/apps.json` and verify Explorer search. |
| packages/waterfall-core/src/sim/shipped-pictures.json | Generate this from the integrated app. Never hand-merge its hashes. |

3. Run the commands below on the integrated tree, with the shared gallery reserved for the picture pass. Review the generated changes and retain the source records and notices with the atlas. Keep the original scene at index 86. Locate the new winter scene by name if another scene has since been appended.
4. Run the photo grain test in `tests/basalt-gorge.test.mjs` with `CASCADE_DAWN` set to a local Dawn binding. Move slowly from Wet stone to the overlook. Check that small cracks stay put while the level of detail changes. Inspect **Fine detail** at zero and 1× and sweep **Texture scale** on Railing. Compare the full view, upper fall, arch, deck, rail, wet stone and pool in both orientations. Check high and low detail, cold and warm shader starts, hardware and software, then play Crossing Multnomah Creek. Verify the bridge-off case in direct light, shadows and reflections. Check ordinary landscapes and the lake for regressions. Test an old edited Cedar ravine link, a new custom bridge, a scene file, an A/B slot and a tour after reload.
5. Treat visible clipping, dangling plants, stale gallery cards, label searches that miss their control and saves that turn the bridge back on as release blockers. Keep comparison renders and photo records with the review. Supply the integrated candidate for release review. Roll back on that branch by reverting the integration and regenerating its pictures and catalogue together.

```sh
npm run catalog
npm run lint -- --diagnostic-level=error
npm run build
npm run pictures
npm run catalog -- --check
node --test --test-concurrency=4 tests/{basalt-gorge,benson-bridge,gorge-trees,gorge-flow,encascada-multnomah,shader-source,texture-budget,setting-groups,setting-explorer,simulation,tours,pictures}.test.mjs
git diff --check
```

## Visual limits to check before sign-off

The vertical scale is compressed. Watch the straight spill edge and the dark diagonal joint on the right pool wall from below. Low viewpoints can expose the transition between the lip and the water sheet. Compare wet shaded stone to the original images at normal playback speed, then inspect the rail at full resolution. The photo atlas supplies color and an approximate relief signal. Captured surface normals, measured roughness and a surveyed terrain mesh would require additional source material.
