# Tune WaterfallSim in JSON

**Opening the sluice** · *The plumber asked how wide the pipe was. We handed over a JSON file.*

[![Ferns and moss frame a sunny pool below the falls](../../../../../docs/postcards/fernwater-falls.webp)](https://thewaterfall.co/#p=1fs7da5)

[Open Fernwater Falls](https://thewaterfall.co/#p=1fs7da5) · [Full size](../../../../../docs/postcards/fernwater-falls.webp)

Try a single scene override before changing the default for the entire valley. Compare a fresh scene and an old edited link.

[scenes.json](scenes.json) · [water.json](water.json)

## One valley, two sets of settings

| **Clear valley** | **First flakes** |
| --- | --- |
| [![A river winds through a sunlit valley](../../../../../docs/studio/valley-clear.webp)](../../../../../docs/studio/valley-clear.webp) | [![Snow falls over the same green valley](../../../../../docs/studio/valley-snow.webp)](../../../../../docs/studio/valley-snow.webp) |

**Explore** &nbsp; [inserts](inserts/README.md)

To change the opening fall, edit `Hidden Sanctuary` in [scenes.json](scenes.json). For example, change `"spray": 75` to `"spray": 55` in its `options`. To change the starting flow for **only** this scene, add `"flow": 8.8` to the same object. To change the flow inherited by scenes that leave it unset, edit `flow.default` in [water.json](water.json).

Run `npm run play` and reload after edits. Open the factory scene from the gallery to see its new settings. A restored session or shared link can carry its own values. Run `npm run build` for the hosted and standalone editions. Both include the configuration in the bundle, so the standalone page works without fetching JSON.

For app titles, search terms, icons, menu order and slider panels, see [Apps configuration](../../ui/config/README.md).

## Find a setting

| File | What to edit |
| --- | --- |
| [water.json](water.json) | Flow, spray, river, pool, waves, liquid controls and thrown objects |
| [weather.json](weather.json) | Rain, wind gusts, lightning and ice |
| [lighting.json](lighting.json) | Sun, moon, sky, fire, reflection and mist |
| [landscape.json](landscape.json) | Rock, plants, birds, monuments and textures |
| [camera.json](camera.json) | Lens, motion, framing and film |
| [effects.json](effects.json) | Display effects, distortion, time scale and tempo |
| [interface.json](interface.json) | Tooltips, window colors and glass |
| [startup.json](startup.json) | Initial choices, switches and oscillator values |
| [scenes.json](scenes.json) | Descriptions and overrides for the 25 original scenes |

A slider has a numeric `default`, a `label`, inclusive `min` and `max`, a positive `step`, a `unit` (use an empty string for none) and `help`. Five liquid properties inherit their values from the selected liquid. Six video effects inherit their values from the video rack. These entries omit `default`.

Each scene starts from the defaults and its shared layers. Its JSON options override those values. A named liquid supplies its physical properties, and explicit values like `density` take precedence. The app still applies performance settings and keeps the viewer’s size, quality and HDR preferences. Other scene collections and computed layers live in TypeScript.

## Mixer inserts

The files in [inserts](inserts/) describe the shared controls for Gate, AUDIOWARMER, BLKH0LE, FUMAR0LE, the color effects, comb, dub, echo and reverb blend. For example, change `audioGateAttack.default` in [gate.json](inserts/gate.json) from 1 to 2 to start every track’s Gate at 2 ms. For just one strip, edit that strip in Mixer.

The mixer generates each track’s key, label prefix and help prefix. Selectors tied to model or waveform lists omit `max` and take it from the list. Preserve the order of keys in the TypeScript registration when extending an effect. Existing saves, automation and links use those positions.

## Check an edit

Run `node --test tests/core-settings.test.mjs` for a focused check. The build also checks the configuration before packaging. Use existing keys and choice names. Reordering JSON keys leaves saved positions intact. To add a new setting, follow [A setting](../../../../../docs/architecture/EXTENDING.md#a-setting).

Before shipping a change, check old saves and edited links. Narrower ranges can reject old values, and a link inherits anything it omits from its factory scene. For changed scenes follow the [catalog and picture checks](../../../../../docs/GUIDE.md#verification).

---

[↑ sim](../README.md) · [Postcards](../../../../../docs/postcards/README.md) · [WaterfallSim](../../../../../README.md)
