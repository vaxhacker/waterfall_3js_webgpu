# What changes when I pick grass?

**Task.** Darken the grass at the left of Hidden Sanctuary, watch the patch while dragging and put it back. This is a specialist walkthrough with automated browser and WebGPU checks on 20 December 2026. No participants were observed. The review uses the [WaterfallSim UX principles](../UX-PRINCIPLES.md).

**Result.** In the local build, press **P**, click the grass and drag **Brightness** left. Leave the pin open and click **Restore** to recover the starting corrections. The grass and a fern both darkened during the drag. The waterfall retained its original linear RGB. The scope is **Vegetation across this scene**. A pin identifies a material shared by many plants. It cannot isolate one blade.

| Public 1.3 | Local worktree |
| --- | --- |
| ![1.3 Grass pin. Global EQ, palette, camera actions and eight tint targets precede the plant dials.](probe/grass-13.jpg) | ![Local Grass pin. Vegetation, scope, Restore and the three adjustments appear together beside the ring.](probe/grass-local.jpg) |

These are crops from the same desktop viewport. The circle to the left of each card marks a real Grass fragment. I chose a tagged pixel in each build independently because the foliage changed between builds. Compare the controls across the two images and the colors **within** each run.

## Why the old pin was hard to use

The first click in 1.3 wrote no color settings. It gave the same surface three identities, **Grass**, **Vegetation** and **Plants**. The pin showed the sampled HEX, a separate Plants tint HEX, two Copy HEX actions and a palette of suggested colors. In a fixed Grass fixture I counted 64 enabled inputs, selectors, buttons and other focus targets against 11 locally. The count includes precise entries, modulation controls and elements below the fold.

| Action after pinning in 1.3 | Observed consequence |
| --- | --- |
| **Send to Color EQ** | The pin closed and Color EQ opened. Band 1 moved to 60.337°. There was no correction on the band. Grass stayed `#cfd01e` on Display and `#c8ca57` in Scene. A correctly received command gave no visible result. |
| **≈ Vegetation** | Color opened at Zones with Vegetation selected. The desktop pin stayed open. No new color setting changed. |
| **Set stop 3** | The pin closed. Color opened at Palette, changed the third stop, raised Palette mix to 70% and preserved all material sends. |
| **Plants lightness** | Reaching this control scrolled the article 207 CSS pixels at 1440 × 900. Setting it to zero also brought Plants tint from 0% to 55%. Grass changed to `#a1a20a`. Raising tint to 100% then gave `#323000`. The user was editing the tint mixed into the plant, with a second parameter changing implicitly. |
| **Tint zone** with Vegetation selected | The pin closed and Color → Zones opened. It replaced the shared palette, recolored stops 1 and 5, omitted stops 2–4, brought Palette mix to 70% and set all six other material sends to zero. Color → Undo restored the palette and sends. It left the preceding Plants tint edit intact. |

The most tempting paths had very different costs. One changed no visible color. Another changed routing well beyond the apparent selection. Putting direct material correction first removes that choice from the ordinary darkening task.

## What changed in the picture

I used a single drag on local Hidden Sanctuary with the camera and simulation held at time zero. The table gives independently read texture values. The two intermediate captures came before pointer release. The pin continued to label the original `#a5ae28` sample.

| Action | Grass on Display | Grass linear green in Scene | Fern on Display | Reference on Display |
| --- | --- | ---: | --- | --- |
| Pin | `#a5ae28` | 0.41870 | `#849551` | `#bcc0a7` |
| Drag to −1.06 EV | `#77800c` | 0.20081 | `#707c4e` | `#bcc0a7` |
| Continue to −2.12 EV | `#565b11` | 0.09631 | `#6c744f` | `#bcc0a7` |
| Restore | `#a5ae28` | 0.41870 | `#849551` | `#bcc0a7` |

The selected surface kept tag 18 throughout. The fern had tag 27. The separate reference was at viewport coordinates (750, 431). At the waterfall (716, 451), all three Scene channels stayed fixed. The final Display green channel changed by one code value at −2.12 EV. Compositing and display effects can cross edges. **Saturation** at −100% gave neutral `#a6a6a6` in Scene and **Hue shift** at +73° gave `#53b75b` on Display after saturation returned to zero.

The drag changed `zonePlantsBrightness` plus the ordinary oscillator clock bookkeeping. No other material values, palette sends, tint values, routes, simulation time or audio settings changed. Probe stayed open. Opening Color was unnecessary.

## What the pin means

- **Grass** names the detected object. **Vegetation** names the material being changed. A layer such as water can cover a different object and receive most of the grade. Where coverage exists, the renderer uses the largest share for editing. These percentages refer to the endpoint before screen effects. They do not measure the effect of a brightness change.
- **Original** is frozen at the moment of the pin. Display includes lens and film processing. Scene samples the graded image before those stages. Changing source, sample area or ramp mark rereads that captured frame. Copy HEX therefore copies the reading from before the edit. To read the result, unpin and sample again. During camera motion the ring continues to mark the screen coordinate.
- **Restore** returns brightness, saturation, hue and material mix to the values at pin time. In a non-default test, −3 EV returned to +0.41 EV with +3% saturation, +12° hue and 73% mix intact. Opening another pin establishes a new starting point. Closing keeps the edit.
- **Scene B** identifies the active endpoint during a blend. At a 75% mix the editor showed B at −1.4 EV while the blended setting was −1.11875 EV. Editing B to +3 EV and restoring it to −1.4 EV left A at +0.4 EV throughout.
- The material correction survives scene JSON and a scene link. A −3 EV edit round-tripped through the share encoder and decoder. The pin, captured image and restore point are temporary. The current in-memory sample can still be used in Color after closing Probe.

### Where other intentions belong

| Intent | Local path and scope |
| --- | --- |
| Reuse one color | Probe → **Copy HEX**. In Color → Palette, choose the destination stop before **Use sample**. In Color → Tints, choose the tint before applying the sample. These are explicit edits to the destination. |
| Sample a range | Drag on the canvas. Inspect any of the five marks or copy the ramp. The material editor still refers to the **end** of the line. Color → Palette → **Pick color** accepts a drag for five stops. The shared palette can affect every routed material. |
| Adjust a hue range | Color → Color EQ → **Pick hue**, then change a band adjustment. Center alone can leave the picture unchanged. |
| Check coverage | Color → Materials → **Show material**. Turn the preview off when finished. Use Color → Mask for height, wetness or speed limits. |
| Change the shot, place dye or work on sound | Lens & bokeh owns focus and macro picks. Fluid owns dye placement. Mixer owns levels and sound setup. A relevant, audible source may offer a momentary listen on the pin. Grass needs none of these controls. |

## When a slider can change nothing

Two cases reproduced the complaint **after** introducing local correction. The following measurements used active sliders before the additional guards landed. I then replayed the same settings against the revised Lit controls.

| Setup | Rendered result at 0 and −3 EV | Revised behavior |
| --- | --- | --- |
| Grass at 1.93 m with the Color height mask starting at 12 m | Display stayed `#a5ae28`. Scene stayed `#a4ad4c`. | The pin explains the altitude and accepted range, and makes the three correction sliders inert. Reversing the limits still works. Inverting the mask permits editing again. |
| Height palette, 100% mix, 100% on Vegetation, 100% on neutrals and 0% light retention | Display stayed `#08698e`. Scene stayed `#2c6e89`. | The palette replaces the corrected colors. The pin directs the user to lower Palette strength and makes correction inert. |

The height check is limited to stone, vegetation and props with a world position and either no coverage data or at least 95% coverage. Mixed surfaces, wetness and speed can still make the result hard to predict. The revised controls left the dials available when Palette on neutrals was 0%.

Color bypass and a zero Color mix each produce an explanation in place. At zero Material mix, raise the level in the pin. The three corrections stay in position, visibly inactive. The first local build moved the Material mix track 80 px as the other controls appeared. The revised desktop fixture held the track at y = 389 px from zero through the drag.

## How much fits

I centered the same deterministic Grass pin in each viewport, with a two-material coverage reading. The figures below are the extra vertical pixels needed to scroll through the whole article. They include technical details below the controls. A larger number does not necessarily mean the first edit is hidden.

| CSS viewport | 1.3 scroll | Local scroll | Local correction tracks fully visible on opening |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 207 | 0 | 3 |
| 1280 × 720 | 387 | 0 | 3 |
| 811 × 551 | 546 | 0 | 3 |
| 810 × 551 | 546 | 0 | 3 |
| 812 × 375 | 722 | 139 | 3 |
| 748 × 580 | 517 | 0 | 3 |
| 747 × 580 | 801 | 218 | 3 |
| 720 × 450 | 866 | 283 | 2 |
| 390 × 844 | 679 | 86 | 3 |
| 375 × 680 | 761 | 168 | 3 |
| 320 × 560 | 811 | 228 | 3 |

Across 13 sizes, including 1024 × 768 and 811 × 550, the cards cleared the point marker and had no horizontal overflow. At 747 px wide the card moves above or below the endpoint. The compact header retains a swatch and puts the dials first. At 720 × 450, scroll to expose the entire Hue shift track. In an additional 640 × 360 check only Brightness had a fully visible track at first. A desktop workspace narrowed to 390 px with Simulation already open covered the Probe launcher. Dismiss Simulation first. A fresh compact workspace starts with that window closed.

The names **Industrial machinery** and **Branching flower** fit at 320 px. In a simulated mixed reading the object said **Grass** and the controls said **Pool & river**. At widths of 320, 390 and 720 px, the 65% water and 35% vegetation breakdown was below the fold. A brief percentage beside the material would explain why the pick affects water.

## What still needs attention

1. **High priority · Preserve a way back after leaving.** Edit Grass, close Probe and open Color. The new value remains, Color Undo is disabled and a new pin uses the edited value as its starting point. Restore also reverts all four values in one step. Share gesture history across the two editors, keeping it specific to the scene and A/B endpoint. Preserve Restore as a separate return to the start of this pin.
2. **High priority · Keep live controls stable during automation.** During a held Brightness drag at −1.12 EV, forcing Color mix from 100% to zero removed the slider and moved focus to the page. Bringing mix back did not resume the drag. The last value held until I focused the new slider and pressed an arrow key. Keep the owner, value and keyboard focus visible through a zero crossing. Distinguish authored settings from current modulation.
3. **High priority · Keep the exits legible.** The Unpin button's foreground and title bar had a contrast ratio of 1.16 to 1 on Amiga Workbench and 1.19 to 1 on Windows 3.11. Close shares that foreground. Use the same ink as the title on both controls.
4. **Medium priority · Make comparison and range targets explicit.** The scene itself provides live feedback. Reading the changed HEX requires a fresh pin, which loses the prior restore point. Consider an explicit current reading alongside the original. On a ramp, move the endpoint label next to the material name. The compact layout can hide both the row of marks and the endpoint explanation below the fold.

## Acceptance checks

- Start in Splash, activate Probe, pin a Grass fragment and inspect both sources. Verify unchanged settings and routing. With a closed source selector focused, Escape releases the pin and a second Escape restores Splash. The revised app shell passed this sequence.
- Hold the pointer through two brightness values. Check linear RGB at a tagged plant and at a non-plant reference. Verify the shared palette, six other material levels, routes and active windows at every step. Restore a non-default starting point.
- Repeat with bypass, zero Color mix, zero Material mix, excluded and inverted masks, and a fully replacing palette. Never imply that a settings write proves a visible change. Check a partial palette on neutral pixels separately.
- Pin a ramp, inspect its second mark, then make a single Color pick. Keep the endpoint material fixed while selecting marks. The tested Tints editor discarded the older ramp after the single pick. Releasing pointer capture midway through a separate drag canceled the ramp without writing settings. The next click pinned normally.
- Repeat on both sides of a blend, during a moving camera, and after navigating away. Check keyboard focus, touch, long material names, zoom, pointer cancellation and lost focus. Ask a first-time visitor which plants they expect to change and what Restore will do before they try it.

## Evidence and limits

I ran Chrome 154.0.8037.57 with SwiftShader in a fresh headless profile, reduced motion, muted audio and paused Hidden Sanctuary. I adapted the project's [probe browser fixture](../../tests/probe-browser.mjs) in an isolated test directory. Desktop viewport was 1440 × 900, Display 640 × 400, Scene 429 × 268, Low quality, 67% render scale and shadows off. I used a point sample at viewport (95, 475) in public 1.3 and (95, 495) locally. Test-only texture copies supplied the readings. The timing of a software renderer says little about interactive speed on a hardware GPU.

The public offline build was `6a560eeffeb49acc`. Local build `a7e47bd8d4481090` exposed the two cases where settings changed without any visible result. The updated local screenshot and complete WebGPU replay used `a2a67242a993c88b`. Dragging, restoring, saturation, hue, the height and palette restrictions, and both Escape actions passed in that run.

I checked the [app shell](../../packages/waterfall-core/src/launch.ts), [Probe](../../packages/waterfall-core/src/ui/probe.ts) and [material editor](../../packages/waterfall-core/src/ui/material-edit.ts) with deterministic readings for the A/B, share, mixed-coverage, keyboard and compact cases. These checks cover settings, events and layout. The WebGPU results cover the single scene. Testing did not cover physical phones, screen readers, HDR screens or a live audience.
