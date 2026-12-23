# Orrery

The [Lunar Falls experiment](LUNAR-FLIGHT.md) explains surface gravity, pressure, ice and the Sun halo. Each works independently of the clock.

## Playing it

![Orbit view with the live falls inside the dial](orrery/orbit.png)

Open **Apps › Sky › Orrery**, or search for **Antikythera**. The running scene stands behind the dial. Opening, closing, changing view and choosing a body leave the scene alone.

The **Motion** switch says who moves the sky. On **Manual**, every body stays where you put it, apart from a drift speed you gave the Moon or planet. **In orbit**, celestial time carries the bodies. Engaging the orbits starts them from the positions on show, and a line at the foot of the console reports whether anything moved. Switching back returns every body to its hand-placed position and names what moved. **Undo** restores the values the switch replaced. In orbit the Sun can be eclipsed, so its light can change even when its position does not.

**Azimuth** and **Altitude** say where the chosen body is set. While something moves it, the line below the number names every cause: the orbit, a drift, an oscillator, the sidechain or a macro. The button beside it brings the body to rest. **Stop** lets go of it, **Undo** connects it again, and **Hold sky** holds the celestial clock until **Resume**. A mapping swings the body around the place where it is set, so the number stands still and the line shows where the body is now. On the dial a hollow mark stands at the set place, and an arc leads from it to the body. An orbit or a drift carries the place itself along, so the number runs with it, in blue.

Press a body on the dial, or its name in the console, to choose it. The eye shows where it is and turns it off or on: in the camera's frame, out of frame or below the horizon.

| View | Use |
| --- | --- |
| **Orbit** | The sky from above, with 0° behind the falls. Drag a body or the enamel ring to move the chosen one. In orbit it travels along its own path, so a planet near the Sun reaches only some bearings. The rings are evenly spaced and not to scale |
| **Observatory** | The whole sky from the pool, with the horizon across the middle and the zenith at the top. The blue brackets are the frame of the scene camera. On Manual, drag a body or press the sky to place it, also below the horizon. In orbit this view is for looking |
| **Clock** | Celestial time, apart from the time of the waterfall. Run, reverse, hold, halve or double its speed, type the hour, or wind the hand: one turn is one model day. Winding or running the sky engages the orbits. **Sky events** steps to the previous or next new moon, full moon, conjunction and eclipse within two years. **Clockwork** holds the day, the spin and the tide |

![Clock view with the hand at midnight](orrery/clock.png)

On a phone the console sits below the dial:

![Orbit view on a phone](orrery/phone.png)

Press a view again for its guide lines, or for the events on the clock.

Everything opens in the console and nothing opens over the falls. **Mechanics** moves the chosen body. **Light & sky** holds its surface, its light and the ways to Beamz and SKYYB0X1000. The Sun's disc and halo are in SunO))). In orbit, Mechanics also has your latitude, north, meridian and axial tilt. Go back by the same button, by the picture or with Escape.

Drag any number, turn its small dial, use the arrow keys, or click to type it. Hold Shift for fine movement, and press Escape during a drag to cancel it. A body in the hand and its number stay under the hand, even while an oscillator or the orbit moves the body. While a value is in use, its sources stand at the foot of the console: A to D, the sidechain, the amount and range (**Amount**, once a source is connected) and the pin. Azimuth in orbit is mapped by the body's angle on its path. Altitude in orbit has no single setting to map. A mapped value appears beside the authored one. On the dial an arrow key moves a body by 0.1° and Shift by 1°. On the clock an arrow winds ten minutes, Shift an hour and forty, Page Up and Page Down a day, and Home returns to day zero.

The screws and markers sway for a moment after a drag, except with reduced motion. While the sky is at rest the engraving does not redraw. The picture follows the scene at up to 20 frames a second and stops with it.

**Orbit preset** first offers three speeds that keep every position. The next pages set a whole sky. Those change only the orbital controls and the switch. Planet and Moon artwork, lighting gains, gravity, audio, camera and weather stay as they are. **Totality** puts a held eclipse 17° above the horizon at bearing 0°. Aim the camera there if the scene faces elsewhere. **Ring of fire** reduces the Moon's apparent radius. **Copper moon** places a full Moon in the host's shadow. **Spring tide** starts the clock and raises the tide setting to 26 cm. **Twin arcs** and **Retrograde** explore two nearby companions. **Earth clock** uses an enlarged Mars-like heliocentric track. **Titan clock** and **Europa clock** place a parent planet in a nearly stationary part of the sky. Select Saturn or Jupiter as the planet style if desired.

With the Moon chosen, **Mechanics › Move Moon to** sets it on its ascending node at a solar elongation of 0°, 90° or 180°. It changes only Moon angle, node and orbital phases. The clock keeps moving, so hold it first at high rates.

The observer and orbit periods use logarithmic dial travel, range mapping, automatic macro spans and interpolation. Angular transitions take the short path across ±180°. Existing routes continue to act on recalled or aligned values. The switches are discrete.

## Model and limits

* Day equals day offset plus simulation seconds times clock rate. Negative rates run backward. Zero holds the offset day while the waterfall can keep running. In the Orrery a new rate also shifts the day offset, so the sky continues from what it shows. If that offset would pass one year, the count restarts at day zero from the same sky. A rate changed elsewhere, such as from a pinned dial, a macro or an oscillator, counts from the scene's time origin and can move the sky at once. Restore, share links, scrubbing and photographic samples use that same clock.
* Each companion has a period, starting mean anomaly, eccentricity, inclination, ascending node, periapsis and angular radius. The solver reduces mean anomaly, solves `E − e sin E = M` by Newton iteration and rotates the orbital plane into the ecliptic, following [JPL's orbital transform](https://ssd.jpl.nasa.gov/planets/approx_pos.html). The observer has a circular annual orbit, axial tilt, latitude, local meridian, sidereal spin and north bearing. World axes are east +X, up +Y and north −Z before applying bearing.
* Solar orbit mode uses `a / a₀ = (period / year)^(2/3)` and subtracts the observer's heliocentric position. It computes illumination at the planet and renders a superior conjunction behind the Sun. Exact co-location hides the disc. Nearby companions use parallel solar rays. Apparent radii scale with distance and cap at 20° for the Moon and 32° for the planet.
* The Earth clock uses a 27.322-day sidereal lunar period and a 365.256-day year, yielding about 29.53 days between new moons. See [NASA's Moon phases](https://science.nasa.gov/moon/moon-phases/). The example parent tracks use rounded periods and eccentricities from [JPL mean satellite elements](https://ssd.jpl.nasa.gov/sats/elem/) and representative planetary sizes and rotation parameters from [JPL planetary parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html). Their spins are synchronous to displayed precision. Elliptical motion causes visible libration.
* The starting angles are staged. These are independent two-body approximations with no real calendar epoch, perturbations, light travel time, topocentric parallax or atmospheric refraction. Use [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/manual.html) for dated observations.
* The solar light term combines the apparent circular lens area with the fraction of the Sun above the horizon. A 96-strip integral removes double counting where two foreground masks overlap on the Sun. The fragment shader draws the actual limb, mask and a warm penumbra on the Moon. The bounce estimate averages umbra and penumbra coverage. Large stylized discs, rings, flattening and simultaneous horizon crossings can differ from the circular light estimate. Night exposure, stars, ambient light, clouds, painted panoramas, auxiliary suns and the optional artistic transit shadow remain scene choices.
* The open pool uses an ideal equilibrium tide. For `P₂(y) = (3y² − 1)/2` and lunar distance ratio `ρ = r / r_peri`, height is `A [P₂(moon.y) / ρ³ + 0.46 P₂(sun.y)] / 1.46`. The Sun weight is an artistic Earth-like constant. [NOAA describes the inverse-cube dependence](https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html) and [spring and neap alignment](https://oceanservice.noaa.gov/facts/springtide.html). The height moves the rendered pool, buoyancy surface and picking ray. It leaves waterfall gravity and the volume-conserving hard-floor film alone. Hiding a disc changes its visibility and light, while the independent tide dial can still use its direction. There is no ocean bathymetry, tide lag or tidal response to the second companion.

## Verification

| Check | Evidence in the isolated checkout |
| --- | --- |
| Type checks and lint | `npm run check` and Biome on changed TypeScript, JavaScript and CSS passed |
| Mechanics | `node tests/orrery.test.mjs` passed 16 tests covering Kepler residuals and equal areas through e = 0.8, poles, reversed clocks, phases, transits, overlapping masks, inverse alignment, synchronous libration, two tide bulges, picking, all programs, individual GPU input changes and A–D movement for each dial, sidechain mapping, scene JSON and compressed links, GPU buffers, live math, 2,000 stress samples and log interpolation |
| Related tests | Seven test files passed together for macros, Orrery, parameter coverage, Planetarium, randomization, render controls and water light |
| Orrery views | `node tests/orrery-clock.test.mjs` covers engaging and undoing orbits in Hidden Sanctuary, The Dreaming Reef, Lunar Falls and Two Dawns at Longdendale, dial and sky placement, speed changes, winding, event search, phase names, the horizon projection and the camera frame against Three. `node tests/brass-parts.test.mjs` covers the dial scales and the sway |
| Components | `tests/console-parts-device.mjs` and `tests/orrery-device.mjs` passed in Chrome on their own. The full `npm run play -- --test --background --interface` run, which includes them, has not been repeated on this face. `tests/orrery-device.mjs` checks six window sizes from 320 to 1200 px, every console page and the three ways back, looking without edits, dragging in both motions by mouse and touch, Escape, Shift, keyboard, exact values, mapping, what moves a reading and how it stops, a body and its number held against an oscillator and a drift, a jump to every key, reduced motion and drawing at rest. It also checks that no text stands over the falls |
| Whole app | On 1440 × 900 with software WebGPU, a scripted visit opened every console page and view in Lunar Falls. Browsing left every setting unchanged, engaging the orbits moved nothing, and dragging the planet a quarter turn changed its azimuth by 90°. The same visit at 390 × 844 also passed: Undo restored every setting and a quarter turn of the hand moved the clock six hours. The Chrome smoke fixture has not passed with this face yet: its last attempt stalled on software WebGPU |
| WebGPU pixels | Measured before this face. `npm run play -- --test --background --smoke-only --orrery` runs the smoke fixture and an isolated Chrome SwiftShader study. Set `ORRERY_CAPTURE=1` for optional PNG captures in `.cache`. Ten 384 × 216 frames use the production renderer and a synthetic texture array. They test geometry, light and water independently of photographic texture quality |
| CPU cost | `node tests/orrery-performance.mjs` on Node 20.20.0, median of five 20,000-evaluation batches after warm-up. Disabled pool 0.016 µs, moving pool 2.107 µs, full nearby model 8.482 µs, heliocentric model 8.528 µs, simultaneous eclipse 9.190 µs. These are local CPU measurements |

Two successful SwiftShader runs reproduced the same measurements. The saved manual and bypass PNGs were byte-identical. Clear sunlight increased the frame mean by 80.58 on an 8-bit channel scale over totality. Annularity increased the upper-half mean by 47.35. Lunar shadow changed 467 upper-half pixels. Changing tide moved 4,238 lower-half pixels and left the top quarter unchanged. Turning the compass changed 45,459 pixels. A changed pixel has an absolute difference in summed RGB greater than five. Software rendering took about 41–42 seconds for the first frame and 5–11 seconds for subsequent frames, including readback. This does not estimate hardware frame rate. Direct native Dawn stopped on a host futex error, so GPU evidence is limited to browser WebGPU. No physical GPU or human usability assessment is claimed.

## Registering another instrument

1. Define numeric controls and help together in `src/sim` with `defineDials`. Include defaults for old scenes, the public control table, search labels, switch metadata, appropriate randomization locks and validation. Keep base values separate from live modulation.
2. Add a unique id, title, group and owned keys to `src/ui/instrument-catalog.ts`. Use the matching group in `instrument-menu.ts`. The catalog supplies Apps search paths and the top-level window. Only sound instruments need an audio bus.
3. Register the Lit element and tag in `src/ui/instrument-view.ts`. Reuse `SettingsPanel`, the existing tune, mapping and pin events, `preset-picker instant` for immediate programs and `VisibleMeter` for a running display. Send existing controls through `open-section` so links focus the actual editor. The window owns navigation. A separate simulation or rendering path consumes the settings even when it is closed.
4. Add the id and element to `tests/app-windows.mjs`, include the component fixture in `tests/interface.mjs`, and register model tests in `tests/world-suites.mjs`. Verify one owner per key, exact edits, modulation, restore, silent navigation, rendering, narrow layouts and suspended meters.
