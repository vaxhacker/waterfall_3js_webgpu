# Firefox startup at 3440 × 1280

This study ends at revision `8fbca9020`. See [the matched follow-up](FIREFOX-QUICK.md#matched-starts-with-early-compilation) for the newer opt-in path.

The second Quick build cut first-visit reveal time on the RTX 3080 Ti from **23.478 s in Auto to 9.611 s** with frame readback enabled. The previous Quick build took 10.443 s. Across 14 NVIDIA models measured with readback, the median fell from **21.76 s** in Auto to **9.48 s** in earlier Quick and **8.20 s** in this revision. Quick beat both earlier builds on every first visit in this group. Each comparison uses the same host for all three builds.

Keep Quick opt-in. The first picture trades detail for startup time. The 3440 × 1280 Quick viewport started with a 1100 × 409 simulation canvas and a 1024-pixel material atlas. Quick caps playback at 30 FPS. The regular release can start at a higher resolution and change it automatically. Use the two Quick columns to isolate this revision better.

## The 3080 Ti case

The closest host had a 12 GB 3080 Ti, i7-5820K, X99M-Gaming 5 board, about 32 GB RAM and NVIDIA driver 595.99.02. The container did not expose the DIMM type. With the normal presentation preference all three builds on this virtual display failed. With readback the first complete main frame arrived at 20.491 s in Auto, 9.945 s in earlier Quick and 8.840 s in Quick. The longest overlapping pipeline job went from 17.572 to 6.142 to 4.934 s. These jobs overlap asset loading, so adding the timings would double count work.

Reloads on the same card took 3.477, 2.811 and 3.274 s respectively. Reloading took 463 ms longer than in earlier Quick. Across the 12 hosts that completed all three reloads with readback, medians were 2.57, 2.41 and 2.50 s. Quick beat earlier Quick on just 4 of those reloads. Prioritize the first visit and retest reloads before any wider rollout.

## With frame readback

Times are seconds to hide the launch screen. The gap is the longest interval between observed changes to the simulation clock during the first visit's eight-second sample. OOM means Firefox reported an out-of-memory error. Lost indicates device loss. Timeout means the suite never saw all four main frames complete. A dash means the first visit failed, so no repeat was attempted.

| GPU | Auto | Earlier Quick | Quick | Auto reload | Earlier reload | Quick reload | Quick gap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GTX 1080 Ti | 15.871 | 11.369 | 10.938 | 2.367 | 1.941 | 1.615 | 60 ms |
| RTX 2060 | 24.742 | 11.540 | 10.041 | 3.631 | 3.706 | 3.361 | 201 ms |
| RTX 3050 | 25.068 | 9.671 | 8.214 | 2.919 | 2.405 | 2.455 | 143 ms |
| RTX 3060 | 26.262 | 10.421 | 8.981 | 2.553 | 2.438 | 2.542 | 108 ms |
| RTX 3070 | 23.114 | 9.437 | 8.182 | 2.661 | 2.500 | 2.631 | 142 ms |
| RTX 3070 Ti | 17.349 | 7.795 | 6.826 | 2.475 | 1.925 | 1.953 | 73 ms |
| RTX 3080 Ti | 23.478 | 10.443 | 9.611 | 3.477 | 2.811 | 3.274 | 126 ms |
| RTX 3090 | 20.708 | 8.801 | 7.929 | 2.494 | 2.417 | 2.685 | 55 ms |
| RTX 4060 Ti | 22.809 | 9.525 | 8.349 | 2.596 | 2.355 | 2.439 | 63 ms |
| RTX 4070 | 16.641 | 7.739 | 6.887 | 2.530 | 1.938 | 2.007 | 61 ms |
| RTX 4070 Ti | 13.300 | 6.366 | 5.649 | 1.967 | 2.045 | 1.712 | 58 ms |
| RTX 5060 Ti | 17.415 | 7.816 | 6.856 | 2.210 | OOM | 1.849 | 51 ms |
| RTX 5070 | 27.883 | 13.081 | 11.067 | 3.337 | 3.291 | 3.187 | 174 ms |
| RTX 5070 Ti | 20.180 | 8.247 | 7.254 | OOM | OOM | 1.874 | 50 ms |

11 of 14 Quick first visits finished within 10 seconds. The fastest was 5.649 s. The five-second goal remains open. Across the 28 successful Quick visits, the longest sampled gap was 201 ms and the longest observed return to motion after Resume was 85 ms. No automatic detail upgrade ran during these samples. The median longest pipeline job went from 16.52 to 5.05 to 4.01 s. Median first main frame times were 19.07, 8.77 and 7.52 s.

## With the normal presentation preference

These runs also used a Linux virtual display and explicitly enabled WebGPU. The GTX 1660 Ti and RTX 3080 only ran in this group. Five of thirteen Quick starts passed, including the 6 GB GTX 1660 Ti and 6 GB RTX 3050. Only 4 hosts completed the three first visits in this group. Avoid pooling these observations with readback.

| GPU | Auto | Earlier Quick | Quick | Auto reload | Earlier reload | Quick reload | Quick gap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GTX 1660 Ti | 22.021 | 8.744 | 7.723 | 2.641 | 2.352 | 2.214 | 109 ms |
| RTX 2060 | 25.650 | 11.813 | 10.173 | 3.504 | 3.088 | 2.966 | 120 ms |
| RTX 3050 | Lost | OOM | 8.129 | — | — | 2.335 | 51 ms |
| RTX 3060 | Lost | OOM | OOM | — | — | — | — |
| RTX 3070 | 21.548 | 9.383 | 8.169 | OOM | 2.835 | 2.512 | 60 ms |
| RTX 3070 Ti | OOM | OOM | OOM | — | — | — | — |
| RTX 3080 | 16.534 | 7.654 | 6.621 | 2.435 | 2.017 | 1.892 | 87 ms |
| RTX 3080 Ti | OOM | OOM | OOM | — | — | — | — |
| RTX 3090 | OOM | OOM | OOM | — | — | — | — |
| RTX 4060 Ti | Lost | OOM | OOM | — | — | — | — |
| RTX 4070 | Lost | Timeout | Timeout | — | — | — | — |
| RTX 5060 Ti | OOM | OOM | OOM | — | — | — | — |
| RTX 5070 Ti | OOM | OOM | OOM | — | — | — | — |

Firefox logged repeated DMA-BUF import refusals on the virtual display during diagnostic runs on the 3080 Ti and 5060 Ti. The 3080 Ti and 3080 both passed all 285 Firefox shader checks. An OOM message alone does not establish that the card ran out of VRAM. Several systems finished when the temporary test profile requested frame readback. Three reloads still reported OOM with readback. A failed check is recorded even if an automatic restart eventually produced a picture.

## Measurement and limits

- The December 31, 2026 sweep covered 16 distinct NVIDIA models across 19 verified interruptible Vast hosts that reached Firefox. Some hosts ran both presentation modes. The 3050, 3070 Ti and 3090 used different hosts between groups. Mixed CPUs, drivers and cache state make these comparisons unsuitable for ranking cards.
- Linux Firefox 162.0.2, headed Xvfb, DPR 1, 24 Mbit/s aggregate loopback, WebGPU enabled in disposable profiles. Vulkan reported NVIDIA and the suite rejected fallback adapters. Each build started in a fresh profile and then reloaded in that same profile. Build order varied. Driver and OS caches may be warm.
- Auto used the 1.28.0 launch assets at build `92cb0d9c84fe74a4`. Earlier Quick used `b71da4f7e` with scripts `0fd2987d791d3cb3`. Quick used `817dc7ffa` with scripts `7028836022d5f948`. Both Quick builds used the same release assets and `?lite=quick`. The sweep used local startup bundles, with no deployment.
- Each successful visit required four completed main frames, advancing simulation time, a hidden launch screen, visible Pause and Resume controls that worked, and one hardware device. The motion window starts after both reveal and the fourth frame. It excludes any earlier stall and does not measure monitor scanout. Loading full effects later can still cause a stall.
- The tables cover 136 recorded visits, including 24 out-of-memory errors, four device losses and two timeouts. Setup-only rentals, interrupted transfers, diagnostic reruns and screenshots are excluded. A stopped test runner was resumed on the same 1080 Ti and 3050 hosts. The 3050 Quick measurement used a fresh browser after the interrupted launch. Results represent one measured pair per configuration. Repeat on the affected Windows or Linux desktop with its stock Firefox profile before generalizing.

## Reproduce

See [Firefox Quick](FIREFOX-QUICK.md) for build and shader checks. Run the following against the corresponding built directories. Omit `--readback` from both commands for normal presentation. Use the current suite with each build. The readback switch requests `dom.webgpu.allow-present-without-readback=false` only in the temporary profile.

```sh
npm run test:firefox -- --headed --enable-webgpu --readback --viewport 3440x1280 --mbps 24 --watch-ms 8000 --interact
npm run test:firefox -- --headed --enable-webgpu --readback --viewport 3440x1280 --mbps 24 --watch-ms 8000 --interact --quick
```

Matching Quick screenshots at 3440 × 1280 on the 4070 Ti and 412 × 915 on the 3090 showed the same layout and framing across revisions. The narrow check used desktop Firefox at a small viewport. The water was moving in each capture.
