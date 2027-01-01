# Firefox Quick startup

The optional [light player](LIGHT-PLAYER.md) has separate motion and interaction measurements. The editor figures below include the simulator.

On a desktop or laptop, add `?lite=1` to the hosted simulator’s root URL for a quicker start. The older `?lite=quick` link selects the same shaders. For a smaller GPU, `?lite=ultra` caps the long edge at 640 pixels, disables shadows and limits playback to 24 FPS. Choose `?lite=detail` to keep the full shaders with a 30 FPS budget. Use a fresh tab without a scene hash or any other query parameters. Reload without the query to return to normal rendering. A saved device limit can still lower the budget. The option leaves saved scenes intact.

See [the matched follow-up](#matched-starts-with-early-compilation) for the latest builds. The [earlier 16-model study](FIREFOX-MATRIX.md) compares 1.28.0 Auto and the first two Quick builds, including failed visits.

## What changes

The existing Laptop budget limits the long edge to 1280 pixels at up to 30 FPS. The opening uses a 1024-pixel texture atlas, or 512 when the existing limits require it. This keeps the viewport and controls full size and reduces render resolution. On the ultrawide fixture the first scene canvas measured 1100 × 409.

The simulation, meshes, flight clocks and wave grid still run. Simpler fragment programs draw the ordinary clear waterfall, wet rock, scans, pool and spray. The two passes for the falling sheet reuse a module. The six pipeline descriptors together reference about 62% less shader source, counting the shared module for each pass. This is a measure of compiler input. It does not measure download size or GPU memory. Reflections, spray, small highlights and rock shading differ from the regular picture.

Quick now skips the separate loading preview when Loading is Auto. An explicit Light choice still requests it. The ordinary photographic finish goes from 79,362 to 27,281 shader characters by omitting inactive branches. Dives, other styles, ambient occlusion, demos and optional distortion or desktop effects can request the full finish. Zone corrections stay active. A palette, shared EQ change or mask inspection can request full material shaders. These choices depend on the live picture and camera.

The daylight camera and reflection use narrower shaders in the clear Gorge scene. Rain adds the same storm bank to both views on demand. Lightning, other weather, alternate skies and distant terrain bring back the general shaders. Drifting leaves retain their own motion and grade without compiling rain or snow. Printmaking, rainbow veil and flare controls restore the full finish. Airborne spray takes its initial velocity from the mean release surface. Individual beads can leave the sheet in slightly different positions. This approximation only affects the Quick picture. Sun shadows stay on when allowed by the viewer's limits.

On browsers with transferable streams, the page shares the mesh download with the terrain worker. The worker starts building the initial bank as soon as the mesh arrives. It can only supply the first full-size request with a matching terrain key. Late, failed and incompatible predictions leave the ordinary worker request in charge. The app decodes the starter atlas while the GPU allocation check is pending. Failed allocations still close the bitmap or reuse it on a smaller atlas. Quick queues the scene's lighting, weather and glow while terrain loads. The launch screen comes down after the first GPU completion without the usual fade. The suite also waits for four completed main frames with advancing simulation time.

Optional scene effects still request their own full shaders. Quick avoids compiling nearby scenes during idle playback. An explicit scene change can therefore take longer. The shader library lasts for this page load. Reload the ordinary URL for a full-quality comparison.

A queue completion must arrive within 100 ms of starting the batch and at least 65 ms before its shared compilation finishes to try adding detail. This is a conservative heuristic. Cached compiles alone do not qualify. After 60 regular GPU completions, at most one upgrade can start. A failed upgrade or a gap above 100 ms during that work stops further upgrades. A driver can still block during an attempted upgrade. A device without evidence of concurrent progress can run the lightweight picture indefinitely.

## Early compilation

The hosted build puts three pipeline descriptors in a separate file. Only a desktop Quick opening asks for it. The build records the actual pool, spray and rock shader sources, bind group layouts and render state. No browser or card-specific binary is stored. Firefox can start these jobs as soon as the device and descriptors are ready, while the main shader bundle downloads. The file added 143,922 bytes before compression in this test.

A Quick plan on the same device can claim each job once. It reuses the shader module only when the freshly generated source exactly matches the early descriptor. It still registers the full-detail variant for scene changes. A missed deadline, failed download, replacement device or absent file leaves the regular plan available. The app can still build the same shaders itself. Local development and the offline edition use the normal compilation path.

## Reproduce

Use Node 22 or later, installed Firefox and a build of this branch. Set `FIREFOX_BIN` if needed. Run each profile separately on the same machine. For Google Chrome or Opera, set `CHROME_BIN` or `OPERA_BIN` to the installed executable.

```sh
npm run build
node tests/shader-modules.mjs
npm run test:firefox -- --headed --mbps 24 --watch-ms 10000 --interact
npm run test:firefox -- --headed --mbps 24 --laptop --watch-ms 10000 --interact
npm run test:chrome-startup -- --headed --mbps 24 --laptop --watch-ms 10000 --interact
npm run test:opera -- --headed --mbps 24 --laptop --watch-ms 10000 --interact
npm run test:firefox -- --headed --mbps 24 --quick --watch-ms 10000 --interact --quick-effects --shaders --max-reveal-ms 10000 --max-repeat-ms 3000 --max-gap-ms 400
```

Use `--max-motion-ms 3000` to test the three-second goal on both visits. The `motionMs` field requires four GPU-completed main frames, an advancing clock, and completion of a moving frame submitted after the cover disappeared. Preview frames are excluded. This measures queue completion, which can differ from presentation on the display. Use `--max-reveal-ms` and `--max-repeat-ms` to check cover timing separately. Select exactly one of `--laptop`, `--ultra-light`, `--detail`, or `--quick`, or omit them to test the ordinary URL.

The suite defaults to 3440 × 1280 and 1920 × 1080. Use `--viewport 3440x1280` for a single size. Each size starts with an empty browser profile, followed by another navigation to the same URL in that profile. Driver and OS caches may be warm. The server caps aggregate transfer speed on loopback. The default checks require a hardware adapter. Reserve `--expect-software` for a separate fallback smoke test. On the Linux GPU test host the suite also needed `--enable-webgpu`, which enables WebGPU in the disposable profile. Chrome and Opera use Vulkan for this test. Report those runs separately from default browser settings.

If a Linux virtual display rejects shared GPU buffers, try `--readback` on **both** builds and keep the results separate. It sets `dom.webgpu.allow-present-without-readback` to false in the temporary Firefox profile. It works independently of `--enable-webgpu`. The suite records the requested mode and the first device error and loss when available.

To test edits after both visits, add one of these options to a fresh run with `--quick`, `--laptop` or `--ultra-light`.

- `--quick-effects` forces preparation of rain, flare and jet spray together, then restores clear daylight.
- `--split-effects` forces preparation in stages. It replaces flare with jet spray in one step.
- `--edit-effects` changes only the relevant controls through the app's ordinary edit handler. It restores clear settings between each effect.

The checks require the expected pipeline bindings and four advances of the simulation. Each reports elapsed time, main canvas submission count and gaps, simulation clock gaps, animation callback gaps, and the timing of shader module and pipeline calls. Asynchronous jobs can overlap. All transitions happen outside startup timing.

Each visit reports the launch screen reveal, four completed main frames, simulation progress, GPU work, canvas dimensions and atlas side. The motion window begins after the fourth frame and reveal. It measures changes to the simulation clock sampled by animation callbacks. Display scanout and the gap between reveal and the fourth frame are outside that measure. The optional interaction check clicks Pause, confirms time holds, clicks Resume and measures the return of advancing water. Check `motion.refinements` for any attempted upgrades.

### Trace the first scene

To separate terrain preparation from time spent waiting for the browser to deliver it, run the hosted suite with worker timing enabled. Use a plain URL for Auto. Add `--laptop` to measure the moving opening and its handoff.

```sh
WF_TERRAIN_TIMING=1 npm run test:firefox -- --headed --viewport 3440x1280 --mbps 24 --reveal auto --interact
```

The test server instruments only its copy of the terrain worker. The worker's `terrain.requestMs` runs from the live settings request to the mesh reply, so a predicted bank can have already done most of its work. `terrain.deliveryMs` includes message transfer, deserialization and time queued on the page. Both overlap GPU work. Compare `handoff.longestGap` between animation callbacks during loading, `progressive.motion` for the moving opening when present, and `motionMs` for the moving editor. A responsive opening can still precede a long wait for the editor.

Repeat without the timing flag and without `--reveal` for ordinary startup measurements. Alternate build order between hosts. A fresh browser profile can still use driver caches warmed by the previous run.

## Matched starts with early compilation

On the RTX 3080 Ti, the first completed frame took 4.16 s, down from 6.23 s in the previous Quick build. The launch screen cleared at 4.165 and 4.180 s. The fourth frame also arrived earlier. Skipping the fade accounts for only part of the difference. On this host the first pipeline request moved from 1.10 to 0.48 s.

Each cell shows **previous Quick → Quick with early compilation**, in seconds except for the last column. Times are the mean of two visits per build and host. The last column gives the worst observed simulation gap across the two first visits. Keep both samples on the 3060 in mind. The new reveals differed by 1.75 s (4.841 and 6.588 s).

| GPU and CPU | NVIDIA driver | First frame | Screen hidden | Fourth frame | Repeat hidden | Worst gap (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| GTX 1080 Ti, i5-12400F | 580.178.04 | 9.84 → 8.47 | 10.41 → 8.48 | 10.09 → 8.67 | 1.67 → 1.24 | 79 → 56 |
| GTX 1660 SUPER, i7-2600 | 615.71.09 | 9.33 → 5.98 | 10.06 → 6.00 | 9.65 → 6.21 | 3.09 → 2.21 | 137 → 207 |
| RTX 3050, Xeon E3-1240 v6 | 620.70.06 | 7.54 → 4.81 | 8.26 → 4.82 | 7.90 → 5.09 | 2.43 → 1.74 | 66 → 137 |
| RTX 3060, Xeon E5-2643 v4 | 580.173.02 | 7.64 → 5.70 | 8.31 → 5.71 | 7.95 → 6.03 | 2.72 → 1.96 | 267 → 112 |
| RTX 3080 Ti, i7-8700 | 595.91.07 | 6.23 → 4.16 | 6.79 → 4.17 | 6.61 → 4.43 | 1.95 → 1.34 | 92 → 82 |

The 3080 Ti finished its last observed asynchronous pipeline at 3.447 and 3.430 s. Terrain replies arrived at 3.789 and 3.778 s. The first main frames reached the queue at 3.941 and 4.006 s. For the next improvement, trace when the worker receives its input and when it finishes. A late reply can also mean the main thread was busy. On the 1080 Ti the interval from the terrain reply to the first submission alone was over two seconds in both runs.

The 1660 SUPER and 3050 had longer worst gaps even though they started faster. Across all 40 visits, the simulation advanced, Pause held and Resume restarted it. No automatic shader refinement started during those observation windows. The 3080 Ti passed all 288 Firefox shader checks. The two ultrawide captures on that card preserved composition and sun shadows. A trial with shadows disabled made the left bank and foam too bright, so the measured builds keep them enabled.

These are five matched Vast comparisons, one Linux host per row. Each ran Firefox 162.0.2 with an X virtual display and hardware Vulkan. Both builds used the suite's `--headed --enable-webgpu --readback --quick --viewport 3440x1280 --mbps 24 --watch-ms 8000 --interact` options. The same 1100 × 409 first canvas, Low quality, 30 FPS limit and 1024 atlas applied throughout. Each host ran both builds, then reversed their order. Each fresh profile was followed immediately by a repeat navigation in that profile. This does not clear the driver's shader cache. The 3080 Ti host differs from the earlier Auto comparison. The rental did not establish the user's DIMM configuration or reproduce their desktop presentation path.

The hosted test paired the scripts from `8fbca9020` (fixture `7028836022d5f948`) and the experimental scripts plus early descriptors (fixture `7d585556ca88231d`) with the same 1.28.0 assets. This compares the full set of changes together. The fixture IDs identify local test builds. Four further rentals failed to reach a benchmark due to setup, transfer or Vulkan problems. Four explored earlier variants. All eight are excluded from the table.

### First use of effects

After startup and a repeat visit, a separate 1920 × 1080 test forced scene preparation with the new settings and waited for the requested passes, four simulation advances and GPU queue completion. These are single observations. They include scene preparation and drawing. They do not measure a continuous UI freeze or ordinary control edits.

- With `--quick-effects`, the first combined change to rain, flare and jet spray took 9.228 s on the 3080 Ti and 14.882 s on the 1660 SUPER. Returning to clear took 0.168 and 0.401 s respectively.
- In a separate profile with the effects tested in sequence, the 3060 took 7.378 s for rain, 0.278 s for clear, 1.674 s for flare, 3.072 s to replace flare with jet spray, and 0.201 s to reset. The 3050 took 8.901, 0.186, 1.330, 3.086 and 0.190 s respectively. Use `--split-effects` in place of `--quick-effects` for this sequence. Both require `--quick`.

Rain requested full sky and reflection pipelines as well as precipitation and water contacts. Measure those jobs independently before choosing which to split or prepare ahead of time. Keep initial playback smooth while preparing effects and check that the old picture remains responsive during the transition.

### Changes after the measurements

The final review moved the mesh import behind the graphics loader and removed three duplicate shader module creations seen on first visits. The pipeline promises were already shared. The test server now caches the fingerprinted Quick JSON. Previously it downloaded the file on each repeat (about 49 kB extra on the 3080 Ti). Both skies now restore the full shader in space and Lake cliff regions. The ordinary edit test and separate submission gap measurements were also added after these runs. The table above covers the measured fixtures only.

## Initial GTX 1660 Ti measurements at b71da4f7e

A single 6 GB GTX 1660 Ti, Ryzen 7 2700X and NVIDIA 580.126.09 ran Firefox 162.0.2 on Linux with a virtual X display. WebGPU was enabled in the test profiles. Vulkan reported the NVIDIA adapter and the GPU monitor showed activity. Firefox did not expose the card name to the page. These measurements use the hosted 1.28.0 opening files and a local build of the changed scripts over those same assets. They cover startup on one host. They do not establish timing for Windows, integrated graphics or the RTX 3080 Ti.

All times below use 24 Mbit/s. The last column is the longest observed simulation gap on the first visit. The two release samples used 5 and 8 seconds of observation, the Laptop control used 5 seconds and Quick used 10 seconds. The ordinary Laptop control is important because it also had a 1024-pixel atlas and 1100 × 409 initial canvas. Its query changes the original early shader plan, so it cannot isolate the effect of reducing resolution.

| Build and viewport | First main frame | Launch screen hidden | Repeat reveal | Longest gap |
| --- | ---: | ---: | ---: | ---: |
| 1.28.0 Auto 3440 × 1280, run 1 | 18.36 s | 20.94 s | 2.70 s | 5547 ms |
| 1.28.0 Auto 3440 × 1280, run 2 | 17.76 s | 20.26 s | 2.69 s | 5784 ms |
| 1.28.0 Laptop 3440 × 1280 | 34.58 s | 40.42 s | 2.57 s | 5057 ms |
| Quick 3440 × 1280, run 1 | 8.36 s | 8.94 s | 2.41 s | 74 ms |
| Quick 3440 × 1280, run 2 | 8.04 s | 8.58 s | 2.37 s | 110 ms |
| Quick 3440 × 1280, run 3 | 7.99 s | 8.52 s | 2.54 s | 119 ms |
| Quick 1920 × 1080 | 8.02 s | 8.62 s | 2.47 s | 96 ms |

The three ultrawide first visits averaged 8.68 s in Quick and the two release visits averaged 20.60 s in Auto. The first Quick run started while a separate screenshot check was closing. The two subsequent runs were isolated. All eight Quick visits including repeats passed Pause and Resume. The clock advanced again in 14–26 ms after Resume. No upgrade started during any of the observation windows. The longest repeat gap was 121 ms.

The longest overlapping pipeline job on ultrawide first visits fell from 15.21–15.85 s to 4.65–5.05 s. The first completed main frame still took about 8 s. This first experiment missed the five-second goal. All 284 modules in the Firefox shader check passed. The follow-up study includes a 3080 Ti. Windows and integrated graphics still need testing.
