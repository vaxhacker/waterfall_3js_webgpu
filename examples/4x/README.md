# 4XSimulator

Explore a medieval galaxy from a moving star chart. Set up empires, change the worlds they live on and watch them negotiate, grow and fight. The observer can intervene in any empire, even after its last colony is gone. There is no score target or defeat screen.

## First Decade, 1600–1610

Choose **Play First Decade** above the clock or open **First Decade** from Apps. Press **Begin First Decade** to take the throne. This creates a new entry in History. You can undo the accession and continue your previous galaxy.

You owe 600 mana, your adopted heir has enemies and a foreign duke controls the gold route. Each January, hear a petition and pick one of three rulings. Use **Advance to next petition** to skip to January. The clock pauses for every petition, even at high speed. You can leave court between hearings to adjust taxes, meet rivals or protect the trade route. The live assessment tracks debt, the heir’s support, lost deliveries and the supply of alloys for your analytical engine.

In January 1610 the court judges your reign. Keep the treasury solvent, pay off all six bonds and win the court for the heir. Search the chronicle to trace a ruling, rewind in **History** to try another choice or keep playing beyond the verdict. Offline scripts and forecasts can still simulate past a petition. Any unanswered petitions remain in order.

## Your first orders

1. Choose **Perspective** at the top. **God view** shows every empire. Pick a living empire to take command, pause the clock and center its largest colony. Its AI stops issuing orders while you direct it. Returning to God view restores the previous automation settings.
2. Choose **Planets** on the left. On a narrow screen, tap **Planets & fleets**. Pick a colony to find it on the map. The quick bar shows population beside each colony and military strength beside each fleet. Longer lists have a search field.
3. Click a star to inspect it on the right, or in the lower panel on a phone. Pick a numbered planet to see its owner, people and monthly forecast. Use **System board** for the full tactical app. Click empty space or press Escape on the map to clear the selection.
4. Pick **Fleets**, select a formation and press **Choose destination on map**. Click the destination star. You can also right-click a star with a fleet selected or use **Send fleet to**. **Hold position** cancels a route.
5. Press play beside the date, or press Space with the map focused. Advance until the fleet arrives. In an empire’s view, bright stars show surveyed systems, colonies and fleet contacts. Dim stars still show their lanes. Their planets become visible once you explore them.

Perspective changes the map and who gives orders. The desktop remains a simulation workspace. The full editing apps still let you inspect and change the wider galaxy. Switching empires or giving orders creates undo history. Browsing the map leaves history alone.

## Pivot the galaxy

Press **Pivot** on the top bar to hide the windows. Drag horizontally to orbit and vertically to tilt through a full circle. Press it again for pan. **Desktop** restores the windows. Middle-drag, right-drag and Shift-drag orbit immediately. Shift-click a star and press **F** to pivot about that star. WASD pans, Q/E turns, R/V tilts, the wheel zooms and Home resets the view. In Camera → Flight, drag to look, W/S fly forward and back, A/D strafe and Q/E descend and rise.

## Start

On the hosted site, open `/examples/4xsimulator/`. Add `#decade` to start with First Decade.

Open `4XSimulator.html` directly in a browser if you have the standalone copy. The file works offline. For the source checkout, use Node.js 20 or later and run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run test:sdk:studio -- --keep --check
```

Open `.cache/sdk/4x.html`. The SDK consumer also includes 4XSimulator in the Apps menu of its WaterfallSim desktop. Use the standalone page for a full-size desktop. Save with **Galaxy Files → Save simulation** before closing the page or its host window.

For a direct start, add `#decade`, `#planet`, `#genealogy`, `#designer`, `#time`, `#tournaments`, `#feudal` or `#wars` to the standalone address. Find the twelve saved experiments in [Scenarios](../../packages/waterfall-core/extensions/4x/Scenarios/) and three editable command batches in [Designs](../../packages/waterfall-core/extensions/4x/Designs/). Open `06 - The champion of First Harbour.json` in **Galaxy Files**, then open **History**. Compare the local joust, a foreign regatta and a war over a neighboring colony.

## Take a tour

1. Click the ringed planet at the top for **Apps**. Search by name or purpose. You can drag, stack, hide and reopen windows. The lower clock opens **Simulation**.
2. Click a star or its name on the wallpaper. In the selection panel, choose a planet and use **Realm & pops** or **Enter orbit**. You can also open **Planet Orbit** from any planet card. Drag the globe and release **Sun lock** to see the night side. Both previews have independent controls. They leave the galaxy camera and calendar alone.
3. Choose **Simulation** and run at 1, 3, 8, 24 or 120 months per second. All four starting empires can act while you watch. Time starts paused. **Event Viewer** shows the decisions and their consequences alongside desktop events and errors.
4. Open **Garrisons** and station 10,000 soldiers on the selected planet. Read the projections, apply the change and advance a month. A force this large costs 2,500 mana and 1,000 ore a month. The planet gains defence. Local demand grows until the population limit, and an oversized force puts pressure on growth. The deploying empire pays upkeep even on a foreign planet. Deficits appear in red.
5. Open **History**, rewind, deploy a smaller force and compare the outcomes. Each edit, script submission or uninterrupted period of playback is one undo step. An edit in the past keeps the other future available. Saving includes the starting galaxy, every branch, the selected step and the redo path. Loading joins the saved history to the current one. Event Viewer retains a separate audit trail during the session.

## Make an empire and watch it change

Choose **Design** on the top bar. Select any empire in the galaxy, or choose **New empire** and give it a name and an unclaimed capital. Its founding species starts adapted to that world. The realm gets a court, one fleet, twelve residents, 300 mana and 200 ore. You keep your current observer or command role. To split an occupied planet from its empire, use **Empires**.

1. In **Identity**, try a charter. Compare costs, defenses and succession before sealing it. Open **Ruling house** to install a dynasty, choose its heirs and see whether the next reign will need a regent.
2. Plan a border in **Territory**. Check climate, resources and harvests in **Habitat**, then redistribute the same settlers across the new worlds in **Population**. **Neighbors** previews trade and conflicts with other courts.
3. Set **Autonomy** to decide which orders the council can issue. The master AI setting still applies. **Decrees** schedules one-time interventions up to 1,200 months ahead. A decree targets the same realm through changes of name, capital or ruler. A dissolved empire skips its orders when they fall due.
4. Open **Time controls**. Tap the date on the galaxy to reopen them at any time. Try **Treasury below** with zero mana as the threshold and a ten-year limit. Time stops at the first monthly settlement below zero or at the deadline. You can also watch population, the start or end of a war, colony changes, discoveries, succession, tournament results and completed buildings.
5. Open **Trends** to reconcile the cash balance, then **Futures** to compare the current budget with a trial over one, three or five years. Compare any month before adopting an ending. The whole galaxy advances together. **Templates** can carry your edited empire design into a different galaxy without moving the local court, titles, balances or fleets.

With focus on the galaxy, **Space** toggles playback, **.** advances one month and **[** or **]** changes the target speed. Large galaxies may run slower. A hidden tab suspends playback. Focusing a text or number field in Empire Designer pauses playback so you can edit or copy the current values. The one-, ten- and hundred-year buttons run to a fixed date. The separate **Run until** button checks the selected condition at the end of each month, including during fast-forward. Pause cancels an active stop. Editing pauses playback and starts a separate history step.

### Govern and build

In **Empire Designer**, choose the realm once. The six tools in **Govern and build** share that choice. Opening a plan leaves the simulation untouched. Each applied plan is one History step.

| Tool          | Experiment                                                                                                                        | WaterfallScript command |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Royal council | Favor a house or a specialty. Swap nominees and compare bonuses across all four offices.                                          | `seat_council`          |
| Fiefs         | Keep the incumbents, rotate grants or name a lord. Compare taxes, levies and likely refusals after a year.                        | `distribute_fiefs`      |
| Faith         | Adopt an existing faith or found one. Convert the capital, all colonies or preserve local beliefs. Check the doctrine bonus.      | `adopt_faith`           |
| Arcana        | Pick a destination on either web. See every missing prerequisite and its cost. Study, pay the realm cost or grant the whole path. | `learn_path`            |
| Armada        | Mix combat wings, surveyors and miners. Ships are free to place. Officers and monthly upkeep still matter.                        | `launch_armada`         |
| Public works  | Choose projects in order. Compare available sites, blockers, costs, completion dates and upkeep before adding to local queues.    | `queue_works`           |

Open `08 - Three futures for First Harbour.json` in **Galaxy Files**. In **History**, compare the observatory, guild port and fortified capital after twelve months. Each design changes all six parts of the same realm. The three runs illustrate combined effects. Change one setting in a branch to isolate its impact.

| First Harbour after twelve months | Mana | Ore |
| --------------------------------- | ---: | --: |
| Observatory                       |  436 | 279 |
| Guild port                        |  618 | 292 |
| Fortified capital                 |  263 | 138 |

For the editable versions, open **JSON Configuration**, select **Command batch** and use **Open JSON** to pick a file from `Designs`. Inspect or edit the commands, then choose **Run batch**. Each file generates a fresh copy of the same galaxy before issuing orders. The new galaxy and orders form a single undoable change. A failed command discards the batch.

### Play the same year three ways

Load `07 - The three decrees of House Meridian.json` in **Galaxy Files**. The crown keeps the council from placing orders. The other empires remain autonomous. Each branch issues one decree in month six.

| Intervention at First Harbour | Mana after one year |
| ----------------------------- | ------------------: |
| Station 1,000 guards          |              −1,171 |
| Welcome 120 settlers          |                 797 |
| Grant 250 science             |                 594 |

The file opens just before the first run. Set a **Treasury below** watch at zero, then inspect **Event Viewer** when the clock stops. The guards put the treasury 51 mana into debt in month seven. Use **History** to revisit the other decrees. In any branch, change the order in **Decrees** and run a new experiment. The previous futures stay in History.

### Automate a timed intervention

In a starting galaxy, run the following in **WaterfallScript**. It allows only construction and settlement orders for the first empire, schedules arrivals and checks population after each month.

```js
set_autonomy({ faction: 0, mask: 12 });
schedule_decree({
	faction: 0,
	after: 5,
	kind: "Migration to capital",
	amount: 120,
});
advance_until({
	faction: 0,
	signal: "Population reaches",
	threshold: 100,
	steps: 12,
});
```

Use `get_experiment({faction:0})` to inspect the bit values, active permissions, pending orders and available event names. Cancel a future order with `cancel_decree({faction:0,index:0})`. The script and JSON batch limits are twelve simulated months per submission, shared by `advance` and `advance_until`. Scheduled orders can extend beyond the current submission. Full saves preserve orders and permissions. Active playback and watches are local controls.

## Apps

| Tools                                                      | What you can change                                                                                                                                  |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Galaxy, Camera, Graphics                                   | Generate star charts by seed, edit jump lanes and star positions, fly, rotate the map and adjust image quality.                                      |
| Realm & Pops                                               | Follow a planet from its population, jobs and supplies to its ruler, heirs, accounts, garrisons and event history.                                   |
| Genealogy                                                  | Trace relatives, compare two people, inspect a lifetime or simulate generations of court marriages.                                                  |
| Dynasty, Family Tree, Life & Health, Faiths                | Create noble titles, marry, adopt, choose a succession law, simulate a health crisis or elect a religious leader.                                    |
| Species Designer, Magic, Traditions, Achievements          | Design a species and climate affinity, study spells and traditions, or view milestones across a simulation branch.                                   |
| Starships, System Works, Planet Works, Planet Battle       | Place fleets, assign officers, harvest landmark deposits, build habitats and lead planetary landings.                                                |
| Subterfuge                                                 | Send courtiers to carry out schemes against rival powers.                                                                                            |
| Planet Simulator                                           | Explore a globe or atlas, sample a region and change oceans, pressure, heat and axial tilt.                                                          |
| Star System, Planet Orbit, Worlds, Biosphere               | Inspect orbits and terrain, add planets, assign ownership and alter climate, population and production.                                              |
| Feudalism, Wars                                            | Grant systems and duchies, negotiate obligations, declare a cause, read war scores and settle campaigns.                                             |
| Council, Court Travel, Space Tournaments                   | Set a capital, choose officers, visit a court, host a contest and inspect the standings.                                                             |
| Surveys & Mining                                           | Map deposits with a scientist, deploy a mining ship and sell luxury goods.                                                                           |
| JSON Configuration                                         | Edit a galaxy snapshot or execute a JSON batch through WaterfallScript.                                                                              |
| Empire Designer                                            | Found a realm, plan its population and dynasty, schedule decrees, export templates and compare futures.                                              |
| Empires, Diplomacy                                         | Found, design, dissolve or restore an empire. Set government, species, policies, automation, trade pacts and wars.                                   |
| Leaders, Academy                                           | Design and appoint governors, generals, scientists and admirals. Traits, skills, experience, age and succession affect each empire.                  |
| Tech Ages, Technology, Research                            | Assign an era or explore 30 discoveries in drives, weapons and habitats. Each six advances change the age.                                           |
| Ship Designer, Shipyard, Fleets, Garrisons                 | Build or place ships, refit designs, send expeditions and experiment with troop strength and cost.                                                   |
| Economy, Colonies                                          | Review monthly flows, edit reserves, settle planets, change production and develop infrastructure. Negative reserves hinder growth and research.     |
| Treasury, Budget, General Ledger, Census                   | Review statements and transactions, compare tax policy, issue bonds and rank economies.                                                              |
| Political Economy, Household Accounts, Title Registry      | Change ownership, compare constitutions, review class income or grant a corporate title.                                                             |
| Economic Systems, Workforce                                | Compare social systems, set rules, inspect classes and change staffing priorities.                                                                   |
| Natural Resources, Stockpiles, Commodity Exchange, Transit | Survey resources, monitor consumption, trade six goods and set fares.                                                                                |
| Experiments                                                | Forecast one, five or ten years on a copy. Compare population, colonies, military power, discoveries and reserves, then apply or discard the result. |
| Simulation, History, Event Viewer                          | Run or single-step the common clock, inspect changes, switch branches and trace events.                                                              |
| Galaxy Files, WaterfallScript                              | Save a complete simulation, exchange a star chart or run a repeatable experiment.                                                                    |

## Moving around

Drag the wallpaper to pan and right-drag to rotate and tilt. Drag vertically through the overhead view to see the reverse slope. Stars have individual elevations. Scroll or pinch to zoom, hover or hold for a quick look, and Shift-click to select without opening another window. **Camera** can center a star by name or switch to flight. With the map focused, use WASD, the arrow keys, + and −, Home to reset and Enter to inspect. Ctrl or Cmd + Z undoes an edit. Add Shift to redo. Native text fields keep their own editing shortcuts.

**Map layers** on the bottom bar controls territory borders, jump lanes, fleets and height guides. Choose **Auto** to see more names as you zoom, **Colonies** to keep settled and selected systems, or **Off** to see the chart without names. The lanes from the current star stay highlighted. Your map choices leave the simulation and its history alone.

Use the folded map beside Layers to show the **Galaxy overview**. It stays north-up while you turn the main chart. The gold outline shows the visible area when zoomed in, and the mint ring follows your selection. Click or drag to move the camera. With the overview focused, use the arrow keys to pan, Enter to center your selection or Home to reset. On wide screens, click the zoom percentage to reset the view or the crosshair beside the system name to find it again.

**Windows** on the top bar lists open tools, including folded and hidden ones. Pick a title to bring it forward or close it with the adjoining ×. **Tile** fits windows side by side or in rows when space permits. **Cascade** staggers them and **Reset** restores the default sizes and positions. Drag a title to move a window, double-click it to fold it, or drag the lower corner to resize. The eye button hides or restores the whole workspace.

**Graphics** uses Waterfall device detection and Auto fit. Profiles control the render scale, frame limit, sky resolution and planet detail. Adjust the custom settings to suit your display. Map names and quick views keep a separate text layer so they remain sharp at low render scales. The chart and orbital views use canvas and work with software rendering.

## Planet Simulator

Open **Planet Simulator** in Apps or add `#planet` to the standalone address. The offline **PlanetSimulator.html** edition opens here. Choose a star and a planet. This selection follows the other galaxy windows. The unedited starting capital is First Harbour, a Garden world with 65% water and a 15 °C mean.

1. Drag the globe to rotate it. Scroll or pinch to zoom. Choose **Map** to see both hemispheres. Select a location to read its biome, elevation or depth, temperature, rain and fertility. Return to **Globe** to center that location.
2. Select **Temperature**. Set **Heat offset** to −40 °C. The target falls to −25 °C, and the mean stays at 15 °C until the clock moves. Look at the next twelve months in the forecast.
3. Press **+1 yr** to advance the entire galaxy. Compare ice cover, fertile land and population. Undo the year, set the offset to +20 °C and try another year. **History** keeps both branches. **Run** uses the shared clock at one month per second. **+1 mo** and **+1 yr** pause it.
4. Choose **Restore natural climate** to remove the adjustment and restore equilibrium at this orbit. The population and date stay where they are. Use **Galaxy Files** to save the campaign and its alternate histories.

Expand **Terrain seed** to generate another landscape or enter a seed. Population, supplies and the climate settings stay in place. Gas giants have a **Cloud seed** for their storms. Undo restores the old surface.

On the focused canvas, Enter inspects the center. Arrow keys move the sample by one cell or ten with Shift. M switches between globe and map. Use 1–5 for layers, + and − for zoom, and Home to reset the camera. Inspecting and rotating never advance time or edit the campaign.

### Four rare worlds

Use **Visit** above the globe to jump to a rare world without editing it. Click again to cycle through others of that class. New galaxies place them outside the starting systems when space permits. Existing saves keep their original planets. To transform a planet in any campaign, use **World class**. The new class resets the climate controls and thermal history. The planet keeps its orbit, terrain seed, population, structures and any custom resource grades. **Undo** restores the prior state.

| World class  | Surface                                                 | Colony rules                                                                                                                                             |
| ------------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gaia         | Warm reefs, ancient canopies and flowering meadows      | All species can settle. Base habitability is 100% before stellar exposure. Rich soil, water and higher birth rates support organic colonies.             |
| Tomb         | Fallout craters, shattered cities and contaminated seas | A colony salvages three extra ore per month. There is no natural farmland. Non-native populations need a habitat to grow.                                |
| Machine      | Reactor cores, power lines and fabricator arrays        | Machine economies and native species can settle without a habitat. Staffed foundries double their refining capacity but still need ore and energy.       |
| Ecumenopolis | A planet-wide city of spires, arcologies and railways   | Housing doubles up to 1,000 residents. Logistics jobs increase. The city has no natural farmland, so organic residents depend on imports or stored food. |

For a quick comparison, change First Harbour to **Gaia**, advance one year and check the population. Undo both steps, try **Ecumenopolis** instead and inspect the food balance in **Realm & Pops**. The game records both futures in **History**.

### What changes each month

The globe, atlas and **Planet Orbit** share seeded relief. Water moves the shoreline immediately. Mountains cast rain shadows, rivers drain toward the sea and local cold can freeze them. The map measures fertile land as the fraction of the whole planet with fertility of at least 50%. The ice figure includes frozen land and sea. Gas giants have bands and moving storms. They show cloud temperature and have no ocean control or surface growth effect.

The model is designed for 4X play. Each climate class supplies a reference temperature and atmosphere. Doubling starlight adds 7 °C. Denser air raises the target. Heat moves toward that target each month, more slowly with more water or air. Tilt changes which hemisphere receives more sunlight. The forecast samples the next twelve galaxy months, which can cover part of an orbit or many orbits.

Unedited worlds retain the original colony rules. On an edited solid planet, a favorable climate adds two residents per month before colony limits. The adjustment falls with temperatures outside 8–28 °C, water outside 20–85%, pressure outside 60–160 kPa or tilt over 60°. The largest penalty is three. Housing, debt, habitat requirements and migration still apply. The forecast uses the current conditions for growth, then updates temperature for the following month. Local fertility is a survey reading. The growth adjustment uses the global conditions.

The edits are free scenario controls. **Worlds**, **Biosphere** and **Habitat** in Empire Designer clear local adjustments when they replace a climate class. Older campaigns load with natural conditions. Save an edited galaxy with the planet-enabled edition and reopen it there.

Try this WaterfallScript experiment on the first planet of the first system. The result includes the current and target temperatures, period in months, solar latitude, relative sunlight and monthly growth adjustment.

```js
set_surface({ system: 0, planet: 0, tilt: 45, forcing: -40 });
advance({ steps: 12 });
get_surface({ system: 0, planet: 0 });
```

Use `reset_surface({system:0,planet:0})` to restore that planet. Inputs are integers. Use `water` from 0 to 100%, `pressure` from 0 to 500 kPa, `tilt` from 0 to 90° and `forcing` from −80 to +80 °C. A gas giant accepts only zero water.

## Follow a planet

Select the capital of the Cinder March and open **Realm & Pops**. Selecting a world leaves control of the simulation alone. Each settled world has its own workforce, employment priority, local deposits, buildings, housing and budget. An empty planet shows potential capacity and resources. Use **Worlds** to assign an owner directly or **Colonies** to settle it. Climate, species, orbital distance, star type and habitats affect living conditions.

- **Realm** shows the title holder, house, next heir, health, faith, levies and recent events. Open a court app from this panel to carry the selection across. A minor, a vacant title, a sick ruler or a recent levy can prevent a muster. **Garrisons** still lets the designer place soldiers directly.
- **Pops & jobs** divides the local headcount into workers, idle residents and dependents. Adjust population or prioritize an occupation. Training, migration, taxes, hardship, local living conditions and military pressure influence subsequent months. Ordinary residents are counted in groups. Individual family and health records cover named people.
- **Economy** projects next month’s output and accounts for buildings, local troop costs, private income, payroll tax and public spending. Planets share supplies across their empire. One planet can feed another. Foundry capacity needs both ore and energy. Transit, fleets, trade, refining and interest settle at empire level. **Census** provides the same local balances side by side.

## Follow a family

Open **Apps → Genealogy** or start the standalone page with `#genealogy`. In the companion **Genealogy.html**, Tala Bellmetal already holds the crown of the Cinder March. Select Neri, Tala’s eldest child, and choose **Life & titles** to see the marriage to Lio, the expected birth and Neri’s place in the succession. Use **History** to compare the three outcomes in **07 - House Bellmetal.json**. Neri takes the crown after three years in each one. The next heir depends on whether Neri married abroad, married at home or adopted Kest. The example starts with two trading empires, automated empire decisions off and illness off.

- **Tree** centers on one person. Select a portrait to follow a parent, spouse or child. A double gold line marks a current marriage. Use **Find person** to search by name, house, realm or exact record number such as `#48`. Numbers distinguish people who share a name.
- **Generations** counts each relative once, including adopted children. A person with two routes back to the same ancestor appears at the nearest generation. The depth measures the longest chain.
- **Kinship** describes the second person’s relationship to the first. Select **Change comparison** to find someone else. Swap them to read the path in reverse. The path follows known parents or adoption first, then marriage connections. A shared house name alone proves nothing.
- **Life & titles** uses dated family and title records on the current branch. Adoption affects succession immediately, but the archive has no adoption date. Use **Family Tree** to arrange marriages, start pregnancies, adopt or legitimize a child, and **Dynasty** to change the law.

Set **Automatic courtship** and choose **Advance galaxy**. The button pauses playback and runs the entire galaxy for 1, 5, 25 or 50 years in one undo step. Try **Across realms** for 25 years, inspect Tala’s grandchildren, then undo the run and repeat with **Within realms**. Ordinary population groups remain in Realm & Pops. Genealogy follows named people.

| Automatic courtship | What happens each year                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Off                 | No new automatic marriages or pregnancies. Existing pregnancies still reach their due dates.                                                 |
| Rulers only         | Hereditary rulers arrange their own families. This is the original setting for new galaxies and older saves with automatic families enabled. |
| Within realms       | Rulers keep their schedule. Other eligible courtiers marry and start families within their realm.                                            |
| Across realms       | Courtiers prefer a match from another realm and can marry locally if no foreign match is available.                                          |

The wider modes consider up to twelve singles per active realm each year. Eligible courtiers are unrelated, aged 21–45, free of illness, at 35 health or above, expecting no child and raising fewer than two recorded children, including adoptions. Each realm can join one extra marriage and start one extra pregnancy each year. Couples are considered in the wedding year and every third year thereafter. A birth follows nine months later. Matches can affect alliances, trade and the order of inheritance. Changing the setting leaves existing marriages intact.

WaterfallScript uses the same rules. `get_genealogy()` starts at the selected empire’s ruler. Use `get_court({faction:1})` for IDs. This example changes courtship and traces Neri’s relationship to Tala in the Bellmetal scenario.

```js
set_courtship({ mode: "galaxy" });
get_genealogy({ person: 24, other: 48 });
```

The other modes are `"realm"`, `"rulers"` and `"off"`. **Galaxy Files → Save simulation** preserves the setting and every branch.

## The court in the year 1600

The Apps button opens the searchable list. The bright buttons at the top put people, laws and diplomacy within reach while you explore.

- **Character** shows the people behind the titles. Inspect kin, opinions in each direction and memories. Personal elements can oppose the state. **Ministries** appoints a chancellor, marshal, astronomer and master of works. A minister can hold one post. Dismissing someone can cost more goodwill than appointing them earned.
- **Court Feasts** lets a ruler entertain an adult at court every three months. Give a guest the seat of honour, share the table or shame them. Check their memories and the reactions of other ministers. Opinions feed elector preferences and diplomatic gifts.
- **Government** sets the form of rule. The Chancery of Engines uses mechanical reckoning, the Arcane Despotate rewards spells, and a Theocracy gives preference to members of its faith. Under the Council of Syndics, merchant rulers profit from higher tolls. Government changes reset the succession rules of the realm’s titles.
- **Realm Civics** grants lasting charters. **Ruler Civics** belongs to the current sovereign. Each tree holds three seals. Learn the founding seal before a branch. Keepers of the Tables can increase an engine’s capacity while at court. Their successors must win their own seals.
- **Family Tree** traces parents, spouses, adoptions and children. **Dynasty Tree** shows legal branches, titles, succession and prior reigns. Test an abdication and use Undo to restore the court. Under primogeniture the elder branch comes first, including descendants of a deceased elder child. Holdings use their own succession laws.
- **Imperial Diet** breaks down each ballot. Up to seven electors from the landed court, cabinet and officers choose a ruler in an imperial diet or elective monarchy. In a democracy, the eight groups of working-age citizens vote by population every four years. A vacant seat also triggers a ballot. Endorse a candidate and compare support before changing the ruler.
- **Elemental Ethos** allows three points, with two at most per element. Iron and Tin represent force and peace. Silver and Mercury represent faith and experiment. Gold and Copper represent rank and equality. Phosphorus and Antimony represent openness and isolation. **Court Factions** shows every group's members, demands, representation and approval under every government. Members reflect the workforce, garrison and state preferences. Approval below 35 in a realm with an explicit ethos adds hardship.
- **Analytical Engine** accepts four punch cards. Clerks and scholars supply its inputs. The mill uses two energy per turn and one spare alloy per four turns, rounded up. Housing and industry take priority. The first colony gets the calculated yield before output modifiers. Compare the almanac, customs roll and assay tables.
- **Aether Voyages** commissions a diplomatic airship. Send an adult sovereign or unassigned leader to a foreign port. Follow its position on the chart. The traveller’s post stops contributing until the voyage ends. **Diplomatic Audiences** offers treaty gifts, an exchange of charts or refusal. The airship waits for your response and then returns. New desktop fleets start at three months per lane. Change the passage rule per realm. Older saves retain their speed.
- **Treasury** moves mana to and from energy cells in lots of ten. The treasury and the grid are separate stores of the same resource. Script and save keys retain `credits` for treasury mana and `Energy` for the grid. **Luxuries** tracks gold as a mined resource, alongside silk, amber and spices. Each month a realm consumes one of each available luxury. Every two different goods on hand ease household hardship by one.
- **Trade Routes** exchanges luxuries between two realms with a pact. Each stop needs a military patrol from one partner. Solid mint marks a guarded lane. Dashed orange marks an exposed stretch. A raid destroys the export. **Borders** lets you draw claims over the galaxy, mark neutral territory or return to local flags. Finish with Escape or the on-screen button. A stroke is one history step. Drawing a frontier never changes ownership or population.

## Houses, faith and ships

Use **Dynasty** to grant a fief. Its holder answers the local levy. A world without its own title answers to its system lord, then to the crown. Hereditary governments support different orders of succession. Adoption, legitimacy, births and deaths can change who inherits. Cross-realm marriages make automated delegations favor peace and trade. An active marriage adds two mana per partner per month to a working trade pact. Divorce or death ends that link when no other union connects the two courts.

**Faiths** includes the Space Catholics and their Space Pope. Select a doctrine, convert a colony or found a faith. A colony following its state faith earns the doctrine’s benefit. **Magic** and **Traditions** can display a web or tree. Study a path over time or grant a discovery immediately.

Place a formation in **Starships**. Assign a scientist to a science ship for automatic surveys, or put a general in command of a fighting fleet. Select a formation on the chart and right-click a destination to order travel along connected lanes. On **Star System**, switch between hexes, a 4 × 4 board, slots and an orbital diagram. Choose a site, then move the formation there. Hostile fleets fight at shared sites. **Planet Battle** lets you muster, embark, land and choose a stance while the monthly clock resolves each round.

## The orbital board

Select **Hexes** in **Star System**. **Hex grid** and **Rings** are independent overlays. Relief changes the height of a shared mesh of hex corners. Rotation adjusts the arrangement around the star. The board fits pieces onto nearby hexes for legibility. **Orbits** shows the animated diagram. A planet opens its own window while the galaxy stays in place.

In **Surveys & Mining**, hollow dots still need a mineral survey. Place a science ship and assign a scientist, then advance one month. Auto survey will continue along open starpaths. Place a mining ship and choose a planet or asteroid belt. Each different luxury in storage adds one mana per colony. Three varieties add one growth, six add two. A unit of each is consumed each year. Sell locally or to a trade partner for a direct treasury transfer.

Load a colony pod onto a fleet at a friendly colony. Travel to another system, open an empty planet and land the prepaid pod. You can also buy one on the spot. A sealed habitat adds 60 mana and 40 ore to the cost on an incompatible world. **Worlds** offers two terrain variants for each of fifteen climates. A settled planet can clear a blocker for another site and ten housing. **Planet Works** charges for each project when queued. Cancel returns the unused portion. **First** changes the order and **Finish** completes it immediately.

## From the capital to the lists

**Council** appoints four officers. A steward adds mana, the archmage adds science, the marshal raises more soldiers and the high admiral improves fleet firepower. One person can hold one seat. A matching profession earns a higher bonus.

Open **Space Tournaments** and choose a champion and a planet. Try an orbital joust for generals, a spelljammer regatta for admirals or an arcane duel for scientists. Each costs 40 mana plus three per escort. The host court and peaceful guests supply challengers. Advance a month at home or one month per starpath abroad. Health, profession, skill and research affect three rounds. A fall in a joust can injure the last finisher. The champion earns 30 renown for their realm. Each participating court keeps its last twelve results.

**Court Travel** also offers visits and pilgrimages. The traveler can meet someone whose portrait opens their family tree. Escorts reduce storm risk. Changing the capital redirects the return route. Open **Event Viewer** for arrivals, injuries, winners and homecomings.

## Political Economy

Open **Political Economy** for ownership, trade, government and class mobility. **Economic Systems** still controls labor participation, food, material needs, migration and training. Each empire can mix those settings. The constitutions are fictional, deliberately simplified experiments. Their rates are adjustable assumptions. The results describe this simulation.

### Who owns the keys?

In the Seven Constitutions experiment, the Concord of Veyre owns its analytical engines. The trustees keep a quarter of the commercial surplus. They pay a dividend, then send a second clerk to collect the engine dues.

In month twelve the fund pays out 31 mana. The collectors take 138. The dividend covers less than a quarter of the bill. The other 107 comes out of wages. The commons can own every gear and still have to pay a private keeper to turn the key.

Rewind to the beginning of the year, keep the automation rate and choose **Make access universal**. This removes trustee capture and platform fees. Run another year and compare disposable income, employment and service exclusion. The trial does not price the cost of replacing private networks.

### Separate controls for each constitution

- **Common Treasury** (Standard) returns commercial income to the treasury after outstanding claims. Older campaigns load with these rules.
- **Merchant Houses** (Capitalism) opens the Court of Merchant Adventurers. Set the share paid to investors, automation and housing rent. The three wage rates are 2, 5 and 10 mana per job.
- **Commune of Trades** (Marxism) convenes a workers’ council. Wage jobs pay 3 mana across the three tiers. Each bloc casts one vote per working-age resident. Change any bloc’s motion. A plurality directs the remaining surplus to equal dividends, clinics or research. Ties favor the first listed motion. Two clinic mana add one growth on that colony. Each pair of research mana adds one science before debt penalties.
- **Chartered Companies** (Chartered) shows corporate claims. In **Title Registry**, name a company and grant a barony, county or duchy. The charter adds two gross trade mana before shortages. It reserves 10, 20 or 30 percent of local commercial surplus after the crown and increases the household fee index. Titles stay on the land through a transfer. Revocation ends the claim. The registry tracks royalty receipts for the current grant.
- **Common Patrimony** (Post-capitalism) distributes commercial returns after trustee claims. Inspect the subscription deduction and try universal access. Higher automation raises production per remaining worker, reduces production jobs and needs more power.
- **Iron Demesne** (Technofeudalism) concentrates payouts with engine barons. A seal on the barons’ register controls access to the countinghouses. A larger colony raises the license charge until it reaches 200 residents. Inspect the number locked out while warehouses are full.
- **Free Ports** (Libertarian) opens a private city invoice divided among toll roads, water and emergency cover. Use the tax abolition button, then compare the public savings with compulsory private costs. Restoring services in Budget mitigates the growth loss from unaffordable access.

**Monarchy** sends the first fifth of commercial income, rounded up per world, to the named house. The crown can coexist with elected councils or corporations. **Mercantilism** adds four mana per import lot for port handling and one mana per export lot to the seller. Open partners pay five mana per trade pact. A protected empire receives seven from an open partner, while a protected partner pays only three.

**Hereditary** preserves a colony’s class proportions as its population changes, subject to whole-person rounding. It stops class transfers. **Local** uses the labor system’s training limit. **Open** permits at least two transfers per world each month. The three classes remain separate from planetary job priorities. Hives and mechanical collectives continue to pool provisions without household wages or subscription bills.

### Read the accounts

**Household Accounts** separates commercial surplus from earnings. Each unit of surplus goes to the crown, titled corporations, investors, the treasury, dividends, clinics or research. Wage income plus dividends pays income tax and fees. What remains is household net income. Households pool income within a working-age class on each colony. The unpaid fraction of each class bill estimates the number of residents excluded from paid services. Physical shortages are measured separately in Stockpiles.

**Compare constitutions** runs two private twelve-month futures. The current side keeps your settings. The alternative loads a preset. Both share the initial galaxy, titles, class mobility, trade rules, fiscal budget and AI settings. Annual exclusion counts person-months, so the same person can appear in several months. Use **Experiments** for longer runs.

```js
set_institutions({
	regime: "Marxism",
	government: "Monarchy",
	trade: "Mercantilism",
	caste: "Open",
});
council_vote({ bloc: 0, motion: "Research" });
advance({ steps: 12 });
get_households();
```

Use `grant_title({system: 0, planet: 0, rank: "County", holder: "Meridian Navigation"})` with an owned address. Use `revoke_title` with the same system and planet. Passing a new regime reloads its default rates. Omit the regime to adjust just one rate.

### Extend the model

Add a court name in `stylesByRegime` and an entry to the typed `constitutions` registry in `institutions.ts`. It supplies class names, the pay schedule, the surplus allocation rule, network pricing, default rates, and the panel style. The selector, script schema, comparison tool and save validator derive their choices from this registry. Reuse an existing panel or implement a new screen in `interfaceFor` in `institutions-ui.ts`. The reconciliation tests enumerate the registry and check monthly balances under both treasury rules.

## Choose an economic system

Open **Economic Systems** and choose an empire. Each starts with Mixed rules and 20 units of each new commodity. Other empires keep their own policies. **Compare systems** runs one year with the current rules and one with the selected preset, including AI decisions. Neither trial changes history. **Experiments** can chart employment, shortages, stockpiles and migration over ten years.

| System  | Classes                                    | What changes                                                                                              |
| ------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Mixed   | Workers, specialists, administrators       | Equal rations, a 70% workforce and paid jobs.                                                             |
| Market  | Employees, professionals, owners           | Stronger commercial output, wider pay differences, rank priority and faster migration.                    |
| Planned | Crews, engineers, planners                 | Workers eat first. More training and higher foundry throughput.                                           |
| Estates | Tenants, guilds, nobles                    | Hereditary castes, nobles supplied first, no routine class transfers or migration.                        |
| Hive    | Forager drones, weaver drones, brood minds | Pooled output, rapid reassignment, heavier consumption and a growth bonus when supplied.                  |
| Machine | Utility drones, fabricators, control cores | Assembly replaces biological growth. Power and alloys sustain the population. Crystals support computing. |

Choose a preset to load its defaults. Tune the working share, monthly class transfers per colony, empire migration limit, productivity, consumption and ration priority. Each change can be undone. Hive and Machine have no wages or income tax. Changing systems reclassifies residents, leaving their numbers, inventory and infrastructure intact.

1. In **Natural Resources**, rank settled or unclaimed planets by mineral richness, soil, aquifers, power potential or geodes. Climate and richness set initial grades. Custom grades persist until restored. A zero grade removes the associated jobs.
2. In **Workforce**, select a colony and choose a job to staff first. The other workers in that class divide the remaining positions according to capacity. Farms, waterworks, generators, mines and crystal pits employ the first class. Foundries, laboratories and logistics employ the second. Coordination and planning employ the third. Class membership carries over between months. Training can change it. Residents outside the workforce still consume goods.
3. In **Stockpiles**, compare production, consumption, unmet demand and reserves. Each alloy needs two opening ore and one energy after household power use. Fleets need alloys. Basic shortages reduce growth and job output, crystal shortages reduce research, and persistent unemployment slows growth. Where allowed, residents move from a crowded colony to one with jobs and housing. Stores are pooled across each empire. The model tracks population groups on each planet.
4. In **Commodity Exchange**, import a shortage or sell a surplus. Each good has a separate market, inventory and two years of price history. Use **General Ledger** to inspect the cash side of each trade.

Try this WaterfallScript submission to convert one empire, import power and see the result a year later.

```js
set_economy({ system: "Machine", training: 6, productivity: 125 });
trade_goods({ good: "Energy", side: "Buy", lots: 2 });
advance({ steps: 12 });
get_supply();
```

Use `set_economy({migration:0})` to change one rule without resetting the rest. Use `get_jobs({system:0,planet:0})` to inspect an address. A settled address includes jobs, dependents, monthly balances, taxes, household income, growth and migration. Use `set_population({system:0,planet:0,population:120})` with a settled address to change the headcount. On a world you own, pass that address and a priority such as `"Generators"` to `set_job`. Use `set_resource` to edit a grade and `quote_goods` to check an order. The complete simulation save retains grades, stockpiles, rules, class membership, priorities, trades and all history branches.

## Follow an empire's money

Start with **Budget**. Compare a 30% tax rate with the starting 10%. **Compare 12 months** plays two private copies from the current month. A high tax can raise receipts and slow growth. Construction or conflict can turn a tax gain into a lower ending balance. Neither run changes the timeline. Select a rate in the Income tax row to adopt it.

- **Treasury** shows the next settlement and the last 24 monthly statements. Pick cash, operating net, opening population or monthly science to change the graph. The dashed segment is a forecast. Choose an earlier month to see its receipts and expenses.
- **Budget** sets tax, public services and lab grants per colony. In wage economies, each 10 percentage points above 10% costs one growth. Each 2 mana spent on services adds one biological growth, subject to housing. Each 2 mana spent on research adds one science before debt penalties. A treasury bond brings in 100 mana and costs 2 each month until repaid.
- **Transit** compares four fares using passenger demand and seats. Multiple colonies in one system share a port. The most populous port becomes the hub. Trade districts and gardens attract riders. Higher drives and infrastructure raise capacity. Hostile ships or colonies block routes and lines suspend service if the fare cannot cover the trip.
- **Commodity Exchange** quotes ore, food, water, energy, crystals and alloys in lots of ten. Energy is stored mana. One lot always costs or releases ten mana, exempt from customs. Other orders move the commodity price for all empires until the next month. Those bids and asks include dealer costs. Each empire can trade up to 12 lots of each commodity per month across purchases and sales.
- **General Ledger** shows the latest 96 entries per empire, including scenario reserve adjustments, market trades, construction, borrowing and operating settlements. The category and period filters change the totals. Running balances always include every transaction.
- **Census** ranks empires and the selected empire's colonies by population, growth, mana, ore or science. Colony mana include tax, local trade, grants, services, owned buildings and the owner’s garrison. Select a row to inspect that world.

The forecast uses opening populations and the coming month's officer changes. The monthly close happens before new AI orders, so a ship purchase can leave less money in the treasury than the close. Operating net excludes purchases and borrowing. Negative cash or ore stops growth, reduces science and causes fleet attrition. Outstanding bonds alone do not trigger those penalties.

This WaterfallScript experiment issues a bond, changes the budget and advances a year. Submit it as one edit and undo to compare another policy.

```js
treasury_bond({ action: "Issue" });
set_budget({ tax: 20, services: 2, grants: 2, fare: 3 });
advance({ steps: 12 });
get_ledger({ report: "Statements" }).results[0];
```

Use `quote_ore({side:"Sell",lots:2})` to preview an order, `trade_ore({side:"Sell",lots:2})` to execute it and `get_ledger()` to inspect the transactions. `get_economy()` includes operating details, fiscal settings and outstanding principal. These controls and reports apply to the selected empire. The ledger also has its own account selector.

Full simulation saves carry the books, settings and all timeline branches. A save from the observer build without finance records receives default settings and empty books. Keep the finance-enabled build for reopening saves created here.

## Try a script

Use `help()` in WaterfallScript for the full catalog. Indices start at zero. This reads the closing balance of a projected deployment without committing anything.

```js
forecast({ faction: 0, system: 0, planet: 0, troops: 10000, steps: 1 }).end
	.credits;
```

Submit these lines together to apply the deployment, simulate a month and inspect the result. A failed submission discards all its changes.

```js
set_troops({ faction: 0, system: 0, planet: 0, troops: 10000 });
advance();
get_economy({ faction: 0 });
```

## JSON and WaterfallScript

**Galaxy Files** archives a branching campaign. **JSON Configuration** edits a single snapshot. Select **Galaxy state**, refresh, change a value and validate before applying. Applying an older snapshot replaces the current galaxy in one undoable step.

Choose **Command batch** for repeatable edits. Each entry accepts a WaterfallScript command name and an optional object of arguments. A batch can contain up to 100 calls and advance up to twelve months. Use **Preview** to see the translated calls. Execution uses the same command validation and history as WaterfallScript. Try this batch on a fresh galaxy.

```json
[
	{ "command": "set_budget", "args": { "tax": 20, "grants": 4 } },
	{ "command": "advance", "args": { "steps": 6 } },
	{ "command": "get_economy", "args": { "faction": 0 } }
]
```

Use `get_court({faction:0})` for the capital, person IDs, titles, offices, contacts and standings. Use `get_sites` before issuing `move_to_site`. Other useful commands include `court_journey`, `grant_fief`, `declare_war`, `sign_peace`, `get_wars`, `queue_project`, `manage_queue`, `load_pod`, `land_pod`, `launch_ship`, `transfer_troops`, `get_paths` and `study_path`. Run `help()` for argument names and available actions. Direct design commands can bypass normal simulation costs or diplomatic restrictions.

## Integration

The launcher mounts `@4xsimulator/sdk/studio`. The desktop uses Waterfall Studio windows, Apps, Event Viewer, Core history, controls and the shared script runtime. The galaxy wallpaper is a deliberate interactive surface. Editors live in windows. `@4xsimulator/sdk/genesis` and `@4xsimulator/sdk/campaign` can generate and advance a scenario without mounting the desktop.

Galaxy and MapSimulator share `@mapsimulator/sdk/model`. Star chart exchange carries the atlas, lanes, an occupied system's representative city and fleet units. Import builds a fresh simulation on that map, grouping empires by colour. Use a stars map up to 20 × 12 with no walls and at most 12 colours. Use the simulation save to keep planets, policies, leaders, accounts and history. The charts use circular orbits and compressed distances. The economy is an illustrative model, with accounts settled each simulated month.

Run `node --test --test-concurrency=1 tests/sdk-4x*.test.mjs` for simulation and history tests. The installed desktop and phone checks run as part of `npm run test:sdk:studio -- --browser`.

## Feudal contracts and wars

### Grant a fief

In **Feudalism**, choose a system or colony and an adult from your realm. A planetary lord owes homage to the system lord, who answers to the crown. When one person holds both titles, the lower title owes no separate dues.

Try 40% tax and 40% levies. The lord keeps roughly 60% of the local tax base in the title’s coffers and owes 40% of the available soldiers, rounded up. Loyalty starts at 70 and stays steady at these rates. Raise tax to 60% and loyalty falls one point a month. Below 25 the lord keeps the full tax base and refuses to muster. A gift transfers 40 mana from the treasury to the fief and restores up to 20 loyalty.

The contract stays with the title through succession. With inheritance enabled in a hereditary realm, **Eldest branch**, **Youngest branch** and **House seniority** determine who inherits. **Appointment** picks another active adult leader. A minor inherits under a regency and cannot muster troops.

### Choose a war aim

In **Wars**, select two realms and a defending colony. The casus belli determines what the attacker gains by enforcing demands.

- **Planetary claim** transfers the colony and the defender’s works there.
- **Punitive expedition** earns 120 mana. **Border conflict** earns 60.
- **Vassalization** makes the defender pay 8 mana a month in homage. Tribute pauses during war between the two realms. Win an **Independence** war against your liege to end the obligation.
- **Holy war** requires different state faiths. Victory converts the colony and grants 40 renown.

### Negotiate peace

Positive scores favor the attacker. The score tracks relative military strength and how it has changed since the declaration. Holding the objective adds 60 points. Otherwise, each full year costs 5 points, up to 30. Fatigue rises by 2 monthly to 100.

**Enforce demands** requires a score of at least 40 after adding one third of fatigue, rounded down. For **White peace** or **Keep occupations**, the absolute score must be at most 20 plus fatigue. At 30 fatigue, either side can lead by 50 points. White peace returns the objective if the attacker holds it. Keeping occupations leaves ownership unchanged. **Attacker concedes** always succeeds and pays the defender 60 mana. Peace lifts mutual sieges and starts the agreed truce of 0 to 240 months.

## Design references

[Designer feedback and research](DESIGN-REVIEW.md) collects eighteen simulated reviewer perspectives and the design sources behind the new tools.

These are the design questions behind the controls. The setting, artwork, scoring and numeric rules in 4XSimulator are original.

- **Can a specialist and a generalist take different paths?** The [Beyond Earth manual, pages 60–62](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/65980/manuals/Civilizaton_Beyond_Earth_Extended_Manual.pdf?t=1724341352#page=61) lays out branches and specialized leaves. The [new player FAQ](https://support.civilization.com/hc/en-us/articles/37734430801683-Civilization-Beyond-Earth-New-Player-FAQ) describes filtering the web. Both learning apps here offer a 16-node web with linked prerequisites, six specializations, highlighting by effect and an alternate single-parent tree. Try Dowsing before a mining expedition or Fair winds before an unguarded journey. A route highlight traces all prerequisites, including cross-links.
- **What does a leader change?** [Galactic Paragons](https://store.steampowered.com/app/2380030/Stellaris_Galactic_Paragons/) describes council offices and careers. The [planet](https://agentmystia.github.io/StellarisWiki/Planet_interface.html) and [fleet](https://agentmystia.github.io/StellarisWiki/Fleet.html) references informed the separation of construction, orders and local command. Here a planetary lord's health and contract affect the next levy, while an appointed marshal affects its size.
- **What happens between departure and arrival?** [Tours and Tournaments](https://www.paradoxinteractive.com/games/crusader-kings-iii/add-ons/crusader-kings-iii-tours-and-tournaments) and the [travel design diary](https://devtrackers.gg/crusader-kings/p/2d96f8c0-dev-diary-119-tours-and-travel) informed the escort and route controls. The [character and title interface](https://www.gamepressure.com/crusader-kings-3/interface-description/z2f0f6) informed the links among family, title and territory. Try sending a potential heir to a rival's capital, then inspect the acquaintance on return.
- **Why keep a luxury instead of selling it?** The [Civilization III manual on luxury resources](https://device.report/m/f779653689947f5c798185822d2fb465e951a8b6a483b215cb2feb6b1b4db985.pdf#page=49) informed the emphasis on variety. Here you can compare the immediate revenue from selling the last unit with the recurring benefit of keeping a third variety.
