# Event Viewer

**Apps → Event Viewer** lists what the app did in this tab, what went wrong and when. The newest event is on top. It is dressed as the Event Viewer of Windows NT 4.0. The title bar follows your theme, and **Windows NT 4.0** is one of them.

| To | Do this |
| --- | --- |
| Hide a level | Click its count at the top left |
| See one part of the app | Choose it under **All sources** |
| Find an event | Type a word from it, or from its details |
| Read the details | Click the event. The arrow keys go to the next one |
| Sort | Click a heading |
| Copy | The button at the top copies every event shown, the one beside an event only that one |

## What it logs

| Source | Events |
| --- | --- |
| App | Opening the app, a new version, and errors in the code with their stack |
| Graphics | How long the first picture took, step by step, and why the graphics stopped |
| Scene | Every scene that opens, and A/B mixes |
| Tour | Tours that start and end |
| Sound | Sound on, off, waiting or interrupted |
| Performance | Auto fit changing the quality, and moments when the page stood still for a quarter of a second or more |
| ON AIR | Connecting, live, reconnecting and ended |
| Network | A lost connection, and files that did not load |
| Message | The lines that show over the picture for a moment |
| Console | What the browser console was told |

An event that repeats within a minute counts up in place of a new line.

## Good to know

- The log stays in this tab. Nothing is sent anywhere, and it goes when the tab closes.
- It survives a reload, so **Try again** after a graphics failure keeps the reason. A reload keeps the last 300 events, an open page the last 1,000.
- Copied events can contain the address of the page and the name of your browser and graphics card. Read them before you post them.
- Only Chrome and Edge report that the page stood still.
- Changed settings are not events.

## In the code

| File | Purpose |
| --- | --- |
| [Event log](../src/sim/event-log.ts) | The events. `eventLog.add(level, source, message, detail)` adds one from anywhere |
| [Capture](../src/ui/event-capture.ts) | Errors, the console, the network, stalls, and keeping the log over a reload |
| [Watch](../src/ui/event-watch.ts) | Compares the app after each update and logs what changed |
| [Window](../src/ui/event-viewer.ts) and [words](../src/ui/event-words.ts) | The app |
| [Table](../src/ui/row-table.ts) | A sorted list of any records, for other apps too |
