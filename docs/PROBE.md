# Probe

Press **P** and move across the water. A small loupe follows the pointer. Click to pin a color, or drag from deep shade to bright spray to capture a five-stop ramp. The five marks come from one frame at release, even if the camera or water moved during the drag.

Try dragging from the dark pool to the lip. On the pin, choose **Scene** and **5 × 5** to soften individual glints. Choose **Waterfall** as the destination and press **Use ramp**. In [Color](../COLOR.md), switch the palette source to **Height**. The first color goes to the bottom of the selected height range and the last goes to the top. Reverse the palette to swap them.

## Take a reading

| While aiming | Action |
| --- | --- |
| Arrow keys | Move one pixel in the selected image |
| Shift + arrow | Move ten pixels |
| Home | Return to the center |
| Z | Switch between Display and Scene |
| + or − | Change the sample area |
| Enter | Pin a point or apply a Color pick |
| Shift + Enter, arrows, Enter | Set a start, move the end, capture a ramp |
| Escape | Cancel a line, unpin a reading or leave the tool |

Tab through a pin to edit it. **Z**, **+** and **−** also work while a pin button has focus. Choose **Unpin** to resume aiming. Click elsewhere in the scene to replace the pin. In **Color → Pick**, the up/down button moves the sampling controls away from an edge you want to reach.

On a touch screen, tap to pin or drag immediately for a ramp. Hold still for about a third of a second, then slide to inspect a single point and lift to pin it. On compact screens, windows step aside while you aim. **Close** restores your workspace.

The loupe shows 11 × 11 pixels. The outline encloses the exact sample. **Point** uses the center pixel. **3 × 3**, **5 × 5** and **9 × 9** average RGB in linear light. A checkerboard marks missing pixels at the edge, where only pixels inside the image count. The pin shows the count, coordinates from the upper left and linear RGB in multiples of reference white.

- **Display** reads the rendered canvas after lens, film and display effects. Its HEX value clips HDR highlights to the sRGB range. Interface controls stay out of the image.
- **Scene** reads graded linear light before lens and film effects. It uses the scene’s own pixel grid, which can be smaller at reduced resolution. For highlights above 1, all three channels divide by the same peak before sRGB encoding. This preserves the hue used by Color EQ. The linear readout keeps the full values.

Both sources stay frozen in the pin. Switch sources, areas or numbered marks without advancing the simulation. In a ramp, the selected mark supplies the color and loupe. The material, focus distance and sound controls refer to the **end** of the line.

## Send a color

- **Send to Color EQ** moves the selected band to the sample hue. A gray sample opens Neutrals.
- Choose **Stop 1–5** and press **Set** to change its color. The stop keeps its position. An omitted stop returns.
- **Tint zone** builds a flat palette from the selected color. **Use ramp** places all five colors at 0%, 25%, 50%, 75% and 100% in drag order. Choose **Keep sends** on a ramp to retain the current palette routing.
- Choosing a material **replaces the shared palette**, sets its Palette send to 100% and sets the six other Palette sends to zero. **Undo** in Color restores the previous palette and routing before your next grade edit. EQ, masks, All color levels and automation stay in place. A silent, unrouted Palette mix starts at 70%.
- The tint editor on the pin can apply one mark to a tint, copy HEX or copy all five stops and positions. With **Sampled ramp** selected, **Grade scene** takes marks 1, 3 and 5 for shadows, midtones and highlights.

**G → Pick** goes straight to the active destination. Click for the selected EQ band, stop or tint. Drag to replace the palette while retaining its sends. On the **Zones** page, both a click and a drag replace the palette and isolate the selected zone. Escape returns to Color without applying the pick.

## Read a surface

The probe uses scene depth and material tags for leaves, branches, grass, wildlife, props and structures. It uses the wave grid for the pool. A visible object under refracting water can have its own name while the water receives the larger share of an effect. Depth and labels marked **≈** are estimates. Screen effects can move the displayed image away from the surface that supplied the reading.

When the renderer already has material coverage, the pin lists the two largest contributions at the endpoint. Click one to edit that material in Color. Transparent spray, fine foliage and reflections may otherwise pick up the surface behind them. Where available, use **Focus here**, **Macro here** or the Mixer controls on the pin.

## Verification

- `node tests/probe.test.mjs` checks edge clipping, linear averages, HDR, keyboard operation, placement, transfers and GPU command counts. Set `CASCADE_DAWN` to a local Dawn Node module to exercise known BGRA and float textures on WebGPU.
- `npm run play -- --test --background --interface` checks live Lit controls and compact layouts without a GPU scene.
- `npm run play -- --test --background --smoke-only --probe` compares the loupe and transfers against independent full-frame copies of both WebGPU images on a reduced-resolution scene.

Only the test copies whole images. In the app a single dispatch and mapped buffer carry depth, wave data, available coverage and both sets of pixels. A point maps 5,664 bytes and a ramp maps 28,192 bytes. A pending read coalesces motion. Pinned and closed probes issue no reads.

The Hidden Sanctuary check in Chrome with SwiftShader compared 3,460 pixels across seven captures. The largest absolute linear RGB error was below 0.00000003. At the same point in the falls, Display pixel (300, 151) in a 640 × 400 frame read `#d9e1dd` and Scene pixel (201, 101) in its 429 × 268 source read `#e6f9f2`. The probe identified a fern, Checkerball, falling water and the pool. With a custom Bloom send active, the fern reported 100% Vegetation. The test uses the rendered frames as its reference so it also works when a different adapter rounds a color differently.
