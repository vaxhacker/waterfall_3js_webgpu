# Prisms of Winter

Search the gallery or tours for **Prisms of Winter**. Each shot is built from exposed controls. **Simulation → Quick** shows the recipe. The tour adds timing and fades. Its eight macro variations per scene also work on individual shots.

| Scene | Where to look | An edit to try |
| --- | --- | --- |
| **Four False Suns** | Two low stars sit above split falls. Count two bright spots beside each star. Each red edge faces its own star. | In **World → Multiple suns**, lower **Second sunlight** to zero. The amber disc and its corona remain. Its two bright spots, halo and light on the ice fade away. |
| **Amber Downpour** | A ringed planet hangs above a methane storm. The smaller rainbow sits just above the lip. | In **Fluid → Water light & rainbows → Spray rainbows**, turn down **Second bow**. Restore it, switch **Fluid → Liquid** to **Water** and compare the green angles. |
| **The Crossing on Nysa** | Two suns behind the camera illuminate a common cloud. Two pairs of arcs cross below a turning ice world. | Lower **Second sunlight** to separate the arcs. Restore it and change **Second sun bearing**. Watch the second pair move together. |

All three scores use a 98 Hz root. **Field recording** is zero, **Live waterfall** is 100% and the reverb uses the modeled scene. Grains come from the synthesized falls. Bells over reversed slices give way to short paired grains and falling drops. A synthesized call and answer closes the sequence. The voices and routing remain editable. Loading a scene preserves the listener's audio on/off choice.

## Place and move the light

1. In **Simulation → World → Multiple suns**, raise **Second sun**. Set its bearing, altitude, radius and color. **Second sunlight** scales its contribution on surfaces, airborne ice and droplets. **Third star** has the equivalent controls. A disc at zero intensity contributes nothing.
2. In **World → Sundogs & halos**, raise **Sundogs** and **Ice halo**. Start with **Halo angle** at 22°, two stars 10–25° above the horizon and a **Sundog height** of 1–3°. Face the stars. The circular halo stays at a fixed angular distance while the two spots follow each source's elevation.
3. In **Apps → Orrery**, turn on the orbital model. **Second sun tracking** and **Third sun tracking** in **Multiple suns** default to zero, preserving the authored horizontal positions. At 1× a companion follows the sidereal sky from its bearing and altitude at day zero. Negative tracking reverses it. Use **Orrery day**, **Sidereal spin** and **Clock rate** to scrub, hold or reverse motion. **World → Sky & sunlight** places the primary manually with Orrery off.
4. For rainbows, turn away from a low star. Select **Methane** or **Water**, raise **Spray rainbow** and **Rainbow mist**, then move the cloud under **Mist placement**. **M → Optics** shows the band angles and the predicted sundog offsets. **M → Lighting** reports each enabled companion's bearing, altitude and visible fraction. The green-angle readout under **Spray rainbows** follows the selected liquid, mixture and arc controls.
5. For a separate study of the ice, choose **World → Planetarium → Fractured ice**. With Orrery active, give the planet a positive angular radius there and bring it above the horizon. **World → Planets & moons** also offers **Ice** for either globe. The surface turns with the existing spin, starting meridian and pole tilt.

## Geometry and approximations

**A companion is a distant direction.** The [observer transform](../../src/simulation/sky/orrery/orrery.ts) uses the local pole from observer latitude and north bearing. Rodrigues rotation through −360° × day × sidereal spin × tracking preserves declination, including at the geographic poles. The primary, moon and planet retain the existing orbital clock. The companions add no binary mass model, tidal forcing or change to gravity.

Both globes can cover a companion. Local light combines the visible fraction above the horizon with the union of the two apparent masks. A shared overlap is counted once. The sky clips photospheres per pixel, while spill uses the disc average. In Orrery mode a [second calculation on each globe](../../src/renderer/sky/orrery/planetarium.wgsl) uses the distant beam before the observer's horizon or eclipse is applied. Each beam receives its own ring shadow, transit or lunar eclipse. The extra light is a diffuse approximation. The primary still drives the reported phase, bounce, cloud detail, flare and terrain shadow map. The two companion stars do not occult each other. Haze, surface highlights and the filtered reflection sky share the same directions.

**Horizontal ice plates produce parhelia.** A ray through a 60° prism sees a projected index n′² = (n² − sin² h) / cos² h at elevation h. The minimum azimuth offset is 2 asin(n′ / 2) − 60°, following [Können's projected-index treatment](https://www.guntherkonnen.com/documents/61/1983_polintdistrhalos_JOSA.pdf). We invert the horizon relation to obtain n from **Halo angle**. At 22°, offsets rise from 22° at the horizon to 28.92° at 30° and 51.92° at 50°. The refracted path vanishes when n′ reaches 2, just above 60° for this setting. The [shader](../../src/renderer/sky/sun/suns.wgsl) tapers each color before that limit and broadens the spot with the disc and plate spread. Random crystal orientations give the separate circular halo. The red and blue plate offsets, −0.004 and +0.006 relative to green, approximate the [Warren and Brandt ice data](https://raw.githubusercontent.com/polyanskiy/refractiveindex.info-database/main/database/data/main/H2O/nk/Warren-2008.yml) at 700, 550 and 430 nm. Tails, pillars, the 46° halo and intensity profiles are artistic approximations.

**Droplet optics depend on the liquid.** For one or two internal reflections set p to two or three. The [angular solver](../../src/simulation/water/water-light.ts) uses sin² i = (p² − n²)/(p² − 1) and sin r = sin i / n. Angular radii about the direction opposite the star are 4r − 2i and π + 2i − 6r. The middle band at unit angular scale and zero echo offset gives the following readings.

| Fluid | Index | Primary | Second | Red edge of the second |
| --- | ---: | ---: | ---: | --- |
| Water | 1.333 | 42.08° | 50.89° | Inside its own arc |
| Methane | 1.290 | 48.77° | 38.93° | Inside its own arc |

Two reflections reverse the colors in either liquid. In methane the entire second bow is nearer the antisolar point, so the water-like dark gap between bows disappears. The [mist pass](../../src/renderer/sky/rainbow.wgsl) and [droplet pass](../../src/renderer/water/water-light.wgsl) share the same three angular bands. Methane's −0.002 and +0.008 index shifts use relative differences in the [90 K methane table](https://raw.githubusercontent.com/polyanskiy/refractiveindex.info-database/main/database/data/organic/CH4%20-%20methane/nk/Martonchik-liquid-90K.yml), based on [Martonchik and Orton](https://doi.org/10.1364/AO.33.008306). That file's phase label conflicts with its filename. Treat the differences as illustrative. The existing refractive index remains the center band. The mixer blends the shifts by methane volume share while retaining the app's effective bulk index. **Bow dispersion**, width, arc placement and color controls can deliberately exaggerate this. The mist uses an approximate finite cloud and a seven-band interpolation. Source discs are treated as points for bow directions. This omits a full wave scattering calculation, pressure and temperature dependence, and refraction through the surrounding air.

[NASA's Titan overview](https://science.nasa.gov/saturn/moons/titan/facts/) describes methane rain beneath orange haze. These scenes imagine a clear interval with direct starlight. In thick haze a visible rainbow may be difficult to see, as discussed in [Optics of Rainbows](https://webs.optics.arizona.edu/gsmith/Rainbow.html). The planets, clear skies, apparent sizes, colors and mixed liquids are fictional. The ice shader draws intersecting ridges, dark troughs and reddish bands in rotating spherical coordinates, inspired by [Europa's fractured surface](https://science.nasa.gov/image-detail/pia18413-reddish-bands-on-europa/). Weather rain can still supply its own droplets independently of the pool.

## Verification

Run the model and renderer checks from the project root. Set `CASCADE_DAWN` only for a trusted local Dawn binding.

```sh
node --test tests/alien-optics.test.mjs
LP_NUM_THREADS=2 CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache node --test tests/alien-optics-gpu.test.mjs
```

The eight [model tests](../../tests/alien-optics.test.mjs) include an independent incidence sweep, tracking over both poles, time reversal, eclipse overlap, material and slider edits, uniform packing in direct and mirrored passes, scene reconstruction and camera framing. The four [GPU probes](../../tests/alien-optics-gpu.test.mjs) scan 4,096 angular or surface samples per row using the production shaders and renderer uniforms. They locate six distinct sundogs, test a forced roughness value, verify local and distant shadows, and compare both bow orders in droplets and mist. Reflected views normally use the filtered sky texture. The extra probe exercises the analytical blur directly.

I inspected offscreen Dawn renders of the authored views, macro variations and individual control changes. The comparison used High quality at 1024 × 576, 160 simulation steps at 30 Hz and draws at the first and last step. Each count compares a fresh scene against the same scene with one control at zero after 5.33 seconds. A pixel counts when the sum of absolute differences across its three 8-bit color channels exceeds three. These counts test response and isolation. They depend on the build and adapter.

| Scene | Control at zero | Pixels changed out of 589,824 |
| --- | --- | ---: |
| Four False Suns | Sundogs | 72,076 |
| Four False Suns | Second sun tracking | 50,942 |
| Four False Suns | Spray rainbow | 0 |
| Amber Downpour | Second bow | 66,926 |
| Amber Downpour | Spray rainbow | 282,682 |
| Amber Downpour | Second sunlight | 0 |
| The Crossing on Nysa | Second bow | 111,431 |
| The Crossing on Nysa | Second sunlight | 377,247 |
| The Crossing on Nysa | Second sun tracking | 81,913 |

## Further studies

- **A longer eclipse.** Give the two stars masses, a separation and a common center of mass. Plot the predicted contact times before adding a second terrain shadow map.
- **A weather window.** Let a changing haze optical depth soften or hide each arc. Compare a broad methane fogbow with a thin rain curtain using explicit methane–ethane dispersion data.
- **Iron under ice.** Let a rusty seep emerge beneath a glacier into clear blue water. Use the existing pigment, ice, fluid and camera controls to study the contrast of Blood Falls without implying a measured local chemistry.
