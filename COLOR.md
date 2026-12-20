# Color

**G** opens Color beside the mixer. Start in **Hidden Sanctuary**, drag the window clear of the waterfall, then try a palette just on the moving water.

1. In **Zones**, choose **Palette → Water**. Bring the **Pool** fader down to 30% and leave **Falls** and **Spray** at 100%.
2. In **Palette**, load **Rose ice**. The first color edit raises a silent palette to 70% unless you routed that level to a signal.
3. Choose **Speed** as the palette source. Under **Mask**, set the maximum speed near 15 m/s. Try **Show mask**. Amber marks the selection. The surface and falling water can take different colors from the same gradient.
4. Turn the preview off. Hold **Original** to see the source image. Release to compare. **Bypass** keeps the comparison on while you work. **Reset Color** resets bands, zones, mask and palette. Use **Undo** before another grade edit to bring them back.

## Keep texture in bright spray

Open [Hidden Sanctuary](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43). Under **Tone**, choose **Cloud bank** and look at the tiny breaks in the white water. Try **Silver print** on the same shot. Watch the rocks beside the water while you compare the two.

![The Color window with Silver print, the three movable points and the eight tone controls](docs/media/print-curve.png)

1. Drag the center point to set **Middle gray**. Adjust **Slope at gray** for contrast in the moss. The horizontal axis shows exposure in stops. One stop to the right doubles the input light.
2. Move the left point at −2 EV to separate dark shapes under the trees. Move the right point at +3 EV to hold detail in the mist. Tab to a point and use arrow keys for small changes, or add Shift for larger steps.
3. In a night shot try **Night glass**. Move **Bleach start** right to keep colored glints in the water. Turn up **Bleach rate** to let only the brightest lights fade toward white. **Faded slide** gently lifts the blacks.
4. Compare the fine standard line, the dashed custom curve and the solid output line. **Curve mix** blends the two. Editing a point turns up a zero mix. **Reset tone** restores the original response and leaves the palette and hue bands in place.

This choice applies across the image after the individual materials have been graded. The master **Color mix** and **Bypass** apply to it. Use the individual zone sends for differences between moss, water, stone and sky. Opening the panel on an older scene keeps its original response.

<details>
<summary>How a stop maps to a pixel</summary>

The [shader](src/gpu/post.wgsl) takes the largest linear RGB component `p` and finds the stop `e = log₂(p / 0.18)`. A zero input goes to the chosen black floor. For gray level `m`, the available space `b` is the distance from gray to black on the low side or gray to white on the high side. Each side has its own bend `a` and shares slope `s` with the other.

```text
x = e × s / b
light = m + b × x / (1 + |x|ᵃ)^(1/a)
chroma retained = 2^(−bleach × max(0, e − start)²)
```

The two halves meet with a common tangent. Scaling by one peak preserves RGB ratios above the black floor until bleaching fades the highlights toward white. The [graph](src/sim/print-curve.ts) shows the response of a neutral sample. A subsequent film effect, palette or display transform can still change the final pixel. The [ramp test](tests/print-curve.test.mjs) checks the WebGPU calculation against the numerical curve.

This is an original curve. The [Khronos PBR Neutral design](https://github.com/KhronosGroup/ToneMapping/blob/main/PBR_Neutral/README.md) discusses keeping hue under highlight compression. The [Blender display guide](https://docs.blender.org/manual/en/5.0/render/color_management/displays_views.html) explains the relationship between light in the scene and the view on a display.

</details>

## Read and shape a hue

**Color EQ** shows the distribution of scene hues behind eight overlapping bands. A short peak means fewer samples of that hue. The graph scales the bar heights by the square root of the count so subtle colors stay visible. Low saturation samples go into the neutral readout. **HDR** counts samples with at least one channel above linear white. The scope reads the graded scene before film and lens effects. Click its readout to hold the samples while editing. Click again to go live. **Pick** samples the displayed image, so a film look can shift its reading.

Choose **Saturation**, **Hue shift**, **Vibrance** or **Brightness** above the graph. Move a numbered point sideways to center its hue, or vertically to change the selected correction. The tinted curves show which hues qualify. The white line sums enabled corrections for the chosen parameter at full material strength. Each band listens to the original hue, even where two curves overlap.

| Gesture | Effect |
| --- | --- |
| Click in the plot | Move the selected point there |
| Drag either lower edge or Alt-drag in the plot | Change width across the hue circle |
| Arrow keys on a point | Move by one degree, one percent or a tenth of a stop |
| Shift + arrow | Move with ten times the precision |
| Page Up or Page Down | Widen or narrow a band |
| Home | Reset the selected vertical correction or the focused edge width |
| Click a slider value | Type an exact value |
| Double-click a slider | Reset that control |

**Width** sets the full span in degrees. **Feather** sets how much of that span fades toward the edges. Raising **Q** tightens the shoulders. **Amount** scales all four corrections in one band. **Solo** works across several bands and **Bypass** mutes one. A muted band stays editable.

Try **Vibrance** to boost quieter colors first. A **Brightness** adjustment of +1 EV doubles the light. For whitewater, clouds and gray rock, select **N**. Raise **Neutral tint** to introduce a hue. **Neutral threshold** protects the least saturated samples from the bands and softens the transition into nearby colors.

## Pick a color

**Pick** clears the windows while you sample. Click the scene or press **Esc** to cancel. The destination follows the active page. **Color EQ** moves the selected band to that hue, **Palette** colors the selected stop, and **Tints** applies the color to the selected scene tint. A gray EQ sample opens Neutrals without moving a band. The regular **P** probe can also pin a sample and **Send to Color EQ**.

## Build a gradient

The **Palette** meter shows scene light from dark to bright, or the hue distribution when the source is Hue. **Use scene** samples five brightness ranges and averages their linear color. Empty ranges borrow the nearest measured swatch. The **Harmony** menu and **Build** make a coordinated set from the chosen stop.

- Drag a stop, use its arrow keys, or type a position. Stops keep their numbers when they cross. Two stops in one position make a hard cut.
- Edit a stop by picking from the scene, typing HEX, opening its color picker, adjusting the sliders, or dragging in the color field. Hold Shift to lock saturation or Alt to lock lightness.
- Remove and restore stops 2, 3 and 4. You can press Delete on a stop handle. Their values and routes remain available. Stops 1 and 5 always take part.
- Open **Copy or paste colors** to exchange two to five HEX values. Try `#111331 0%, #28a4a2 48%, #fff9d6 100%`. Positions are optional.
- **Keep light** preserves the scene's original shading. Set it to zero for the exact brightness of the palette. **Neutrals** controls how much color reaches gray surfaces.
- **Luminance** places middle gray at the midpoint. **Hue** follows the wheel. **Height**, **Wetness** and **Speed** follow the ranges on the Mask page. Adjust **Contrast** and **Midpoint** to place the colors, or **Reverse palette** to swap the direction.

## Cycle the inks

![Four color treatments on the same waterfall, with blue bands, copper highlights, three moving ranges and a two-color screen](docs/media/paint-cycle.webp)

Open **Color → Palette → Color cycling**. Start with **Delta**. The light and dark ends of the palette stay in place while the blue middle range moves across the pool. The strip shows the active inks even when another window covers the fall.

1. Set **Inks** to 16. Each pixel now falls into one of 16 positions along the gradient. **Indexed mix** fades between this print and the smooth gradient. **Palette mix** blends both with the scene.
2. Set the ends of **Range A** around the blues. A positive rate advances the inks, a negative rate reverses them. Switch on **Pendulum** for a smooth return. Align the two ends to stop a range.
3. Open **Range B** over the highlights and turn it slowly in reverse. With **Rates in beats** on, a rate of 0.125 makes one turn in eight beats. To scratch the colors by hand, set the rate to zero and move the phase.
4. Turn **Step fade** down for a hard register change. Raise **Dither** for a smoother transition. Try **Bayer**, **Checker**, **Hatch** and **Stipple** at two or three pixels per dot.
5. In **Zones**, choose **Palette** and press **Water**. The sky, rock and vegetation keep their original colors. Use **Mask** to confine the print to fast water. **Smooth** takes out the indexed screen.

The [Deluxe Paint IV manual](https://amigaland.de/wp-content/uploads/2024/09/Deluxe-Paint-4-AGA-Manual-ENG.pdf#page=100) was a reference for range cycling. Here the indices come from the rendered surface. Scrolling the palette does not move geometry or retime the simulation. [Reverse Label](docs/REVERSE-LABEL.md) uses that separation to follow the drums.

## Choose where color lands

The little ring beside a compatible master control shows seven material levels. It starts at the top with sky, then moves clockwise through stone, plants, the pool and river, waterfall, spray and props. A dim arc receives less of the effect. Click the ring or press Enter to open its faders.

**Zones** mixes seven materials. The faders switch between **All color**, **EQ** and **Palette**. Pick a material to trim hue, saturation and brightness directly. **All color** scales the entire chain on that material. The other two sends scale just the corresponding stage. For example, a palette at 80%, a sky palette send at 50% and a sky blend at 50% yield a 20% contribution before the master level and masks.

**Water** selects the pool and river, waterfall and spray. **Land** selects stone and plants. **Only here** isolates the selected material for the current fader bank. **Show zone** checks one material. **Show mask** checks the current selection. Overlapping layers blend naturally. Transparent water can still reveal a graded stone below it. Reflections take the grade of the surface reflecting the light. For example, coloring a flame in Props keeps its reflection on the Pool send.

**Copy** saves the seven current percentages until you close the Color window. **Paste** can transfer them between All color, EQ, Palette and any effect. The master, modulator settings and hue offsets stay in place. Solo a material, switch to another and press its solo button again to restore the mix you started with.

**Mask** intersects height, wetness and motion. A material must meet all three limits. Drag the nearer edge in a graph to set a limit. Hold Shift to move the whole interval or Alt to adjust feather. Each feather fades outside its interval. **Invert** flips that combined mask. Water sits near 0 m in the pool, the brink near 6.5 m and the sky at the top of the scale. Wetness follows local material cues. Speed uses particle and body motion, the current and waves on the pool, and flight along the falling sheet. The leaf signal uses the velocity of wind sway and flutter. Macaws use forward flight, climb and banking path without wing beats. A stationary wall is still and the empty sky is dry. Treat speed as a local estimate.

**Tints** exposes the original scene colors and tonal adjustments. Use the transfer buttons to center an EQ band on a tint, color a palette stop from a tint, or send a stop back to a tint. Tints stay in place during Original, Bypass and Reset Color.

## Put an effect on a material

![The same waterfall untreated, with a Julia pattern on water, with a different sky and with a second world through the pool](docs/media/zones.webp)

Read the examples left to right. The stone banks keep their original color in each treatment. The pool reflects the surrounding light even with a second picture visible below its surface.

1. In **Color → Effects**, choose **Julia mix**. Raise its main control, then choose **Water**. Leave **Falls** at 100%, set **Pool** to 30% and bring **Spray** down to zero. The pattern stays in the falling water, appears faintly in the pool and leaves the airborne mist alone.
2. Use **Copy**, choose **Fractal refraction** and press **Paste** to give the two controls matching levels. Try the same with **Orbit light**. **Only** isolates a material and **Reset** restores that effect's levels.
3. For a second world, open **A/B mix → Settings → Blend**. Choose **Through water**. Pull the fader toward B. The first scene owns the camera and receives drops and pours. Refraction follows the live normals. Water depth, foam and the angle of view affect how much of B gets through.
4. Switch to **Material zones**. Choose **None** and bring up **Sky**. The sky is now the window into B. Bring up **Follow Color mask** under **Light & refraction** to limit the effect by the mask. Choose **Keep mix**, then **Copy URL** to send both worlds.

A small stack beside compatible controls leads to their material levels. Set the ordinary slider to choose the maximum. Each material gets a percentage of that maximum. A bloom source can still spill light across a boundary. Color and lighting edits keep one gravity field and one set of contacts per simulation.

## Shape an effect by motion

![Same camera, clockwise from upper left. Unedited waterfall, a Julia lens across the whole frame, a band along the shoreline, and fast moving water](docs/media/speed-masks.webp)

1. Open **Color → Effects**. Choose **Julia mix** and raise it to about 0.5. Leave the material sliders at 100%.
2. Choose **Mask → Fast water**, then return to **Effects** and bring **Follow Color mask** up to 100%. Rock and the still pool drop out. Raise **Minimum** under **Speed** to move the lower edge of the selection down the waterfall.
3. Choose **Near the pool** to wrap the same treatment around the waterline. Use the **Water** button in Effects to exclude the rocks. Increase the height feather for a softer edge.
4. Choose **Bloom** and set its own mask to 35%. The strongest bloom now starts near the waterline. Light can still spill over its edge.

Each effect stores its own mask level. They share the three ranges. **Show mask** previews the underlying ranges and Color sends. The additional per-effect levels take effect on the finished image.

## Perform and save

Each numeric Color control accepts the usual LFO and audio sidechain assignments. Add a slider to a macro, pin it in Favorites or search by setting in Simulation. The path next to the search result opens Color at that control. Color settings travel in scene JSON, shared links, tour cues and morphs. Hues follow the short path around red. Signed shifts move continuously through zero. Preview masks, held comparisons and the latest eyedropper sample stay local to the editor.
