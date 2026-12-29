# Waterfall Co. Guest Ranch

Open **Apps → Scene → Hey Dude!** or search for **horses**. In folder view, look under **Scene → Wildlife & fire**. The ranch runs in its own window. Opening it leaves the current waterfall and saved scene unchanged.

![The stable at sunset](ranch.jpg)

- Pick a numbered view in **The stable**. The arrows step through the same sequence. Several horses appear more than once. Bandit is walking in 02 and looking over his hip in 14.
- Play **Drink** in 01, **Walk** in 02 or **Blink** in 11. Drag the slider to hold a frame. Play again from the last frame to restart.
- Try **Measure** on 04 and choose **Cheek**. On 11 switch between **Upper lid** and **Lower lid**. On 13 try **Outer toe**. The ruler zooms with the model. Each guide uses the full-resolution still, so opening it during playback returns to the measured pose.
- Pick **Day**, **Sunset** or **Night**. **Save postcard** exports the current view, including any active guide, as a 1280 × 1000 PNG.

## Place horses

Choose **Place horses** in the header. All placement happens in this window. Tap a horseshoe on the map to place the first horse. **Add horse** chooses another free spot. The map favours dry ground visible from the opening camera and checks clearance for feet, trees, fire and deer paths.

- Tap a horse to select it. Drag it to adjust its footing, tap a horseshoe to move it or drag the gold arrow to turn. The arrow keys nudge the selection. Hold Shift to jump between marks. Delete removes the selected horse.
- Choose from five coat colours and two poses. A grazing horse needs room for its muzzle. Up to six horses are saved with the scene. A change of terrain can leave fewer usable places.
- **View herd** shows the same meshes and headings together on level ground at the ranch. **Show map** returns to editing. **Back to ranch** returns to the numbered studies. Walking, drinking and blinking are study clips.

![Two horses on the in-app map](map.jpg)
![The herd on the ranch](herd.jpg)

## Reading the measurements

A, B and C are points in the picture. The gold points mark the selected landmarks. The turquoise line is the circle segment from A through B to C. The angle is at B, AC is the straight chord and R is the radius. Each length is a percentage of the original frame width. One small tick is 1%. These are measurements of the projection. A change in camera angle can change the readings on the same horse.

![Upper eyelid with ruler and arc](eye.jpg)

## Reprinting the horses

The numbered studies use two transparent WebP sheets over a drawn landscape with a two-tier waterfall. The map and the simulator share the placement solver. The herd preview and the renderer use one compact pair of meshes from the standing and grazing studies. The hosted edition requests motion on first use. The offline edition includes both sheets.

The optional authoring tools in `build/horse` run with Node and ImageMagick's `convert`. From the project root, run

```sh
node build/horse/print.mjs
node build/horse/field.mjs
node --test tests/heydude.test.mjs
```

1. Edit `poses.mjs` for the camera, coat, gait and stance. The model uses metres with positive Y up. The drawing plane uses 330 units per metre with positive Y down. The four-beat walk offsets the two sides by half a cycle and the fore and hind feet by a quarter.
2. In `model.mjs` the cross sections control both profile and depth. Fit the long curves first, then the poll, jaw and nostril. Check the resulting volume from the side and head on. The close views use `eye.mjs` for the cornea and eyelids and `muzzle.mjs` for the nostril, lips and whiskers.
3. `finish.mjs` projects the surfaces, shades coat and hair, and checks depth before painting a strand. `print.mjs` adds contact shadows and writes 15 stills, 45 walking frames, 15 drinking frames and six stages of the blink. Drinking and blinking reuse frames in reverse to finish the motion.
4. The print step projects the walking poses’ joints again. If a still silhouette or camera changes, recheck its landmarks in `src/ui/ranch/guides.json`. Their origin is the upper left and the frame is 1000 by 666⅔ units. Keep the order of the stills, guides and `src/ui/ranch/herd.ts` in sync.

All artwork is generated locally. No reference library, remote service or photo annotation files are needed to reproduce the sheets.
