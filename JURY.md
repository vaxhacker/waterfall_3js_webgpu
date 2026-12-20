# Cascɐdè • Original opening shots

[Play](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Current catalog](CATALOG.md) · [Side by side](docs/reviews/SCENES.md) · [Changes since the review](STUDIO-CHECKLIST.md)

The same problem showed up in two very different places. The oil in *Motor Oil Mirage* is easy to spot on the pool and hard to follow down the rock. In *Heather Honey*, the sound nearly disappears at the bottom of each swell. Both need a cue that lasts through the whole movement, a grazing highlight on the oil and a quiet bed of bubbles under the honey.

## After the review

The [98 paired views](docs/reviews/SCENES.md) keep each earlier frame beside a fresh render. The new pictures use the production shaders with High detail, a settled camera and a loaded atlas. Differences in resolution, weather, wave phase and framing make these a composition check. The table below records the original review.

### Check the camera in Chrome

![Twelve shots from the 1.2 review](renders/Views-120.webp)

Each row goes from left to right. The Other End uses the same Dawn render as the comparison page. For the other eleven shots the headless Chrome run uses WebGPU on SwiftShader, 512 × 288, High, SDR, a stationary camera at the end of the entrance, and a paused simulation. Thundersnow uses the first flash. The [quality test](tests/quality.mjs) checks scene identity, requested detail, reported browser errors and image range. A visible image still needs a composition review.

| Left | Centre | Right |
| --- | --- | --- |
| Hidden Sanctuary | Thundersnow | Before the Plunge |
| The Clockmaker’s Well | Blackwater Exchange | Cloud Customs |
| The Other End | The Big Drip | The Bronze Giant |
| The Windmill Demo | Rain on the Desktop | Flood Control Room |

### Why Saturn still jumped

The ring tilt passed a 1,500-sample movement test. The shadow on the planet was a different problem. It crossed the ring divisions at a grazing angle, sometimes squeezing several divisions into one pixel. Filtering now uses the angular pixel size and local slope. The [Saturn scene](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=4ochk7) also puts the sun farther from the ring plane.

For a repeatable comparison, we rendered three variants at 896 × 504. Each used nine frames 1/60 second apart at the start of each quarter of a 25-second turn. The counts cover the same region from x 373 to 845 and y 38 to 209. They include genuine movement, especially stars. A large second difference means the change in grayscale between frames changed by more than 16 code values on the next frame.

| Version | Changes over 16 | Over 48 |
| --- | ---: | ---: |
| Original | 6,703 | 450 |
| Filtered at matched original settings | 1,900 | 95 |
| Filtered and reframed | 1,307 | 40 |

In the slowest interval the original count was 73. The matched frame had 72, the reframed one 97. Real display pacing is a separate [hardware check](PERFORMANCE.md).

## What we measured

Aggregate results cover the original 400 shots. Individual notes cover scenes still available. Three independent model reviewers scored the original 1.1.2 opening frames in Chrome. They used contact sheets and selected larger views. Each also assessed the sound settings and measurements from a 12-second stereo render at 32 kHz per scene. Sound ratings are estimates based on those signals and patches. Listening on speakers and headphones, mixing longer tours, and checking other camera angles are separate tests.

A high score means the scene works in its intended style. The averages weight all three reviews equally. Use the individual notes to decide what to change. A stylized shot can rate highly alongside a realistic one. The linked scenes open the current build. ⚡ marks scenes with lightning. Scores stay tied to the original evidence.

| Review | Visual focus | Sound focus | Picture / 10 | Sound / 10 |
| --- | --- | --- | ---: | ---: |
| Art direction | Framing, light and color | Texture and movement | 8.26 | 7.32 |
| Scene identity | Clarity and character | Arrangement and musical fit | 8.66 | 7.43 |
| Physics and audio | Gravity, contact and materials | Headroom, stereo balance and dynamics | 7.95 | 6.86 |

Across 80 minutes of original renders, the highest sample peak was -9.10 dBFS. The median scene level was -24.87 dBFS RMS. These are sample and energy measurements. They do not predict perceived loudness or intersample peaks.

## Scores and notes by original review number

| Review | From | Through |
| --- | --- | --- |
| [001–050](docs/reviews/001–050.md) | Hidden Sanctuary | Scarlet Flyway |
| [051–100](docs/reviews/051–100.md) | River Glass | Keeper of the Coals |
| [101–150](docs/reviews/101–150.md) | The Sunken Sun | Storm at the Abbey |
| [151–200](docs/reviews/151–200.md) | The First Peal | Death Valley · Badwater Break |
| [201–250](docs/reviews/201–250.md) | Everest · The White Stair | Parallax at Dam Seven |
| [251–300](docs/reviews/251–300.md) | The Aperture Opens | Neptune · Eye of the Wind |
| [301–350](docs/reviews/301–350.md) | Blackwater Exchange | The Mill Without a Key |
| [351–400](docs/reviews/351–400.md) | Customs on Europa | Hot Master |

## Keep these opening views

Scores run in order from art direction to scene identity to physics and audio.

| Open scene | Three scores | Mean | Review |
| --- | --- | ---: | --- |
| [Beyond the Western Rain](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=sazqub) | 9.4 · 9.4 · 8.8 | 9.20 | [No. 371](docs/reviews/351–400.md#scene-371) |
| [Vesper Quay](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=l66uok) | 9.5 · 9.4 · 8.7 | 9.20 | [No. 229](docs/reviews/201–250.md#scene-229) |
| [Before the Plunge](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1p0cm88) | 9.4 · 9.3 · 8.8 | 9.17 | [No. 98](docs/reviews/051–100.md#scene-98) |
| [Multnomah Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1qbu8ls) | 9.3 · 9.4 · 8.8 | 9.17 | [No. 139](docs/reviews/101–150.md#scene-139) |
| [The Last Bend](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=dx9o7b) | 9.3 · 9.3 · 8.8 | 9.13 | [No. 356](docs/reviews/351–400.md#scene-356) |
| [The Other End](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1a7ox8v) | 9.1 · 9.5 · 8.8 | 9.13 | [No. 314](docs/reviews/301–350.md#scene-314) |

## Revisit the water and composition

Scores run in order from art direction to scene identity to physics and audio.

| Open scene | Three scores | Mean | Review |
| --- | --- | ---: | --- |
| [Motor Oil Mirage](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1cgfn4d) | 6.5 · 6.7 · 6.3 | 6.50 | [No. 108](docs/reviews/101–150.md#scene-108) |
| [Sunken Keep](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1u6papi) | 6.4 · 7.4 · 6.1 | 6.63 | [No. 11](docs/reviews/001–050.md#scene-11) |
| [Terminal Velocity](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1aexw38) | 7.2 · 6.5 · 6.6 | 6.77 | [No. 59](docs/reviews/051–100.md#scene-59) |
| [C Drive](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1s0ziy2) | 7.1 · 7.2 · 6.0 | 6.77 | [No. 119](docs/reviews/101–150.md#scene-119) |
| [Last Window Awake](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=9u8x7s) | 7.2 · 6.5 · 6.7 | 6.80 | [No. 176](docs/reviews/151–200.md#scene-176) |
| [Thundersnow](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=4y5cau) ⚡ | 6.9 · 6.8 · 6.8 | 6.83 | [No. 55](docs/reviews/051–100.md#scene-55) |
| [Nothing but Rings](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=321m52) | 6.8 · 7.1 · 6.6 | 6.83 | [No. 241](docs/reviews/201–250.md#scene-241) |
| [Blue by Degrees](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=c20sz3) | 6.9 · 6.6 · 7.1 | 6.87 | [No. 243](docs/reviews/201–250.md#scene-243) |
| [Mercury Loop](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=r7tqns) | 6.4 · 7.4 · 6.9 | 6.90 | [No. 19](docs/reviews/001–050.md#scene-19) |
| [Saddle of Stars](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=bk0n8i) | 6.4 · 7.3 · 7.1 | 6.93 | [No. 16](docs/reviews/001–050.md#scene-16) |
| [Fish in the Monitor](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=8z71y7) | 6.3 · 7.6 · 6.9 | 6.93 | [No. 177](docs/reviews/151–200.md#scene-177) |
| [Inside the Petal](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=18cn33i) | 6.8 · 7.2 · 6.8 | 6.93 | [No. 333](docs/reviews/301–350.md#scene-333) |
| [Ice Cathedral](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=16stvdc) | 6.6 · 7.1 · 7.2 | 6.97 | [No. 7](docs/reviews/001–050.md#scene-7) |
| [The White Cut](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=137thip) | 6.8 · 8.0 · 6.2 | 7.00 | [No. 338](docs/reviews/301–350.md#scene-338) |
| [Wireframe Island](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=a8uxa6) | 7.2 · 7.1 · 7.0 | 7.10 | [No. 353](docs/reviews/351–400.md#scene-353) |

## Revisit the mix

Scores run in order from art direction to scene identity to physics and audio.

| Open scene | Three scores | Mean | Review |
| --- | --- | ---: | --- |
| [Heather Honey](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=vfmdk9) | 4.8 · 4.4 · 4.9 | 4.70 | [No. 364](docs/reviews/351–400.md#scene-364) |
| [Bass Fissure](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1622ix1) | 5.2 · 4.2 · 5.7 | 5.03 | [No. 158](docs/reviews/151–200.md#scene-158) |
| [Obsidian Forge](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=ygo8hj) | 4.9 · 5.1 · 5.2 | 5.07 | [No. 25](docs/reviews/001–050.md#scene-25) |
| [Black Transit](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=gbtav7) | 4.9 · 5.2 · 5.5 | 5.20 | [No. 57](docs/reviews/051–100.md#scene-57) |
| [Static Bloom](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1lojmuo) | 5.0 · 4.7 · 5.9 | 5.20 | [No. 156](docs/reviews/151–200.md#scene-156) |
| [Hotline 2400](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=12o2qu4) | 5.1 · 5.1 · 5.6 | 5.27 | [No. 94](docs/reviews/051–100.md#scene-94) |
| [100% Electronica](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=77307a) | 5.3 · 4.6 · 5.9 | 5.27 | [No. 152](docs/reviews/151–200.md#scene-152) |
| [The Last Chord](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=161t57q) | 5.3 · 4.3 · 6.3 | 5.30 | [No. 160](docs/reviews/151–200.md#scene-160) |
| [Caldera](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=niitcx) | 5.0 · 5.2 · 5.8 | 5.33 | [No. 21](docs/reviews/001–050.md#scene-21) |
| [Lunar Dub](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1gf7z94) | 5.5 · 4.5 · 6.1 | 5.37 | [No. 159](docs/reviews/151–200.md#scene-159) |
| [Motor Oil Mirage](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1cgfn4d) | 5.2 · 5.5 · 5.5 | 5.40 | [No. 108](docs/reviews/101–150.md#scene-108) |
| [Last Raster](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=16rju8i) | 5.1 · 5.1 · 6.2 | 5.47 | [No. 112](docs/reviews/101–150.md#scene-112) |

## Where the picture scores diverge

Scores run in order from art direction to scene identity to physics and audio.

| Open scene | Three scores | Mean | Review |
| --- | --- | ---: | --- |
| [Scarlet Flyway](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=wae6pb) | 8.1 · 9.0 · 6.9 | 8.00 | [No. 50](docs/reviews/001–050.md#scene-50) |
| [Ruby Narrows](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=16hotll) | 7.0 · 9.1 · 7.0 | 7.70 | [No. 77](docs/reviews/051–100.md#scene-77) |
| [Executive Aquarium](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=t0q56s) | 6.6 · 8.6 · 7.1 | 7.43 | [No. 255](docs/reviews/251–300.md#scene-255) |
| [Acid Test No. 5](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1o5naxc) | 7.1 · 9.0 · 7.7 | 7.93 | [No. 392](docs/reviews/351–400.md#scene-392) |
| [Alien Spring](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1evkqip) | 6.7 · 8.6 · 6.8 | 7.37 | [No. 22](docs/reviews/001–050.md#scene-22) |
| [Scarlet in Profile](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=eyg4hh) | 8.7 · 9.2 · 7.3 | 8.40 | [No. 99](docs/reviews/051–100.md#scene-99) |
