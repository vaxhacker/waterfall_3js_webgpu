# 4XSimulator

Explore a medieval galaxy from a moving star chart. Set up empires, change the worlds they live on and watch them negotiate, grow and fight. The observer can intervene in any empire, even after its last colony is gone. There is no score target or defeat screen.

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

Open `4XSimulator.html` directly in a browser if you have the standalone copy. The file works offline. For the source checkout, use Node.js 20 or later and run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run test:sdk:studio -- --keep --check
```

Open `.cache/sdk/4x.html`. The SDK consumer also includes 4XSimulator in the Apps menu of its WaterfallSim desktop. Use the standalone page for a full-size desktop. Save with **Galaxy Files → Save simulation** before closing the page or its host window.

## Take a tour

1. Click the ringed planet at the top for **Apps**. Search by name or purpose. You can drag, stack, hide and reopen windows. The lower clock opens **Simulation**.
2. Click a star on the wallpaper. In the selection panel, choose a planet and use **Realm & pops** or **Enter orbit**. You can also open **Planet Orbit** from any planet card. Drag the globe and release **Sun lock** to see the night side. Both previews have independent controls. They leave the galaxy camera and calendar alone.
3. Choose **Simulation** and run at 1, 3 or 8 months per second. All four starting empires can act while you watch. Time starts paused. **Event Viewer** shows the decisions and their consequences alongside desktop events and errors.
4. Open **Garrisons** and station 10,000 soldiers on the selected planet. Read the projections, apply the change and advance a month. A force this large costs 2,500 mana and 1,000 ore a month. The planet gains defence. Local demand grows until the population limit, and an oversized force puts pressure on growth. The deploying empire pays upkeep even on a foreign planet. Deficits appear in red.
5. Open **History**, rewind, deploy a smaller force and compare the outcomes. Each edit, script submission or uninterrupted period of playback is one undo step. An edit in the past keeps the other future available. Saving includes the starting galaxy, every branch, the selected step and the redo path. Loading joins the saved history to the current one. Event Viewer retains a separate audit trail during the session.

## Apps

| Tools                                                      | What you can change                                                                                                                                  |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Galaxy, Camera, Graphics                                   | Generate star charts by seed, edit jump lanes and star positions, fly, rotate the map and adjust image quality.                                      |
| Realm & Pops                                               | Follow a planet from its population, jobs and supplies to its ruler, heirs, accounts, garrisons and event history.                                   |
| Dynasty, Family Tree, Life & Health, Faiths                | Create noble titles, marry, adopt, choose a succession law, simulate a health crisis or elect a religious leader.                                    |
| Species Designer, Magic, Traditions, Achievements          | Design a species and climate affinity, study spells and traditions, or view milestones across a simulation branch.                                   |
| Starships, System Works, Planet Works, Planet Battle       | Place fleets, assign officers, harvest landmark deposits, build habitats and lead planetary landings.                                                |
| Subterfuge                                                 | Send courtiers to carry out schemes against rival powers.                                                                                            |
| Star System, Planet Orbit, Worlds, Biosphere               | Inspect orbits and terrain, add planets, assign ownership and alter climate, population and production.                                              |
| Empires, Council                                           | Found, design, dissolve or restore an empire. Set government, species, policies, automation, trade pacts and wars.                                   |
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

Drag the wallpaper to pan and right-drag to rotate and tilt. Stars have individual elevations. Scroll or pinch to zoom, hover or hold for a quick look, and Shift-click to select without opening another window. **Camera** can center a star by name or switch to flight. With the map focused, use WASD, the arrow keys, + and −, Home to reset and Enter to inspect. Ctrl or Cmd + Z undoes an edit. Add Shift to redo. Native text fields keep their own editing shortcuts.

**Graphics** uses Waterfall device detection and Auto fit. Profiles control the render scale, frame limit, sky resolution and planet detail. Adjust the custom settings to suit your display. The chart and orbital views use canvas and work with software rendering.

## Follow a planet

Select the capital of the Cinder March and open **Realm & Pops**. Selecting a world leaves control of the simulation alone. Each settled world has its own workforce, employment priority, local deposits, buildings, housing and budget. An empty planet shows potential capacity and resources. Use **Worlds** to assign an owner directly or **Colonies** to settle it. Climate, species, orbital distance, star type and habitats affect living conditions.

- **Realm** shows the title holder, house, next heir, health, faith, levies and recent events. Open a court app from this panel to carry the selection across. A minor, a vacant title, a sick ruler or a recent levy can prevent a muster. **Garrisons** still lets the designer place soldiers directly.
- **Pops & jobs** divides the local headcount into workers, idle residents and dependents. Adjust population or prioritize an occupation. Training, migration, taxes, hardship, local living conditions and military pressure influence subsequent months. Ordinary residents are counted in groups. Individual family and health records cover named people.
- **Economy** projects next month’s output and accounts for buildings, local troop costs, private income, payroll tax and public spending. Planets share supplies across their empire. One planet can feed another. Foundry capacity needs both ore and energy. Transit, fleets, trade, refining and interest settle at empire level. **Census** provides the same local balances side by side.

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

Use **Dynasty** to grant a fief. Its holder answers the local levy. Unlanded colonies call on the central ruler. Hereditary governments support different orders of succession. Adoption, legitimacy, births and deaths can change who inherits. Cross-realm marriages make automated delegations favor peace and trade. An active marriage adds two mana per partner per month to a working trade pact. Divorce or death ends that link when no other union connects the two courts.

**Faiths** includes the Space Catholics and their Space Pope. Select a doctrine, convert a colony or found a faith. A colony following its state faith earns the doctrine’s benefit. **Magic** and **Traditions** can display a web or tree. Study a path over time or grant a discovery immediately.

Place a formation in **Starships**. Assign a scientist to a science ship for automatic surveys, or put a general in command of a fighting fleet. Select a formation on the chart and right-click a destination to order travel along connected lanes. On **Star System**, switch between hexes, a 4 × 4 board, slots and an orbital diagram. Choose a site, then move the formation there. Hostile fleets fight at shared sites. **Planet Battle** lets you muster, embark, land and choose a stance while the monthly clock resolves each round.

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

**Monarchy** sends the first fifth of commercial income, rounded up per world, to the named house. The crown can coexist with elected councils or corporations. **Mercantilism** adds four mana per import lot for port handling and one credit per export lot to the seller. Open partners pay five mana per trade pact. A protected empire receives seven from an open partner, while a protected partner pays only three.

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

## Integration

The launcher mounts `@4xsimulator/sdk/studio`. The desktop uses Waterfall Studio windows, Apps, Event Viewer, Core history, controls and the shared script runtime. The galaxy wallpaper is a deliberate interactive surface. Editors live in windows. `@4xsimulator/sdk/genesis` and `@4xsimulator/sdk/campaign` can generate and advance a scenario without mounting the desktop.

Galaxy and MapSimulator share `@mapsimulator/sdk/model`. Star chart exchange carries the atlas, lanes, an occupied system's representative city and fleet units. Import builds a fresh simulation on that map, grouping empires by colour. Use a stars map up to 20 × 12 with no walls and at most 12 colours. Use the simulation save to keep planets, policies, leaders, accounts and history. The charts use circular orbits and compressed distances. The economy is an illustrative model, with accounts settled each simulated month.

Run `node --test tests/sdk-4x.test.mjs` for simulation and history tests. The installed desktop and phone checks run as part of `npm run test:sdk:studio -- --browser`.
