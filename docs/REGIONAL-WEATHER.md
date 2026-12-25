# Local Forecast

Open **Apps → Local Forecast** and choose a **Weather preset**. The change is immediate. Use the same waterfall to compare fine rain on the pool, wind pushing through leaves, low mist around stone and snow moving past the lens.

![Local Forecast with a ten-minute storm curve and the current waterfall](studio/forecast.png)

## Make a front pass through

**Passing shower** repeats every 45 seconds. **Overnight snow** stretches to two hours. Pick one of the eight **Weather cycles** or turn on **Repeat storm** for your own weather. Build, Peak, Clear and Dry interval set the lengths of each stage. Drag across the time graph to set the cycle offset. The arrow keys also adjust it. The forecast runs on simulation time.

Set cold air and **Settled snow** above zero to grow a layer over the static snow already in a scene. Warming the air leaves moisture that can outlast the flakes.

To watch it happen, set the temperature below freezing and choose **Whiteout**. Raise the temperature after the storm. Water lingers on the ground after the last flakes disappear.

| Falling snow | Settled snow | Thaw |
| --- | --- | --- |
| ![Blizzard crossing trees and pool](studio/snow-falling.png) | ![Snow on slopes and branches](studio/snow-settled.png) | ![Ground after a thaw](studio/snow-thaw.png) |

The forecast schedules the existing precipitation, visibility and wind. Each 120 Hz step reads the current phase. Incoming weather reaches the pool, sensors, wet surfaces and plant water supply through the same simulation. Snow and meltwater use a scene-wide store. Slope, shoreline and exposure shape where they appear. The model cannot predict the drift behind a particular rock.

## Try regional conditions

- Compare **Miamist · Sea breeze** with **Miamist · Cloudburst**. Drag **Crosswind** through zero and watch the measured wind change sign. **Side drift** angles the rain independently of the plants.
- Choose **Sapporoa · Snow squall** for blowing snow. Adjust **Snow fluffiness** and **Particle size**. Change **Weather** to **Clear** to stop precipitation and keep the wind.
- The strip below the graph shows wind, gust, mist, wetness and the rate of impacts on the pool. Pausing the scene stops the clock.
- Each preset begins with lightning off. **Lightning** sets strike intensity here. **Explorer → World → Lightning** sets the pattern, timing, position and afterglow.

The same weather reaches beyond the waterfall into the foreground and out to both sides. A submerged camera sees no airborne flakes.

## The eight places

The names are fictional. Each snapshot interprets a regional pattern using the simulator’s existing controls. Values are artistic, with no live weather feeds or location requests. Saving the scene captures your changes. Switching to a different scene loads its own weather.

| Place in WaterfallSim | Conditions | Regional reference |
| --- | --- | --- |
| Portlune | Fine drizzle or clear August air | [National Weather Service, The Climate of Portland](https://www.weather.gov/media/wrh/online_publications/TMs/TM-239.pdf) |
| San Frasico | A thick marine layer or clearing fog in a stiff breeze | [National Park Service, San Francisco waterfront](https://www.nps.gov/safr/planyourvisit/weather.htm) |
| Reykjavikka | Windblown rain or a coastal fall of heavy, wet flakes | [Icelandic Meteorological Office, Icelandic climate](https://en.vedur.is/weather/climate_in_iceland) |
| Sapporoa | Deep, slow powder or wind-driven snow | [Japan Meteorological Agency, Hokkaido](https://ds.data.jma.go.jp/gmd/cpd/longfcst/en/tourist/file/Hokkaido.html) |
| Miamist | A sea breeze shower or sudden cloudburst | [National Weather Service, Florida rainy season](https://www.weather.gov/tbw/RainySeason) |
| Singapourra | Dense tropical rain falling nearly vertically | [Meteorological Service Singapore, Climate of Singapore](https://www.weather.gov.sg/climate-climate-of-singapore) |
| Mumbayou | Slanting monsoon rain, spray and saturated stone | [Municipal Corporation of Greater Mumbai, City Profile](https://dm.mcgm.gov.in/assets/pdf/city_profile.pdf#page=5) |
| Yellowknell | Clear cold air or sparse windblown grains | [Northwest Territories, Yellowknife winter conditions](https://www.gov.nt.ca/en/newsroom/wally-schumann-cold-weather-testing-yellowknife-airport) |

Every preset sets precipitation type, intensity, slant, fall speed, particle size, fluffiness, wind, gust strength and period, sway speed, mist drift, mist, ground haze, atmosphere and wetness. The weather leaves the camera, liquid, temperature, ice accumulation, terrain, palette, audio controls and sky imagery as authored. Wind and raindrops can still drive sound through scene signals.

Weather fronts that build up and move on by themselves are [planned](release/STUDIO-CHECKLIST.md).
