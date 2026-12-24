# LEGEND

**Apps → LEGEND** shows the names of scenes and tours over the picture, on your screen and in your stream. A tour shows its own name when it starts, and its later stops show none. A scene that you open by itself shows its name. LEGEND is off until you turn it on.

| To | Do this |
| --- | --- |
| Turn names on or off | The switch at the top |
| See the name again | **Show now**. It works while names are off, too |
| Name every stop of a tour | **During a tour → Every scene**. The name of the tour stands below |
| Leave one scene without a name | Go to it and set **This scene** to **No name** |
| Change the look | Click a style. Point at one to see it arrive |
| Move it | **Position**. Every style has a place it was designed for |
| Make it smaller or larger | **Size** |
| Keep it up | **Time**. **Stays on** is for viewers who join in the middle |

A name comes when the new scene has arrived, not when the transition starts. The name of a scene leaves early if the next transition begins. The name of a tour stays for its time, whatever stop is on. With **Stays on** it stays until the tour ends, and then the scene on screen shows its name.

## The styles

| Name | Looks like |
| --- | --- |
| Lost Kingdom | Gold capitals between two fine rules, for a land just found |
| Wide Release | Thin white capitals far apart, between the black bars of a wide screen |
| Heavy Rotation | Fat black letters on yellow slabs, slapped on at an angle |
| Evening Bulletin | The white bar and red tab of the evening news |
| Midnight Motel | Pink neon handwriting over a blue line. It writes itself and flickers |
| Holiday Tape | White pixel letters, as a camcorder writes them |
| Bonus Stage | Fat pixel letters over a blue ribbon, as before a level |
| Trailhead | A wooden sign with the name cut into it. At the top it hangs on chains |

## Good to know

- A tour that never stops long enough to read a name, such as Fractal Fever, shows only its own name, also with **Every scene**.
- A scene set to **No name** can still show the name of its tour. **Show now** works there too.
- Your choices stay on this device. They are no part of a scene, a link, a tour or the history.
- In [ON AIR](TWITCH.md), **Scene only** and **With the UI** both show the names. The small picture in ON AIR shows them, too.
- Photos, videos and replays stay without names.
- With the toolbars visible, names keep clear of them. The stream has no toolbars, so a name can stand a little higher or lower there.
- If your system asks for less motion, names only fade.

## In the code

One painter draws the names for the page, the stream and the samples in the window. It is a function of the words, the choices, the size of the picture and the time since the name began, so all of them show the same.

| File | Purpose |
| --- | --- |
| [scene-titles.ts](../src/ui/titles/scene-titles.ts) | Compares the app after each update and decides which name comes, and when |
| [timeline.ts](../src/ui/titles/timeline.ts) | Arrival, rest and leaving, on a clock that a hidden page keeps too |
| [layout.ts](../src/ui/titles/layout.ts) | Safe edges, places, and names broken and shrunk until they fit |
| [styles.ts](../src/ui/titles/styles.ts) | The styles, one file for each |
| [press.ts](../src/ui/titles/press.ts) | Sets a title once, keeps its finished picture, and fades it |
| [stream-titles.ts](../src/ui/titles/stream-titles.ts) | Lays the names over the outgoing picture. A shared tab has them already |
| [title-overlay.ts](../src/ui/title-overlay.ts) | The canvas over the scene. Without a name it has no pixels and runs nothing |
| [legend-studio.ts](../src/ui/legend-studio.ts) and [title-sample.ts](../src/ui/title-sample.ts) | The window and its samples |

**A new style** is one more [TitleStyle](../src/ui/titles/style.ts), with an id in [style-list.ts](../src/ui/titles/style-list.ts). `compose` sets the words and says which box they take. `paint` draws them some seconds into the entrance, and must stand still from `enter` on. The app has no font files, so use system fonts with something for every system, or the [drawn capitals](../src/ui/lettering/letters.ts) and [handwriting](../src/ui/lettering/script.ts).

## Test

`node --test tests/legend.test.mjs` checks when a name comes and goes, and that every name fits in every style. The window and the canvas are part of the interface checks. `npm run play -- --test --on-air` checks the names in a stream.
