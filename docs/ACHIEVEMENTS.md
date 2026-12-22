# Achievements

A few achievements come easily: splash, skip a stone, turn the sound on. The rest are difficult, and between them they cover the whole simulator: water, stones, light, color, sound, motion, building, directing, pictures and exploring. Each unlock shows a notice above the dock. Select the notice to read its lore.

Open **Apps → Achievements** for all of them. The arrow keys move through the list, and the page beside it shows the one you are on. Search by name, task or tag. Open a divider tab to see only that category and how far you are. Filter by tag, progress or difficulty, or sort by what is closest to done. **Filters** lists the tags. **Tags…** beside a title adds tags of your own, which go to the top of that list.

- Lore appears once an achievement is unlocked. Until then the card shows what to do and how far along you are.
- A locked secret shows only its size. Search and tags do not give it away.
- Each one is worth some litres of water: Drip 5 for a start, Stream 15, Torrent 40, Cataract 100 for mastery.
- Only what you do yourself counts. Tours, modulation and a scene that throws its own stones do not. Goals about one scene count what you add to it. What the scene came with, and any preset or recipe of more than four settings, is not yours. Neither are settings that a macro moves.
- Progress stays in this browser. It is not in scenes, links or exports. Turn notices off or start over at the bottom of the window.

## Add one

Add an entry to [the catalog](../src/achievements/catalog.ts): an id, a title, the task, its lore, category, size, tags, an app whose drawing goes on the medal, and a goal. A goal counts a deed, collects different names, or asks for a best attempt. Something to build in one scene is a craft: a function that measures the settings now and as they were given. For something new to count, add a deed and call `achievements.did(…)` where the app carries it out. Ids are saved in browsers, so never change one.

| Part | Role |
| --- | --- |
| [Progress](../src/achievements/progress.ts) | Counts, unlocks and saves. Merges with other tabs |
| [Watch](../src/achievements/watch.ts) | Turns what a person does into progress |
| [Crafts](../src/achievements/crafts.ts), [tour craft](../src/achievements/tour-craft.ts) | Measures what a person built, against the scene as it was loaded |
| [Search](../src/achievements/search.ts) | Search, filters and order |
| [Browser](../src/ui/achievements-browser.ts), [card](../src/ui/achievement-card.ts), [medal](../src/ui/achievement-medal.ts) | The window |
| [Notebook](../src/ui/divider-notebook.ts), [record list](../src/ui/record-list.ts), [filter list](../src/ui/filter-list.ts), [etched group](../src/ui/etched-group.ts), [bent title](../src/ui/warp-title.ts), [pointer light](../src/ui/pointer-light.ts), [Warp colors](../src/ui/styles/warp.css) | Its parts. None of them know about achievements |
| [Notice](../src/ui/achievement-notice.ts), [toast stack](../src/ui/toast-stack.ts) | The unlock notice |

Tests: `node --test tests/achievements.test.mjs` for the rules and `node tests/achievements-device.mjs` for the elements.
