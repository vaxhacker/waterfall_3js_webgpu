# Achievements

A few achievements come easily: splash, skip a stone, turn the sound on. The rest are difficult, and between them they cover the whole simulator: water, stones, light, color, sound, motion, building, directing, pictures and exploring. Nothing pops up when one unlocks. Look in the window to find out.

Open **Apps → ACHIEV~1.EXE** for all of them. Open a divider tab for one category, or search by name or task. Select one to read it, or move with the arrow keys. Sort by **Closest to done** to see what is nearly yours.

- The yellow note says what to do. Once an achievement is unlocked, its lore is there too.
- The beaker shows how far along you are. The foreman points at the line to reach and has something short to say about it. Click him for another line.
- A locked secret shows only its size. Search and the tabs do not give it away.
- Each one is worth some litres of water: Drip 5 for a start, Stream 15, Torrent 40, Cataract 100 for mastery.
- Only what you do yourself counts. Tours, modulation and a scene that throws its own stones do not. Goals about one scene count what you add to it. What the scene came with, and any preset or recipe of more than four settings, is not yours. Neither are settings that a macro moves.
- Progress stays in this browser. It is not in scenes, links or exports. Start over at the bottom of the window.

## Add one

Add an entry to [the catalog](../src/achievements/catalog.ts): an id, a title, the task, its lore, category, size, words to find it by, an app whose drawing goes on the icon, and a goal. A goal counts a deed, collects different names, or asks for a best attempt. Something to build in one scene is a craft: a function that measures the settings now and as they were given. For something new to count, add a deed and call `achievements.did(…)` where the app carries it out. Ids are saved in browsers, so never change one.

| Part | Role |
| --- | --- |
| [Progress](../src/achievements/progress.ts) | Counts, unlocks and saves. Merges with other tabs |
| [Watch](../src/achievements/watch.ts) | Turns what a person does into progress |
| [Crafts](../src/achievements/crafts.ts), [tour craft](../src/achievements/tour-craft.ts) | Measures what a person built, against the scene as it was loaded |
| [Search](../src/achievements/search.ts) | Search and order |
| [Foreman's lines](../src/achievements/foreman.ts) | What he says, by how far along you are |
| [Browser](../src/ui/achievements-browser.ts), [card](../src/ui/achievement-card.ts), [pixel icon](../src/ui/pixel-icon.ts) | The window |
| [Notebook](../src/ui/divider-notebook.ts), [record list](../src/ui/record-list.ts), [bent title](../src/ui/warp-title.ts), [small waterfall](../src/ui/falls-banner.ts), [beaker](../src/ui/water-beaker.ts), [foreman](../src/ui/clip-art-foreman.ts), [brush lettering](../src/ui/brush-lettering.ts), [yellow note](../src/ui/desk-note.ts), [pointer light](../src/ui/pointer-light.ts), [Warp colors](../src/ui/styles/warp.css) | Its parts. None of them know about achievements |

## The foreman

He and the beaker have one place in the window and never leave it, whatever the text. In a low or narrow window both are smaller. A pose changes only his free arm and his face. The end of his pointer is on the top line of the beaker.

What he says is picked by the achievement's place in the catalog, not at random, so a page says the same thing each time it is opened. Add a line to [the list](../src/achievements/foreman.ts) and the tests check that it can be lettered and fits. There are letters, spaces and `! ? ' - . ,` but no digits yet.

[The drawing](../src/ui/foreman-art.ts) and [the letters](../src/ui/brush-letters.ts) are lists of points, which [brush.ts](../src/ui/brush.ts) turns into outlines. `x,y` is a point of a closed shape, and `*` makes it a corner. `x,y,width` is a point of a brush stroke. Colors are flat and lie over their own ink, which sits a little lower and to the right.

Tests: `node --test tests/achievements.test.mjs` for the rules and `node tests/achievements-device.mjs` for the elements.
