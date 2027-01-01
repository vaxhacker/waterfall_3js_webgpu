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

## Audio Engineer

Open **Apps → ACHIEV~1.EXE → Audio Engineer** for 32 studio challenges. Finish the first 31 to earn **Chief Engineer**. Search for a device name within the tab or star a challenge to keep its instructions on screen while you mix.

Turn on sound at a comfortable level. Start with a playing source and leave Master above zero. Adjust the named controls by hand, then give the mix a second to register. If a setting already matches the target when the scene loads, try a different starting sound. Each device challenge uses one copy of the effect. Check power, Mix, mute, solo, sends and return levels if progress stops.

| Try | A setup that works |
| --- | --- |
| Three Faders | In Falls move Low roar, Fine spray and Bubble density. Leave all three up. |
| Hold That Reading | In SPECTRASCOPE set Source to Master and View to Loudness. Play sound for six seconds until Average has a reading, then press Hold. |
| The Outdoor Console | Send Crest, Impact and Rain levels to separate sound controls. Or mix all three in the Octopus with an arm on a sound control. A sensor that drives several controls counts once. |
| Two Hands on the Clock | Turn up two synced LFOs. Map one to BAD MATH’s Fill density and one to Reverb width. With Evolving IR on, try a Brownian LFO on IR morph. |
| Six to the Beat | In Mixer raise a channel’s A send. On Return A set Echo mode to Multitap and open Edit taps. With a tap playing, set Grid to 6 per beat and Swing to 25%. |
| Three Heads Are Better | Insert SPACEDUB, choose ME-201 and heads 11. Set Head spacing to Milliseconds. Set Free time to 125, Time 2 to 250 and Time 3 to 375 ms. |
| Three Turns to Two | Put ROT0R on Falls, set Motor to Fast and turn Bass hold off. Try 450 rpm for Horn fast and 300 rpm for Drum fast. |
| Print the Take | Arrange Gate, Glue and Tape in that order on one source or Master. Enable them, raise Glue and Tape Mix, then change Threshold on Gate, Attack on Glue and Speed on Tape. |

**Keys to Four Rooms**, **Six Ways to Squeeze** and **Keep the Needle Still** remember distinct tanks, compressor circuits and EX boards across scenes. Repeating a model counts once. For a tank or Glue circuit that was already selected, change Tank decay or Color. A Hardware choice in Glue replaces the circuit, so turn Hardware off. Add EQ+ to a rack for the EX boards. Turn on its power, raise Drive above 0 dB and lower Output below 0 dB. If you use **Try sound**, adjust both knobs yourself afterward.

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

Add an entry to [the catalog](../packages/waterfall-core/src/achievements/catalog.ts): an id, a title, the task, its lore, category, level, words to find it by, an app whose drawing goes on the icon, and a goal. A goal counts a deed, collects different names, or asks for a best attempt. Something to build in one scene is a craft: a function that measures the settings now and as they were given. For something new to count, add a deed and call `achievements.did(…)` where the app carries it out. Ids are saved in browsers, so never change one.

| Part | Role |
| --- | --- |
| [Progress](../packages/waterfall-core/src/achievements/progress.ts) | Counts, unlocks and saves. Merges with other tabs |
| [Watch](../packages/waterfall-core/src/achievements/watch.ts) | Turns what a person does into progress |
| [Crafts](../packages/waterfall-core/src/achievements/crafts.ts), [tour craft](../packages/waterfall-core/src/achievements/tour-craft.ts) | Measures what a person built, against the scene as it was loaded |
| [Audio Engineer](../packages/waterfall-core/src/achievements/engineer-track.ts) and [studio checks](../packages/waterfall-core/src/achievements/audio-engineer.ts) | The 32 studio challenges, their device settings and collections |
| [Search](../packages/waterfall-core/src/achievements/search.ts) | Search and order |
| [Foreman's lines](../packages/waterfall-core/src/achievements/foreman.ts) | What he says, by how far along you are |
| [Browser](../packages/waterfall-core/src/ui/achievements-browser.ts), [card](../packages/waterfall-core/src/ui/achievement-card.ts), [pixel icon](../packages/waterfall-core/src/ui/pixel-icon.ts) | The window |
| [Unlock toasts](../packages/waterfall-core/src/ui/achievement-toasts.ts), [toast stack](../packages/waterfall-core/src/ui/toast-stack.ts) | Turn local unlocks into optional notices |
| [Notebook](../packages/waterfall-core/src/ui/divider-notebook.ts), [record list](../packages/waterfall-core/src/ui/record-list.ts), [bent title](../packages/waterfall-core/src/ui/warp-title.ts), [small waterfall](../packages/waterfall-core/src/ui/falls-banner.ts), [beaker](../packages/waterfall-core/src/ui/water-beaker.ts), [check box](../packages/waterfall-core/src/ui/clip-art-checkbox.ts), [foreman](../packages/waterfall-core/src/ui/clip-art-foreman.ts), [brush lettering](../packages/waterfall-core/src/ui/brush-lettering.ts), [yellow note](../packages/waterfall-core/src/ui/desk-note.ts), [pointer light](../packages/waterfall-core/src/ui/pointer-light.ts), [Warp colors](../packages/waterfall-core/src/ui/styles/warp.css) | Its parts. None of them know about achievements |

## The foreman

He, the beaker and the check box each have one place in the window and never leave it, whatever the text. In a low or narrow window they are smaller. A pose changes only his free arm and his face, and what he points at only the other arm. His feet and his coat never move.

He is told how high to point, in pixels above the floor, and [that arm](../packages/waterfall-core/src/ui/foreman-arm.ts) works out the rest. The beaker says where it has painted the water each time that changes, and he points there. So the pointer rises and falls with the water, and the two cannot disagree. The check box has one height, the end of its mark. With nothing to point at he lowers the pointer. He follows one thing exactly, and swings his arm over to another.

[How he acts](../packages/waterfall-core/src/ui/foreman-acting.ts) is a few plain functions of time. He says a line with his mouth open once for each syllable, looks at what he means and taps it twice at the same height, and then rests. Every few seconds he does something small that suits his pose. In between he is not drawn at all, and only the smoke moves, with nothing for the page to lay out. [What runs him](../packages/waterfall-core/src/ui/short-moves.ts) works for any element that moves now and then. With less motion he keeps his pose.

What he says is picked by the achievement's place in the catalog, not at random, so a page says the same thing each time it is opened. He only talks about the beaker or the box when it is there. Add a line to [the list](../packages/waterfall-core/src/achievements/foreman.ts) and the tests check that it can be lettered and fits. There are letters, spaces and `! ? ' - . ,` but no digits yet.

[The drawing](../packages/waterfall-core/src/ui/foreman-art.ts), [his hands](../packages/waterfall-core/src/ui/foreman-hands.ts) and [the letters](../packages/waterfall-core/src/ui/brush-letters.ts) are lists of points, which [brush.ts](../packages/waterfall-core/src/ui/brush.ts) turns into outlines and [a pen](../packages/waterfall-core/src/ui/ink.ts) puts in place. `x,y` is a point of a closed shape, and `*` makes it a corner. `x,y,width` is a point of a brush stroke. Colors are flat and lie over their own ink, which sits a little lower and to the right.

Tests: `node --test tests/achievements.test.mjs` for the rules and `node tests/achievements-device.mjs` for the elements.
