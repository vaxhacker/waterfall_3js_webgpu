# Riveria and Liminal Spaces

Open **Apps → Riveria**. Select **Palm Springs ’86** to build a pool under the current waterfall. The view stays on the same camera. Adjust **Swim width** to move the pool walls. Change **Floor rise** to see how much depth remains at the near end. Use **Pool** to switch the pool on and off. Switching off remembers the design.

[![Riveria, with a depth profile and pool controls beside the monitor](../studio/riveria-900.webp)](../studio/riveria-390.webp)

## What changes

By default the pool replaces the landscape. Its terrace and feed wall take the place of the gorge, including the rocks, plants and upstream river. Set **Pool shell → Replace landscape** to **0** to fit the pool into the existing banks instead.

With both devices on, the gallery sets the surroundings. The pool fits between its columns and stops at the last bay. Use **Liminal Spaces → Gallery landscape** to choose how much of the original scene to keep.

| Setting | Result |
| --- | --- |
| 2 · Replace | Build the room in place of the landscape. |
| 1 · Fit to banks | Clear the footprint of the room and keep the surrounding land and river. |
| 0 · Share banks | Keep the cliffs inside the room too. A swimming pool still clears its own deck. |

Switch off the gallery to return to the pool's own landscape setting. Switch both off to bring back the original terrain and planting.

![Hidden Sanctuary from the same camera. Top row shows the original gorge and the pool. Bottom row shows the gallery alone and the gallery with the pool.](../studio/scene-foundations.jpg)

**Pool shell**, **Deck & entry**, finishes and underwater lighting belong to this design. The last water controls act on the scene’s water even with the pool off. Loading a pool program leaves those values and the sound, camera and gallery alone.

For an industrial basin try **Iron sluice** or **Cold filtration**. For a room around the pool open **Apps → Liminal Spaces**. This adds walls, piers, ceiling and lights around the view. The two devices have independent power. Switch the pool off first to see which water and walls came from the room.

## Earlier comparisons with fitted banks

| Scene | Earlier build | Revised |
| --- | --- | --- |
| Hidden Sanctuary with Thermal spring. The footprint follows the deck and keeps the surrounding banks. | ![A cutout the size of a wide lake](../studio/riveria-000-thermal-before.webp) | ![The same pool nestled in the ravine](../studio/riveria-000-thermal-latest.webp) |
| Executive Aquarium with a pool. Rock closes the gap at the edge of the tiled deck. | ![Open water around the deck](../studio/riveria-244-r-before.webp) | ![The deck between banks of blue rock](../studio/riveria-244-r-latest.webp) |
| Orchid Gate with both devices. A pier had blocked the original camera. | ![A tile pier obscuring the falls](../studio/riveria-278-both-before.webp) | ![A clear sightline to the waterfall through the gallery](../studio/riveria-278-both-latest.webp) |
| Flood Control Room with both devices. The service tunnel opens onto the fall. | ![Earlier tunnel clearance](../studio/riveria-371-both-before.webp) | ![The revised tunnel and basin](../studio/riveria-371-both-latest.webp) |

These are 704 × 396 High opening frames rendered with software Dawn. Gallery settings can change the safe camera height. The bank guard lifted the view by 19 cm in Hidden Sanctuary with Pool rooms and restored it exactly after switching off.

## Earlier checks on fitted banks

Across 192 combinations on 16 host scenes, 1,294,972 sampled floor heights agreed with their targets within 4 mm. No sampled bank or plant root broke through the interior. Seven off → on → off comparisons returned identical frames. The [pool tests](../../tests/resort.test.mjs) and [browser layout checks](../../tests/resort-device.mjs) cover contact, fit and the controls.

Terrain preparation depends on how much surrounding geometry survives. With both devices in Hidden Sanctuary median CPU preparation went from 53 to 23 ms. In Palm Springs the pool alone went from 58 to 77 ms. These measurements describe a rebuild when the landscape changes. They cannot predict sustained frame rate.

[Open the simulator](https://thewaterfall.co/) · [Liminal Spaces](../VIDEO.md#liminal-spaces) · [Studio map](../STUDIO-MAP.md)
