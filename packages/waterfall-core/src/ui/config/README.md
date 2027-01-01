# Edit the Apps menu and slider panels

**The switchboard** · *The Apps menu briefly had a search party looking for its search box.*

[![The scene toolbar and tools around the sunlit pool in Hidden Sanctuary](../../../../../docs/postcards/pool.webp)](https://thewaterfall.co/#p=cwmo43)

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Full size](../../../../../docs/postcards/pool.webp)

If a tool has the right name in the wrong place, compare its entry in the app list with its position in the menu. Check the search result and the toolbar shortcut together.

[apps.json](apps.json) · [menu.json](menu.json) · [tools.json](tools.json)

## A folder and its presets

| **Apps** | **Presets** |
| --- | --- |
| [![The switchboard · Apps](../../../../../docs/reviews/app-folders/after-1440.webp)](../../../../../docs/reviews/app-folders/after-1440.webp) | [![The switchboard · Presets](../../../../../docs/reviews/app-folders/after-presets1440.webp)](../../../../../docs/reviews/app-folders/after-presets1440.webp) |

Run `npm run play` and reload after saving an edit. Run `node --test tests/core-settings.test.mjs tests/app-definitions.test.mjs tests/app-orders.test.mjs` to check it. Both editions include the JSON at build time.

## Compose a product

The [WaterfallSim product](../../../../../products/waterfallsim/product.json) supplies its launcher and starting workspace. Its four `options.menu` columns choose registered app IDs, their headings and order. [Core](../app-directory.ts) uses those columns for keyboard navigation, search and folders. Omitting an app from this menu leaves its settings, saved scenes, Explorer entries and other launch paths intact.

For a smaller product, copy these values into `options` in a copy of the manifest. Give the copy its own slug so that its toolbar and shortcut edits stay separate.

```json
{
  "menu": [
    [{ "heading": "Water", "ids": ["designer", "river"] }],
    [{ "heading": "Weather", "ids": ["forecast"] }],
    [{ "heading": "Camera", "ids": ["lens", "color"] }],
    [{ "heading": "Audio", "ids": ["mixer", "falls"] }]
  ],
  "shortcuts": ["designer", "forecast", "lens", "mixer"],
  "docked": true,
  "pins": { "scene": ["river"], "utilities": ["color"] },
  "settings": { "flow": 8.8, "spray": 55 }
}
```

A fresh visit shows four populated slots and four empty ones in the dock. The scene toolbar opens Upstream River. The utilities toolbar opens the color editor. The two numeric edits use the same [dial ranges](../../sim/config/water.json) as the scene editor. Opening a scene link or recovering a session takes precedence. Reloading after rearranging the dock keeps your changes.

## Find an app

Start with [titles.json](titles.json). Search for the displayed name to find its permanent ID. For example, the ID for Tiny Acid is `synth`. Keep IDs stable across changes. Saved favorites, shortcuts and programs can refer to them.

| File | What it controls |
| --- | --- |
| [titles.json](titles.json) | The public name in the app catalog. Check window captions, commands and prose for separate uses of the previous name. |
| [apps.json](apps.json) | Search words, the SVG path in a 24 × 24 box, three tags, a description and a line of lore. Search includes the description and skips the lore. |
| [tools.json](tools.json) | The same fields for the seven tools. The toolbar and dock share these icons. |
| [menu.json](menu.json) | The complete SDK catalog and default menu. Every ID must appear exactly once. Family membership and colors apply across products. |
| [sliders.json](sliders.json) | Ordered slider groups in Campfire, HUSH, OPIUM and PELT. |
| [Simulation settings](../../sim/config/README.md) | Slider defaults, limits, units, labels and help, plus startup values and original scenes. |

To list Tiny Acid after Steel pan, move `"synth"` just after `"steel"` in the Instruments `ids` array of the product menu. To make it searchable by a new term, append the term to `synth.words`. Moving it preserves its audio channel and editor assignments. Check the menu at phone and desktop sizes after moving items or lengthening names.

To put HUSH's watchfulness slider after movement, reverse the two IDs in `hush.watching`. Keep each movable slider exactly once within its own app. The editor still supplies its switches, pickers, custom widgets and conditions that enable a control. JSON property order has no effect on the layout. The order inside each array matters.

## Add a feature

Register a new editor and its services in TypeScript and add the same permanent ID to the title, description and SDK menu files. Include the ID in each product menu that should list it. See [adding an app](../../../../../docs/architecture/EXTENDING.md#an-app). To expose another panel, use [sliderGroups](../slider-groups.ts) with the editor's ordered keys, named sections and fixed controls. Keep the setting owner list independent of panel order. [OPIUM](../opium-settings.ts) is a small example.

---

[↑ ui](../README.md) · [Postcards](../../../../../docs/postcards/README.md) · [WaterfallSim](../../../../../README.md)
