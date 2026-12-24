# Orrery

Move the Sun, the Moon and a planet by hand, or let a clock carry them. [Lunar Falls](LUNAR-FALLS.md) explains surface gravity, pressure, ice and the Sun halo, which work independently of that clock.

## Playing it

![Orbit view with the live falls inside the dial](studio/orrery-orbit.png)

Open **Apps › Sky › Orrery**, or search for **Antikythera**. The running scene stands behind the dial. Opening, closing, changing view and choosing a body leave the scene alone.

The **Motion** switch says who moves the sky. On **Manual**, every body stays where you put it, apart from a drift speed you gave the Moon or planet. **In orbit**, celestial time carries the bodies. Engaging the orbits starts them from the positions on show, and a line at the foot of the console reports whether anything moved. Switching back returns every body to its hand-placed position and names what moved. **Undo** restores the values the switch replaced. In orbit the Sun can be eclipsed, so its light can change even when its position does not.

**Azimuth** and **Altitude** say where the chosen body is set. While something moves it, a line below the number names the cause: a drift, an oscillator, the sidechain or a macro. It also names the setting behind it when that moves more than this number, as latitude moves the whole sky. **Stop** lets go of all it names, and **Undo** connects it again. In orbit the sky has a line of its own above that one: **Hold sky** holds the celestial clock and **Resume** starts it again. A mapping swings the body around the place where it is set, so the number stands still and the small figure above it shows where the body is now. On the dial a hollow mark stands at the set place, and an arc leads from it to the body. An orbit or a drift carries the place itself along, so the number runs with it, in blue.

Press a body on the dial, or its name in the console, to choose it. The switch under the name shows or hides it, and the line below says where it is: in the camera's frame, out of frame or below the horizon. In the list a name chooses a body and closes the list. The switch at the end of its row shows or hides that body and leaves the list as it is. A hidden body that is chosen keeps an empty ring on the dial.

| View | Use |
| --- | --- |
| **Orbit** | The sky from above, with 0° behind the falls. Drag a body or the enamel ring to move the chosen one. In orbit it travels along its own path, so a planet near the Sun reaches only some bearings. The rings are evenly spaced and not to scale |
| **Observatory** | The whole sky from the pool, with the horizon across the middle and the zenith at the top. The blue brackets are the frame of the scene camera. On Manual, drag a body or press the sky to place it, also below the horizon. In orbit this view is for looking |
| **Clock** | Celestial time, apart from the time of the waterfall. Run, reverse, hold, halve or double its speed, type the hour, or wind the hand: one turn is one model day. On Manual the clock stands still, and a speed you set waits for the orbits. **Sky events** steps to the previous or next new moon, full moon, conjunction and eclipse within two years. **Clockwork** holds the day, the spin and the tide |

![Clock view with the hand at midnight](studio/orrery-clock.png)

On a phone the console sits below the dial:

![Orbit view on a phone](studio/orrery-phone.png)

**Orbit guide**, or **Sky grid** in the Observatory, lights up the guide lines of the view.

Everything opens in the console and nothing opens over the falls. **Mechanics** moves the chosen body. **Light & sky** holds its surface, its light and the ways to Beamz and SKYYB0X1000. The Sun's disc and halo are in SunO))). In orbit, Mechanics also has your latitude, north, meridian and axial tilt. Go back by the same button, by the picture or with Escape.

Drag any number, turn its small dial, use the arrow keys, or click to type it. Hold Shift for fine movement, and press Escape during a drag to cancel it. A body in the hand and its number stay under the hand, even while an oscillator or the orbit moves the body. While a value is in use, its sources stand at the foot of the console, as beside any slider: A to D, the sidechain and the pin. Hold a source, or press ↓ on it, to open its amount and range. Azimuth in orbit is mapped by the body's angle on its path. Altitude in orbit has no single setting to map. A mapped value appears beside the authored one. On the dial an arrow key moves a body by 0.1° and Shift by 1°. On the clock an arrow winds ten minutes, Shift an hour and forty, Page Up and Page Down a day, and Home returns to day zero.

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
