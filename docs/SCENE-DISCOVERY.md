# WaterfallSim · Finding scenes

[Try the library](https://thewaterfall.co/) · [Scene index](CATALOG.md) · [Controls](GUIDE.md#finding-a-scene-by-feel)

## A path through 413 scenes

If you know a name, type it and press Enter. If you remember a look, open **Filters**, choose **Light → Fire** and **Place → Cave**. Try a different light with the same setting. A number beside a choice counts scenes that would match it under your other constraints. Clear the extra filters to leave your text search and category in place.

The six groups cover **Character**, **Material**, **Place**, **Light**, **Camera** and **Sound**. Choices within one group are alternatives. Every selected group must match. Quick Tags add exact terms to the search box, so `#night #rain` requires both. Plain text can also match the viewing note and common spellings. A title takes priority when the full title matches.

- Hover or focus a card to preview it. The star on the card saves it on this device. The star by Filters shows the saved set. Private browsing or clearing site data can remove stars.
- Choose the overlapping circles to see 24 related scenes. Each card names up to three shared traits. Try this on **Ember Grotto**, **First Draw** and **Lunar Falls**. The first neighbors emphasize different things, including the cave, the liquid and the sky.
- Use **Back** to restore the old query, filters, category, focused action and scroll position. A search made inside a related set narrows those results.
- **Load**, **Morph to** and **A/B mix** retain their usual actions. Holding **Morph to** or pressing ↓ over it opens timing and shape.

## Decisions from the instrument review

| What the player wants | Reference | WaterfallSim decision |
| --- | --- | --- |
| Find a neighbor by character | [Absynth 6](https://docs.native-instruments.com/online-guides/absynth-6-user-guide/en/browser-page) offers a map and a list | Keep visual judgment on the cards. Offer a direct comparison from any scene and an easy return. |
| Narrow many choices without knowing names | [Komplete Kontrol](https://docs.native-instruments.com/online-guides/komplete-kontrol-manual/en/browser-and-presets.html), [Kontakt](https://docs.native-instruments.com/ni-tech-manuals/kontakt-manual/en/browser-and-presets) and [Analog Lab](https://support.arturia.com/hc/en-us/articles/11077881030556-Analog-Lab-Pro-General-Questions) organize content by several attributes | Separate material, camera and sound. Keep the collection selector and ordinary search available. |
| Return to a small set | [Massive X](https://docs.native-instruments.com/online-guides/massive-x-manual/en/browser-and-presets) and [Bitwig](https://www.bitwig.com/stories/bitwig-studio-5-is-out-now-256/) expose favorite presets | One star per card. The stored title survives a change in catalog order. |
| Keep the picture visible | [Live 12](https://www.ableton.com/en/live-manual/12/working-with-the-browser/) and [Maschine](https://www.native-instruments.com/fileadmin/ni_media/downloads/manuals/maschine_276/MASCHINE_2.0_MK2_2.7.6_0518_Manual_English.pdf) can collapse their filters | Start with Filters closed. Keep selected chips visible when the panel closes. |
| Make a useful set of tags | [u-he Filterscape](https://u-he.com/downloads/manuals/plugins/filterscape/Filterscape-user-guide.pdf#page=37) documents searchable tags | Index both the author's terms and active settings, including equipment and sound. Dormant switches contribute no automatic tag. |

## Ranking and limits

[Scene search](../packages/waterfall-core/src/sim/scene-search.ts) builds a local index from each preset. [Find similar](../packages/waterfall-core/src/sim/scene-finder.ts) weights shared features by `ln((N + 1) / (frequency + 1))`. Rare traits are more helpful than ubiquitous ones. Each group contributes its highest match plus 32% of the next one. Material and character receive extra weight. Flow, gravity and the working liquid add a smaller physical comparison. Equal scores use catalog order.

The method compares scene settings and written tags. Two compositions with similar colors can rank far apart if their materials, subjects and settings differ. No pictures or audio leave the device during the search. It sees the stored preset, so an unsaved edit does not change the suggestions.

[Catalog tests](../tests/scene-search.test.mjs) check each suggestion, its reasons, ordering and filter counts. The [browser run](../tests/interface.mjs) also checks keyboard selection, an empty result, local stars, back navigation, mobile dimensions, the scrolling grid and the live preview queue.
