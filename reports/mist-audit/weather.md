# Weather, wind and fog in WaterfallSim

Source audit of main a24b9edfb. Paths below start in src unless marked otherwise. These are code findings and proposed checks. The accompanying report gives controlled CPU measurements.

## What the artist already has

**Weather opens Local Forecast.** They are two labels for app ID `forecast` (app-titles.ts:9, ui/config/titles.json:43, ui/scene-apps.ts:160–167). DRYFT’s Scene wind button already jumps to its `wind` setting. The weather station edits saved peak values and displays changing conditions (ui/dryft-station.ts:162–165, ui/local-forecast.ts:32–89). Keep that route.

| Existing editor | Controls, default and range | What to show beside the falls |
|---|---|---|
| Local Forecast, Wind & gusts | Crosswind `wind` 0.3, −4 to 4 m/s. `gust` 0.42, 0–2×. `gustPeriod` 9, 0.5–36 s. Sway speed `breeze` 0.76, 0–4× | Signed mean X wind and a separate origin gust reading |
| Motion, Plant movement | `bearing` 22°, −180 to 180°. `windScale` 4.6, 0.2–25 m | Direction and width of the travelling gust front |
| Local Forecast, Visibility | Mist density `mist` 49, 0–200%. Mist drift `mistDrift` 0.9, 0–3×. Atmosphere `haze` 1, 0–2× | Which rendered layers respond to each setting |
| Local Forecast, Precipitation | Weather starts Clear. Intensity `rain` 58, 0–100%. Side drift `slant` 1.5, −18 to 18 m/s. `fallSpeed` 1, 0.1–3× | Precipitation can move sideways in calm air |
| Local Forecast, Snow & lightning, also Ice waterfall and Icicle | `airTemp` −12, −55 to 35 °C | Live air temperature, distinct from bath and lip water temperatures |
| Motion, Wind & fog machines | `fanPower` 0, 0–32 m/s. `fogClouds` 0–2,048, initially off. `fogLift` 0.13, −0.7 to 2 m/s | Aimed local airflow and an independently aimed artificial source |

Defaults and placement come from sim/config/water.json:33,102, weather.json:2,27–32,39,47–49, lighting.json:51,64, startup.json:81, sim/airjet.ts:5–65,104–113, ui/setting-locations.ts:43,771–775,831,910 and ui/airjet.ts:3–44. A preset can override these defaults.

## Why a single wind gauge would mislead

Local Forecast’s **Wind now** multiplies the current crosswind by the sinusoidal gust at the scene origin. Sway speed, the scene’s pi setting and clock adjustments affect the period. A 9 s dial with default 0.76× sway and usual pi takes about 11.84 s per cycle. At gust strength above one, the displayed wind can reverse while a waterfall plume keeps drifting in the original direction (ui/forecast-screen.ts:101–111, sim/weather-input.ts:81–85, sim/pace-clocks.ts:32–37).

| Effect | Actual motion and coupling |
|---|---|
| Rain and snow | Base X drift includes `slant`, another 6 m/s in Sideways rain or Blizzard, and 28% of wind for rain or 70% for snow. The display’s Drift shows only the first two terms. The renderer adds spatial gusts and the fan. Vegetation shares the gust front (ui/forecast-screen.ts:168–173, gpu/elements.wgsl:489–497,526–537, gpu/scene.wgsl:390–401). |
| Sheet and spray | Free sheet wind scales with air pressure and vanishes on a rock slide. Detached bead code uses signed wind, a random family disturbance called gust, and the local fan. That disturbance is independent of the Forecast gust. Mist drift scales flat bank spread and oscillation (sim/decompression.ts:54–65, gpu/falls.wgsl:2653–2659,2714–2721,2968–2977). |
| Real falls | The volume uses signed X wind scaled from 80% to 42% as suggested height grows. The lower veil offsets by 0.22 times wind times squared fractional drop. Neither directly samples bearing, gusts, Mist drift, Particle wind or the fan. DRYFT’s `mistRise` does affect column height (gpu/mist.wgsl:133–149,189–202,413,488). |
| DRYFT and machine fog | Both use wind times `moteWind` (default 1, 0–3×). Ground fog stays local with bounded drift. Impact billows drift farther with age. The fan offsets both populations. Machine fog samples the cone midway along its jet and adds its own rise, pulses and spread (sim/motes.ts:294–303,531–543, gpu/motes.wgsl:78–104,129–151,236–266,307–309, sim/airjet.ts:203–255). |
| Rainbow mist | Its optical volume combines X wind with bearing-directed travel and a reduced gust. This is another independent response (gpu/rainbow.wgsl:8–22, sim/water-light.ts:470–479). |

**Two traps matter for diagnosis.** First, Mist density also raises distance scattering alongside precipitation, with Atmosphere scaling the ordinary distance term beyond 7 scene metres. A regional weather preset can change the Fantasy look’s separate Ground haze `veil` too (gpu/common.wgsl:1539–1543,1576–1591, gpu/renderer.ts:2405–2408,2508,2564,2596, sim/regional-weather.ts:15–22,39–50).

Second, an active photographic Rising plume fades the ordinary impact billboards to zero by `realPlume=0.3`. With Mist density zero the volume switches off and the old bank factor returns to one. DRYFT’s own impact billows can therefore reappear if their count, opacity and source are active. City outfalls have separate opacity rules. DRYFT estimates counts without this replacement factor or the fan offset. Label the readout as an estimate and explain suppression before adding a new inspector (gpu/mist.ts:118–120, gpu/renderer.ts:2150–2157,2885–2891, gpu/falls.wgsl:2510–2513, gpu/motes.wgsl:144–171, sim/mote-air.ts:191–228, sim/mote-layers.ts:63–96).

## Safe extension and verification

Read the modulated weather frame. Keep peak values, presets, automatic timing and undo in Local Forecast. The seasonal model can also change live temperature, flow and freezing (sim/modulation.ts:456–474, sim/environment.ts:89–111, sim/forecast-cycle.ts:85–145, gpu/renderer.ts:1863). A cloud inspector should distinguish air at the origin from the wind a particular layer actually consumes.

The code has surface moisture, snow, decompression evaporation and local lift. I found no ambient relative humidity, dew point, or shared vertical wind field. Surface moisture is a film on terrain. The existing evaporation function explicitly excludes ambient humid-air evaporation (sim/air-motion.ts:69–99, sim/decompression.ts:74–84). If predictive fog is added, put one humidity input beside air temperature and derive dew point. Keep local cooling and bank placement in DRYFT. Preserve authored scenes with an opt-in coupled model.

1. **Storm break.** With repeating Rain, no seasons or modulation, peaks of wind 2, gust 1, Mist drift 1, Mist density 100 and Atmosphere 1 should yield live values 0.5, 0.18, 0.33, 35 and 0.58 during Break. Save and reload the original peaks.
2. **Wind consumers.** At fixed time, compare two bearings with nonzero gust, wind and rain. Rain displacement should change. Real falls density at fixed world points should stay unchanged. Disable other lighting and foliage interactions or sample the field directly.
3. **Replacement.** Use flowing, unfrozen photographic water, no outfalls, positive DRYFT impact count and opacity. With Mist density positive, sweep Rising plume through 0, 0.15 and 0.3 after preparation. Expect ordinary impact alpha multipliers 1, 0.5 and 0. Set Mist density to zero and expect the multiplier to return to 1. Check the inspector explains the change.
