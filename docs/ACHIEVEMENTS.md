# Achievements

A few achievements come easily: splash, skip a stone, turn the sound on. The rest are difficult, and between them they cover the whole simulator: water, stones, light, color, sound, motion, building, directing, pictures and exploring. The Apps icon pulses when you unlock one, unless you prefer reduced motion.

Open **Apps → ACHIEV~1.EXE** for all of them. Open a divider tab for one category, or search by name or task. Select one to read it, or move with the arrow keys. Sort by **Closest to done** to see what is nearly yours.

- Check **Show toasts** at the bottom of the window to see each new unlock in this tab. Click a toast to open its page, or dismiss it with **×**. Hover or focus to give yourself more time. Toasts start off. **Start over** keeps your choice.
- The yellow note says what to do. Once an achievement is unlocked, its lore is there too.
- When there is something to count, a beaker fills up and the foreman points at the water. Otherwise he stands beside a check box, which gets its green mark when you are done. He has something short to say about it. Click him for another line: he says it, looks at what he means and taps it.
- A locked secret shows only how hard it is and an empty box. Search and the tabs do not give it away.
- Each one is Easy, Medium, Hard or Expert.
- For manual goals, only what you do yourself counts. Automatic scene movement cannot stand in for flying or recording. A challenge that asks for a tour transition counts that transition. Goals about one scene count what you add to it. What the scene came with, and any preset or recipe of more than four settings, is not yours. Neither are settings that a macro moves.
- Progress stays in this browser. It is not in scenes, links or exports. Start over at the bottom of the window.

The **Playtesting** category includes controller, camera, sound and scene challenges. Select it and search for a task or an app, such as **PATHFINDER**.

## Six challenges to try

These six reward precision. Search for their titles in **Apps → ACHIEV~1.EXE**.

| Achievement | What to watch |
| --- | --- |
| Six Ways Across · Expert | Get 14 skips or more with each of the six stone shapes. Throw by hand and let the stone finish before throwing another. Try changing the release height as you switch shapes. |
| Ten Parts · Hard | Use four different liquids. Match the final percentages in Liquid Love to 10.0, 20.0, 30.0 and 40.0 in order. The last two doses bring the total above 100 mL. |
| Split Decision · Expert | In HEADWORKS, set Supply to at least 18 m³/s. Use the flow divider to keep Release and Bypass each within 1% of half the supply and Pool rise between 0.48 and 0.52 m for 20 seconds. |
| A Ring of Daylight · Expert | In Orrery, aim for 90–95% solar eclipse with the Moon entirely inside the Sun. Keep the planet clear and the whole Sun above the horizon. Stop the clock to fine-tune the alignment. |
| Opposite Banks · Hard | Turn on sound. Pan six active channels into pairs at −25% and +25%, −50% and +50%, −75% and +75%. Each pair needs matching Dry gain. Muted and silent channels do not count. |
| On the Minute · Expert | Save a loop with at least eight distinct scenes and four transition types, using only your own stops. Fit the whole trip, including the last transition, into exactly 60.00 seconds. Turn off **Wait for presenter** and **Hold the drop**. |

## Add one

Add an entry to [the catalog](../src/achievements/catalog.ts): an id, a title, the task, its lore, category, level, words to find it by, an app whose drawing goes on the icon, and a goal. A goal counts a deed, collects different names, or asks for a best attempt. Something to build in one scene is a craft: a function that measures the settings now and as they were given. For something new to count, add a deed and call `achievements.did(…)` where the app carries it out. Ids are saved in browsers, so never change one.

| Part | Role |
| --- | --- |
| [Progress](../src/achievements/progress.ts) | Counts, unlocks and saves. Merges with other tabs |
| [Watch](../src/achievements/watch.ts) | Turns what a person does into progress |
| [Crafts](../src/achievements/crafts.ts), [tour craft](../src/achievements/tour-craft.ts) | Measures what a person built, against the scene as it was loaded |
| [Search](../src/achievements/search.ts) | Search and order |
| [Foreman's lines](../src/achievements/foreman.ts) | What he says, by how far along you are |
| [Browser](../src/ui/achievements-browser.ts), [card](../src/ui/achievement-card.ts), [pixel icon](../src/ui/pixel-icon.ts) | The window |
| [Unlock toasts](../src/ui/achievement-toasts.ts), [toast stack](../src/ui/toast-stack.ts) | Turn local unlocks into optional notices |
| [Notebook](../src/ui/divider-notebook.ts), [record list](../src/ui/record-list.ts), [bent title](../src/ui/warp-title.ts), [small waterfall](../src/ui/falls-banner.ts), [beaker](../src/ui/water-beaker.ts), [check box](../src/ui/clip-art-checkbox.ts), [foreman](../src/ui/clip-art-foreman.ts), [brush lettering](../src/ui/brush-lettering.ts), [yellow note](../src/ui/desk-note.ts), [pointer light](../src/ui/pointer-light.ts), [Warp colors](../src/ui/styles/warp.css) | Its parts. None of them know about achievements |

## The foreman

He, the beaker and the check box each have one place in the window and never leave it, whatever the text. In a low or narrow window they are smaller. A pose changes only his free arm and his face, and what he points at only the other arm. His feet and his coat never move.

He is told how high to point, in pixels above the floor, and [that arm](../src/ui/foreman-arm.ts) works out the rest. The beaker says where it has painted the water each time that changes, and he points there. So the pointer rises and falls with the water, and the two cannot disagree. The check box has one height, the end of its mark. With nothing to point at he lowers the pointer. He follows one thing exactly, and swings his arm over to another.

[How he acts](../src/ui/foreman-acting.ts) is a few plain functions of time. He says a line with his mouth open once for each syllable, looks at what he means and taps it twice at the same height, and then rests. Every few seconds he does something small that suits his pose. In between he is not drawn at all, and only the smoke moves, with nothing for the page to lay out. [What runs him](../src/ui/short-moves.ts) works for any element that moves now and then. With less motion he keeps his pose.

What he says is picked by the achievement's place in the catalog, not at random, so a page says the same thing each time it is opened. He only talks about the beaker or the box when it is there. Add a line to [the list](../src/achievements/foreman.ts) and the tests check that it can be lettered and fits. There are letters, spaces and `! ? ' - . ,` but no digits yet.

[The drawing](../src/ui/foreman-art.ts), [his hands](../src/ui/foreman-hands.ts) and [the letters](../src/ui/brush-letters.ts) are lists of points, which [brush.ts](../src/ui/brush.ts) turns into outlines and [a pen](../src/ui/ink.ts) puts in place. `x,y` is a point of a closed shape, and `*` makes it a corner. `x,y,width` is a point of a brush stroke. Colors are flat and lie over their own ink, which sits a little lower and to the right.

Tests: `node --test tests/achievements.test.mjs` for the rules and `node tests/achievements-device.mjs` for the elements.
