# 4XSimulator

Open the galaxy from a first-person bridge. Set up empires, change the worlds they live on and watch them negotiate, grow and fight. The observer can intervene in any empire, even after its last colony is gone. There is no score target or defeat screen.

## Start

Open `4XSimulator.html` directly in a browser if you have the standalone copy. The file works offline. For the source checkout, use Node.js 20 or later and run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run test:sdk:studio -- --keep --check
```

Open `.cache/sdk/4x.html`. The SDK consumer also includes 4XSimulator in the Apps menu of its WaterfallSim desktop. Use the standalone page for a full-size bridge. Save with **Galaxy Files → Save simulation** before closing the page or its host window.

## Take a tour

1. Click the ringed planet at the top for **Apps**. Search by name or purpose. You can drag, stack, hide and reopen windows. The lower clock opens **Simulation**.
2. Click a star on the wallpaper. Click a planet on the diagram or its card in **Star System** to open **Planet Orbit**. Drag the globe and release **Sun lock** to see the night side. Both previews have independent controls. They leave the galaxy camera and calendar alone.
3. Choose **Simulation** and run at 1, 3 or 8 months per second. All four starting empires can act while you watch. Time starts paused. **Event Viewer** shows the decisions and their consequences alongside desktop events and errors.
4. Open **Garrisons** and station 10,000 soldiers on the selected planet. Read the projections, apply the change and advance a month. A force this large costs 2,500 credits and 1,000 ore a month. The planet gains defence. Local demand grows until the population limit, and an oversized force puts pressure on growth. The deploying empire pays upkeep even on a foreign planet. Deficits appear in red.
5. Open **History**, rewind, deploy a smaller force and compare the outcomes. Each edit, script submission or uninterrupted period of playback is one undo step. An edit in the past keeps the other future available. Saving includes the starting galaxy, every branch, the selected step and the redo path. Loading joins the saved history to the current one. Event Viewer retains a separate audit trail during the session.

## Apps

| Tools                                        | What you can change                                                                                                                                  |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Galaxy, Bridge                               | Generate star charts by seed, edit jump lanes and star positions, select a star by name, reset the camera or hide the cockpit.                       |
| Star System, Planet Orbit, Worlds, Biosphere | Inspect orbits and terrain, add planets, assign ownership and alter climate, population and production.                                              |
| Empires, Council                             | Found, design, dissolve or restore an empire. Set government, species, policies, automation, trade pacts and wars.                                   |
| Leaders, Academy                             | Design and appoint governors, scientists and admirals. Traits, skills, experience, age and succession affect each empire.                            |
| Tech Ages, Technology, Research              | Assign an era or explore 30 discoveries in drives, weapons and habitats. Each six advances change the age.                                           |
| Ship Designer, Shipyard, Fleets, Garrisons   | Build or place ships, refit designs, send expeditions and experiment with troop strength and cost.                                                   |
| Economy, Colonies                            | Review monthly flows, edit reserves, settle planets, change production and develop infrastructure. Negative reserves hinder growth and research.     |
| Experiments                                  | Forecast one, five or ten years on a copy. Compare population, colonies, military power, discoveries and reserves, then apply or discard the result. |
| Simulation, History, Event Viewer            | Run or single-step the common clock, inspect changes, switch branches and trace events.                                                              |
| Galaxy Files, WaterfallScript                | Save a complete simulation, exchange a star chart or run a repeatable experiment.                                                                    |

Drag to look around and pinch or scroll to zoom. Shift-click selects without opening a window. Focus the map to fly with WASD, rise with E, descend with Q, aim with the arrows, zoom with + and −, reset with Home or inspect with Enter. Ctrl or Cmd + Z undoes an edit. Add Shift to redo. Native text fields keep their own editing shortcuts.

## Follow an empire's money

Start with **Budget**. Compare a 30% tax rate with the starting 10%. **Compare 12 months** plays two private copies from the current month. A high tax can raise receipts and slow growth. Construction or conflict can turn a tax gain into a lower ending balance. Neither run changes the timeline. Select a rate in the Income tax row to adopt it.

- **Treasury** shows the next settlement and the last 24 monthly statements. Pick cash, operating net, opening population or monthly science to change the graph. The dashed segment is a forecast. Choose an earlier month to see its receipts and expenses.
- **Budget** sets tax, public services and lab grants per colony. Each 10 percentage points above 10% costs one growth. Each 2 credits spent on services adds one growth, subject to housing. Each 2 credits spent on research adds one science before debt penalties. A treasury bond brings in 100 credits and costs 2 each month until repaid.
- **Transit** compares four fares using passenger demand and seats. Multiple colonies in one system share a port. The most populous port becomes the hub. Trade districts and gardens attract riders. Higher drives and infrastructure raise capacity. Hostile ships or colonies block routes and lines suspend service if the fare cannot cover the trip.
- **Ore Exchange** quotes blocks of ten ore. Mines influence supply. Population, infrastructure and fleets influence demand. Each lot moves the price for all empires until the next monthly reset. The bid and ask include dealer costs. Each empire can buy or sell up to 12 lots combined per month.
- **General Ledger** shows the latest 96 entries per empire, including scenario reserve adjustments, market trades, construction, borrowing and operating settlements. The category and period filters change the totals. Running balances always include every transaction.
- **Census** ranks empires and the selected empire's colonies by population, growth, credits, ore or science. Colony credits include tax and local trade before empire-wide expenses.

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
