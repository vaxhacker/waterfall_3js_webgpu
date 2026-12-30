# Branching experiments

In **Galaxy Files**, use **Load simulation** to open a JSON file from this folder. The simulation opens paused. The first eight files start at the first decision. File 09 starts after a year of winter. Open **History**, choose a step and use **Go to step**. Each numbered experiment has three choices and three recorded outcomes. Steps ending in “months later” show what happened in the original run.

Pick an earlier decision, change a setting and run the clock to add a new branch. The current rules apply to new runs. **Save simulation** keeps your original galaxy, the imported branches and your edits together.

| File | Experiment | Where to look |
| --- | --- | --- |
| 01 | Compare a garrison of 10,000 soldiers with 24 guards or an emergency grant of mana and ore. | Garrisons, Economy, Event Viewer |
| 02 | Watch eight powers divide into rival blocs, trade around a ring or lose the Cinder March. | Diplomacy, Fleets |
| 03 | Compare a retiring scientist, a long-lived mentor and a new research colony. | Leaders, Tech Ages |
| 04 | Try to raise troops under an ill ruler, install the heir or marry into another court. | Dynasty, Family Tree, Diplomacy |
| 05 | Restrict migration, help farmers find work or invest in water and a market. Compare First Harbour with The Granary in Kethora. | Realm & Pops |
| 06 | Host a joust, travel to a regatta or press a claim on a neighboring colony. | Space Tournaments, Feudalism, Wars |
| 07 | Issue a decree in month six and compare the cost of new troops, settlers and a science grant. | Time controls, Decrees |
| 08 | Give First Harbour an observatory, a guild port or a fortress. Compare the councils, taxes, faiths, research, fleets and construction plans. | Empire Designer, Govern and build |
| 09 | Compare the same population after a year of winter, mild seas or a heat wave. | Planet Simulator, Realm & Pops |

To change the orders in experiment 08, open **JSON Configuration**, choose **Command batch** and use **Open JSON** to load one of the [three designs](../Designs/). Each batch creates the same starting galaxy and applies its orders in one undoable step.

## Economics saves

These open in January 1601. Use **Undo** to go back one year, change a policy and run the clock to compare outcomes.

- **Cold-Start.json** puts a machine colony and a hive through an energy shortage. Reassign workers from mining to generation and compare the results in Workforce.
- **Six-Societies.json** compares jobs and commodity stocks under six economic systems. Use Perspective to change realms.
- **Seven-Constitutions.json** compares seven courts. Inspect Political Economy and Household Accounts to see who receives wages, rents and profits.
