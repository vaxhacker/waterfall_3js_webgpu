# Showing a waterfall while the materials compile

28 December 2026 · Waterfall Simulator 1.21.0 baseline 31fa781fb

13 of 13 desktop GPU models showed movement within five seconds on both cold startup and the first unpredicted scene change. The slowest startup was 4.67 s on the GTX 1650. The slowest first change was 2.40 s on the GTX 1650. This is a first moving picture target. The full renderer still took 3.71–18.36 s to start and 6.08–30.88 s to switch.

## What changes on screen

A temporary WebGPU surface draws the selected terrain with a copy of the camera, a simplified moving sheet of water and a rippling pool. It uses the landscape worker's existing mesh. It approximates materials, light and motion. It cannot show every scene effect. The main renderer keeps its existing quality settings and takes over at the matching GPU completion. The temporary canvas ignores input, never becomes a capture source and contributes no samples to Auto fit.

When Random or another scene choice takes longer than 150 ms, the pointer becomes an hourglass. A fine ring pulses around the top-right orb during interactive preparation and stays steady with reduced motion. If a preview is still filling in after the wait, the ring stays on until full detail arrives. Blocked waits keep the themed hourglass. The menu and scene chooser can be used before the picture finishes. A newer selection cancels the old preview. Work already submitted to the GPU can still delay full detail. Controls that need the full renderer, such as Photo, still have their original readiness checks.

The **While loading** setting under **Device limits** has three choices. Auto caps the preview at 1024 pixels on its longest side and 24 frames per second. A device edge limit below 1080 or the Light choice lowers the caps to 640 pixels and 15 frames per second. The device limit still applies. Full only skips the preview. This local preference leaves scene data, shared links and Auto fit history alone.

The opening pass goes ahead of heavy shader preparation. If the opening mesh is ready and the original shader work is still pending, the first two frames get a head start of up to 600 ms before further uploads. A warm shader plan skips that delay. A direct scene change allows 350 ms for a quick hit before trying a preview. The 26 cached trips used 0 temporary draws. The median cached return to the second scene took 0.09 s. Full detail fades in over 210 ms, with no fade under reduced motion.

| Toolbar | Still rendering | Ready |
| --- | --- | --- |
| Desktop | ![Thin ring around the menu orb](live-loading/desktop-busy.png) | ![Desktop orb after the first full frame](live-loading/desktop-settled.png) |
| Narrow | ![Thin ring on the compact toolbar](live-loading/narrow-busy.png) | ![Compact toolbar after the first full frame](live-loading/narrow-settled.png) |

These are matching crops of the toolbar from the hardware browser run. The headless compositor shows black behind the controls. The scene pictures below the timing table were read back separately from the GPU.

## Cold and repeated visits

Times in seconds. One timing run per listed model and revision. The sequence starts on Hidden Sanctuary, chooses After Closing directly, returns to Hidden Sanctuary, then selects After Closing again. Cached return is the last trip. Each run starts in a fresh hardware Chrome 159 process on Linux with NVIDIA Vulkan, 1920 × 1080 at 1×, a local HTTP server, a fresh browser profile and shader disk caches disabled. This excludes internet delivery and installer time. Several hosts shared resources. The GTX 1650 host was unverified by the marketplace. Each timed run identified a hardware NVIDIA adapter through Chrome, Vulkan and the driver. A narrow viewport tests layout on the same desktop hardware.

| Desktop GPU | Start moving | Switch moving | Start full | Switch full | Cached return | Revision |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| GTX 1650 | 4.67 | 2.40 | 18.36 | 30.40 | 0.42 | 3e1e48b44 |
| GTX 1660 SUPER | 3.25 | 1.42 | 14.79 | 23.42 | 0.90 | 0c154f75a |
| RTX 2060 | 3.09 | 1.15 | 9.77 | 15.24 | 0.27 | 094500e5b |
| RTX 3050 | 2.91 | 1.13 | 9.57 | 16.15 | 0.48 | 094500e5b |
| RTX 3060 | 2.89 | 1.23 | 10.22 | 17.18 | 0.10 | 094500e5b |
| RTX 3080 | 2.55 | 1.18 | 16.88 | 30.88 | 0.09 | 0c154f75a |
| RTX 4060 | 3.21 | 1.17 | 9.80 | 16.05 | 0.09 | 0c154f75a |
| RTX 4060 Ti | 1.86 | 0.96 | 7.75 | 12.52 | 0.07 | 0c154f75a |
| RTX 5060 | 4.63 | 1.30 | 12.64 | 24.73 | 0.11 | 094500e5b |
| RTX 5060 Ti | 1.76 | 0.78 | 8.51 | 14.25 | 0.06 | 0c154f75a |
| RTX 5070 | 1.72 | 0.72 | 11.88 | 19.37 | 0.06 | 094500e5b |
| RTX 5080 | 3.06 | 1.26 | 9.59 | 17.08 | 0.07 | 3e1e48b44 |
| RTX 5090 | 1.24 | 0.46 | 3.71 | 6.08 | 0.03 | 094500e5b |

Start runs from navigation, and switch runs from the selection command. Moving requires two completed GPU submissions for the new preview plus a subsequent animation tick with the surface connected and the launch backdrop uncovered. When no preview is necessary the harness checks two full completions and overlay clearance. A poster, spinner and outgoing frame never count. This is a browser and GPU timing proxy. It cannot measure actual monitor scanout or prove that every control is interactive. Full measures the incoming full renderer's first GPU completion. The launch overlay and crossfade can finish slightly later.

## One scene at two stages

The left column shows temporary lighting and water. The right column shows the full renderer. Both use the selected terrain and camera. Each pair comes from the same viewport. The desktop preview uses a smaller drawing surface.

| Moving preview | Full render |
| --- | --- |
| ![Desktop preview](live-loading/desktop-switch-preview12.png) | ![Desktop at full detail](live-loading/desktop-switch-full12.png) |
| ![Narrow preview](live-loading/narrow-switch-preview12.png) | ![Narrow at full detail](live-loading/narrow-switch-full12.png) |

## What still costs time

The GPU trace recorded the time each asynchronous render pipeline was requested and when its promise settled. The pool pipeline was the last asynchronous graphics pipeline observed to finish before the first full incoming frame on 13 of 13 cards. Its promise finished a median 129 ms before that frame. Compilation and queue work overlap, so these are wall times and cannot isolate driver execution. The largest gap between preview completions was 1.50 s. A fast first picture can still hitch. Preparing likely next materials early and cutting down the pool variants are the next things to measure.

The first prototype missed the second-frame target on the 1650 and 5060. The bounded lead was added after that result. A separate interruption test on 094500e5b exposed a GPU restart when the selection changed twice before startup finished. 0c154f75a shares the asynchronous cut path with that early replacement and keeps the ring during an interactive opening. The corrected path passed on the RTX 4060 and 4060 Ti. After pressing Next and immediately choosing a different scene while starting, movement took 1.16 and 0.90 seconds respectively. The selected scene reached full rendering in 27.41 and 22.43 seconds. Both runs used a single graphics device and left no stale preview or ring.

Two more starts on the same GTX 1650 host failed before Chrome could create a device. 3e1e48b44 requests a fresh desktop adapter once on that specific stale-instance error. On that host the first request failed at 2.006 s and the retry returned a hardware device at 2.152 s. The table includes this delay. The unit test also covers a repeated failure and an unrelated error. Ordinary startup and post-start cuts used the same rendering approach across the revisions. The table identifies the code used for each measurement. The 1660 SUPER lost its SSH connection during one attempt. A different host completed the run. No failure was assigned a time of zero.

## Verification limits

The test cards are a sample. Laptop power limits, integrated graphics, other vendors, real downloads and the wider scene catalog need separate verification. Software rendering, compact mode, mixing, scrubbing and recording have distinct paths. The timings above do not certify those paths. A desktop GPU selected in a cloud marketplace cannot stand in for a laptop with a similar name.

For release verification, repeat both cold actions per device. Keep the five-second limit on each action separately. Record time to full quality and any device restart independently. During a cold opening press Next, then choose another scene immediately. Confirm the last selection wins, the orb remains clickable, and no old view or ring survives the handoff. Repeat with reduced motion and Full only.
