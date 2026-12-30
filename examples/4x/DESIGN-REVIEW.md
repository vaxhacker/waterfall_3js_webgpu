# Designing an empire in 4XSimulator

Twelve AI reviewers each took a different user role, consulted a design reference and implemented a change. The first-person accounts below are simulated perspectives. They describe design choices and experiments to try. They do not measure how human players use the app.

## What connects the tools

The [SimEarth manual](https://www.freegameempire.com/games/SimEarth/manual) describes changing the simulation speed and editing the world while paused. The [NetLogo BehaviorSpace guide](https://ccl.northwestern.edu/netlogo/6.4.0/docs/behaviorspace.html) distinguishes a stop condition from a fixed time limit. In 4XSimulator the designer can edit one realm while observing all of them, run to a date or event, and return to the starting month with one Undo.

For a practical test, build a court, schedule a large garrison six months ahead, and set the clock to pause when the treasury falls below zero. Check Trends for the cost, rewind, then use a smaller garrison in a new branch of History.

## Reviewer notes

### A fiction writer wants a charter worth inheriting

I can picture a court of astronomers, but what happens to its heirs if I put a temple council in charge? [Age of Wonders 4’s faction design diary](https://www.paradoxinteractive.com/games/age-of-wonders-4/news/age-of-wonders-4-dev-diary-5) shows how choosing a people’s story can change their economy and defenses. I built four editable charters that pair heraldry with government and ethos. Before sealing one, I can compare income, science, firepower and settlement costs, see how many titles would change succession laws, or reroll just the name and arms.

### The dynasty novelist wants to know who gets the crown

I want to write the opening family quarrel before the first ship leaves port. The [Ruler Designer](https://www.paradoxinteractive.com/games/crusader-kings-iii/legends-of-crusader-kings-iii/ruler-designer) in Crusader Kings III ties a starting ruler’s appearance and age to a named dynasty. I built a household editor that previews the next reign. In the starting family, eldest succession favours twenty-year-old Senna, youngest succession means a regency for twelve-year-old Idris, and seniority puts their other parent Lior first. One action installs the household and preserves the previous family.

### A cartographer needs a road home

Two nearby stars can sit on opposite sides of a rival’s territory. When I lay out a realm, I want to trace every colony back to its capital. The Stellaris [Wayline](https://stellarisdb.com/concepts/wayline) connects stations in neighboring systems. I used that adjacency rule for a numbered settlement map. I can now compare a compact border with an outward march, favor a climate and see how many people will settle there and what the expedition will cost before committing.

### Could my people thrive on a frozen capital?

As a SimEarth fan, I want to know what adapting my people to ice would cost their other colonies. The Science Museum’s [A secret in the store — SimEarth](https://blog.sciencemuseum.org.uk/a-secret-in-the-store-simearth/) describes changing planetary conditions and watching life respond. I added eleven illustrated climates with habitability scores. I can adjust soil fertility and other deposits, compare harvests and growth, and see which colonies would need habitats if I change the species’ native climate. One undo restores the whole experiment.

### Where will the next families settle?

I want to compare a crowded capital with a scattered frontier while holding the realm’s population steady. Editing each planet separately makes it easy to lose count. [Stellaris Dev Diary #192](https://steamcommunity.com/games/281990/announcements/detail/2883955091527013979) considers housing and available jobs when moving residents. I added a preview that divides a chosen total evenly, by housing, or with three shares for the capital. I can see crowding and forecast migration before applying the changes in one undoable step.

### Who funds a border feud?

I want a crown at war with its nearest rival while distant merchants keep its treasury afloat. I also want those merchants to keep their own feuds. The [Age of Empires scenario builder manual](https://ftpmirror.your.org/pub/misc/ftp.atari.com/patches/ageofempires/AOE_Manual_EN.pdf#page=52) lets the designer set one player’s stance toward each neighbor. I built a treaty draft for one court. Border feud picks the nearest reachable capital by jump count. I can revise each pact, compare monthly trade income and see which wars begin or end before committing a single edit.

### Let a realm explore without planting its flag

I want to see how long a small realm can prosper if its fleets keep scouting but its settlers stay home. A single AI switch made that experiment impossible. The [Distant Worlds 2 manual](https://ftp.matrixgames.com/pub/DistantWorlds2/DW2%20Manual%20EBOOK.pdf#page=33) shows how to combine broad presets with individual permissions. I added six council switches per realm and a No settling preset. I can preview what the council would order next month with today’s resources before I let time run.

### A simulation director needs a century on one calendar

I want to send settlers to the capital in year ten and switch the empire to research in year twenty without pausing twice. The [OpenTTD timetable manual](https://wiki.openttd.org/en/Manual/Timetable) explains why separate clocks make coordinated schedules difficult. I added decrees tied to the shared campaign calendar. I can preview an order against current conditions, queue it up to a century ahead, cancel it, and see which capital actually received the settlers.

### Reuse a realm without moving its court

As an empire modder, I want to try the same civilization in two galaxies while each keeps its own rulers and debts. The [Factorio Wiki’s blueprint guide](https://wiki.factorio.com/Blueprint) shows how players share designs as text and preview placement. I built an editable JSON template with copy, download and import controls. A comparison lists each change and previews fleet performance. I can keep the local banner and apply the rest in one undoable edit. Titles, people, fleets and treasury balances stay put.

### Why did my treasury shrink during a profitable month?

As a systems analyst, I want to tell a costly ship order from rising upkeep. [Factorio’s production statistics](https://wiki.factorio.com/Production_statistics) let players isolate resources when one large series hides smaller changes. I gave each of five measures its own scale and a shared starting month. The panel ranks what changed operating income, reconciles the cash between settlements and shows which goods draw on reserves. Before the first settlement, it shows the current supply plan.

### Can the treasury survive a research boom?

As a scenario tester, I want to know whether an extra lab grant drains the treasury before the discoveries arrive. [NetLogo’s BehaviorSpace guide](https://docs.netlogo.org/behaviorspace) describes repeating runs from a known seed and measuring every step. I built a comparison that starts two copies of the same galaxy and changes one realm’s budget. Over one, three or five years I can inspect each month, spot the first negative balance, and adopt either future in one undoable step.

### Stop in the month the crown changes hands

As an observer, I want to skip quiet decades and inspect a new ruler’s first month. The [Hearts of Iron III manual, section A2.4](https://forumcontent.paradoxplaza.com/public/16772/hoi3%20manual.pdf#page=11) describes automatic pauses for selected events. I added watches for one realm at a time. They check each simulated month and report what changed, from a new ruler to a lost colony. A colony swap still triggers a stop even when the total stays the same.
