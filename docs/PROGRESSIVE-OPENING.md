# Moving water during editor startup

A hosted desktop visit with exactly `?lite=1` or `?lite=ultra`, Auto loading and no scene hash can show the default ravine while the editor loads. A small WebGPU renderer borrows the editor's device and reads a compressed, precomputed bank. The bank in the measured fixture was 102,517 bytes and the renderer was 9,320 bytes before HTTP compression. The terrain worker starts building the full bank while the scan download is in flight.

The launch screen owns the temporary picture. It cannot change the selected scene or respond to camera gestures. The editor supplies the controls. The page keeps the same URL and document. Submission of the large shader batches can wait up to 800 ms after device acquisition. The fourth completed opening frame, cancellation or an asset failure releases that wait sooner. The timeout cannot preempt a busy main thread.

Reduced motion, scene links, extra query options, explicit loading choices, handheld and offline launches keep their existing paths. The separate interactive player remains a build option documented in LIGHT-PLAYER.md.

## Reproduce

Build the hosted site with `node build.mjs`. With hardware WebGPU available, run the following for Firefox. The Linux virtual display tests additionally used `--readback`. For installed Chrome or Opera use `--chrome` or `--opera` with CHROME_BIN or OPERA_BIN set.

```sh
node tests/firefox.mjs --headed --enable-webgpu --laptop --progressive \
  --viewport 3440x1280 --viewport 5120x1440 --mbps 24 --interact --watch-ms 1200
```

Use `--ultra-light` for the other budget. An optional `--max-progressive-ms 2999` checks the fourth visible moving opening frame, falling back to completed editor motion if the opening retired early. Use `--max-motion-ms 2999` to require the full editor within that limit. GPU completion and visibility are browser measurements. They do not measure a physical monitor's presentation time.

## Choosing a preview

On a fresh plain Auto visit, the detailed cover and its silent footage stay up until the first finished editor frame. If playback is unavailable the still remains. The Laptop and Ultra light opening uses the same still for the banks and feathers the moving WebGPU preview into the central waterfall. That mask belongs only to the known opening camera. Restore records, hash changes, recovered edits, replacement scenes and failed devices invalidate the baked preview.

For a different scene Auto can show its own terrain, with shading present from the first draw. Auto skips the approximation for a custom slide whose path it cannot reproduce. Light still explicitly requests a cheap preview. Full only skips temporary terrain. A switch shorter than 350 ms keeps the previous picture. Longer switches can fade in the new terrain after two completed draws. A paused or reduced-motion view can use one fully shaded still. Superseding a selection cancels its fade.

On hardware the exit starts at the first finished editor frame. It lasts 280 ms for Quick or 380 ms for the normal renderer. It adds no minimum loading-screen dwell. Software, hidden tabs and reduced motion skip the exit animation.

## Checking the handoff on a device

The same driver runs Firefox, Chrome and Opera. Use a fresh production build. Here are repeatable examples for an installed Firefox with WebGPU. Repeat with `--chrome` or `--opera` and the corresponding executable variable above. Only Firefox on the Linux virtual displays used `--readback`.

```sh
node tests/firefox.mjs --headed --enable-webgpu --reveal auto --interact --viewport 1600x900
node tests/firefox.mjs --headed --enable-webgpu --laptop --progressive --reveal auto --mbps 24 --viewport 3440x1280
node tests/firefox.mjs --headed --enable-webgpu --ultra-light --progressive --reveal auto --mbps 24 --viewport 5120x1440
for mode in light full reduced missing switch
do
  node tests/firefox.mjs --headed --enable-webgpu --laptop --reveal "$mode" --interact --viewport 1600x900
done
```

The probe samples cover opacity, the completed frame count at preview entry, competing footage and cleanup. A repeat can legitimately restore a saved selection. The reduced test overrides JavaScript media queries. Verify the actual OS preference separately. The missing test returns a 404 for the baked bank. Switch holds the readiness signal on resident terrain, supersedes a visible preview and releases the second during entry. Its WebGPU rendering and animations are real. These checks add measurement overhead. Use the ordinary driver without `--reveal` to time startup.

The progressive clock now counts only advancing completions after the entry opacity reaches 50% and before the exit begins. It measures the canvas opacity before the spatial mask. If fewer than four qualify, the performance check uses editor motion. The earlier pilot below used the old visibility check.

## Reveal checks on January 1, 2027

On two Vast hosts with an RTX 2060 and an RTX 3080 Ti, Firefox, Chrome and Opera each exercised Laptop at 3440×1280 and Ultra light at 5120×1440. Each cold and repeat pair used 24 Mbit/s and a Linux virtual display. All 24 visits recorded at least one intermediate opacity during the exit, one GPU device and no leftover opening canvas. The switch probe also passed on all three browsers at 1600×900. Screen recordings used Chrome at 1600×900. Virtual displays cannot establish perceived smoothness on a physical monitor.

The final follow-up froze poster entry during exit and retired the preview on a failed draw. A repeat on the RTX 3080 Ti gave the following editor motion times in milliseconds at 3440×1280 in Laptop. Each row is one pair. The fixture omitted offline packaging and audio assets.

| Browser | Cold | Repeat |
| --- | ---: | ---: |
| Firefox | 7289 | 3080 |
| Chrome | 5835 | 4858 |
| Opera | 5734 | 5266 |

None of those six visits recorded four qualifying early frames. A preview can stay behind the cover or retire early while shader compilation is busy. Even at 1600×900, Firefox with the full shader library and Light preview took 21920 ms cold. A smooth handoff and a three-second editor start are separate goals.

## Earlier Vast pilot on January 1, 2027

One cold and one repeat visit per row and browser. All 24 visits verified editor motion, pause and resume, one device, no extra navigation and no leftover opening canvas. Each cell gives cold / repeat time in milliseconds. The opening column tracks the fourth completed, advancing, visible opening frame. A dash means the editor took over before four such frames. The remaining columns track full editor motion after reveal.

| GPU | Viewport | Firefox opening | Firefox editor | Chrome editor | Opera editor |
| --- | --- | ---: | ---: | ---: | ---: |
| RTX 2060 | 3440×1280 | 1198 / 2060 | 6787 / 2584 | 7978 / 4933 | 7947 / 5379 |
| RTX 2060 | 5120×1440 | 1074 / 1953 | 3624 / 2304 | 7386 / 6999 | 5677 / 5842 |
| RTX 3080 Ti | 3440×1280 | 1085 / — | 4932 / 1595 | 7581 / 5215 | 7492 / 5167 |
| RTX 3080 Ti | 5120×1440 | 1025 / 1468 | 3071 / 1726 | 8398 / 7479 | 5851 / 6713 |

Firefox showed motion within three seconds on 8 of 8 visits. Only its four repeat visits reached full editor motion within three seconds. Neither Chrome nor Opera completed four visible opening frames within three seconds in this pass. Loading the module inline and copying GPU pixels to a 2D canvas on Chromium did not reliably solve the delay.

These were Laptop profile fixtures on Linux virtual displays at 24 Mbit/s. Firefox used a compatibility preference. The RTX 2060 host used a Xeon E5-2673 v3 and the RTX 3080 Ti used a Ryzen 5 PRO 4650G. Driver caches can persist between viewports. The timing builds preceded the final shader formatting and gallery metadata update and omitted offline and audio packaging. Repeat the measurements on a release build and physical displays before making a performance guarantee.
