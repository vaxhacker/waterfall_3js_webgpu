# Event Viewer

For a scene or audio problem, leave the tab open and choose **Export debug**. It downloads the same local JSON as **Performance → Monitor → Download trace**. It includes up to 50 steps leading to the current edit, device order, source levels, active audio decks, recent transitions, speaker delay status and up to 100 event summaries. The report skips text from the console, error details, custom labels, files and recorded audio. Use **Copy this event** separately to include a specific error after reviewing it.

**Apps → Event Viewer** lists what the app did in this tab, what went wrong and when. The newest event is on top. It is dressed as the Event Viewer of Windows NT 4.0. The title bar follows your theme, and **Windows NT 4.0** is one of them.

| To | Do this |
| --- | --- |
| Hide a level | Click its count at the top left |
| See one part of the app | Choose it under **All sources**. Every category is always there |
| See your achievements | Choose **Achievements** under **All sources**. It lists everything you have unlocked, also on earlier visits |
| Find an event | Type a word from it, or from its details |
| Read the details | Click the event. The arrow keys go to the next one |
| Sort | Click a heading |
| Resize the window | Drag its bottom right corner. Double-click the corner for the usual size |
| Read it from a prompt | `events()` in [WaterfallScript](WATERFALLSCRIPT.md) |
| Copy | The button at the top copies every event shown, the one beside an event only that one |

## What it logs

| Source | Events |
| --- | --- |
| App | Opening the app, a new version, errors in the code with their stack, apps that did not load, and a browser that saves nothing |
| Graphics | How long the first picture took, step by step, why the graphics stopped, and a sky view or Scene window that stopped |
| Scene | Every scene that opens, and A/B mixes |
| Tour | Tours that start and end |
| Sound | Sound on, off, waiting or interrupted, a microphone, tab or file that did not connect, a tape effect that stopped, a part of the sound that failed, sound that broke down and was started again, sound lost because the computer was too busy, and an output that was lost or came back |
| Capture | Videos, animations, photos and replays that are ready, and why one failed |
| Sharing | Something shared that could not be opened |
| Achievements | Each one you unlock, with what it was for, and starting over |
| Performance | Auto fit changing the quality, landscapes built without the helper, and moments when the page stood still for a quarter of a second or more |
| ON AIR | Connecting, live, reconnecting and ended |
| Network | A lost connection, and files that did not load |
| Message | The lines that show over the picture for a moment |
| Console | What the browser console was told |

An event that repeats within a minute counts up in place of a new line, also when others came between. It moves to the newest place and keeps each different detail.

## Good to know

- The log stays in this tab. Nothing is sent anywhere, and it goes when the tab closes.
- It survives a reload, so **Try again** after a graphics failure keeps the reason. A reload keeps the last 300 events, an open page the last 1,000.
- Copied events can contain the address of the page and the name of your browser and graphics card. Read them before you post them.
- Only Chrome and Edge report that the page stood still. Time in the background or asleep does not count.
- Changed settings are not events.

## Log an event

Make a logger for your part of the app, then say what happened. This is all it takes, from any file:

```ts
import { logger } from '../sim/event-log'

const log = logger('Sound')

log.info('Sound on')
log.warn('The system interrupted the sound')
log.error('The sound engine stopped', error)
```

| Level | Use it when |
| --- | --- |
| `error` | Something failed: it stopped, or did not do what was asked |
| `warn` | It goes on, but worse than it should: slower, or without a part |
| `info` | Something worth knowing later happened as it should |

The second argument is optional and can be anything that helps to find the cause. An error becomes its stack.

**You can count on this**

- Logging never throws, waits or changes the app. It works before the app has started and after the graphics have failed.
- The event is in `eventLog.events` as soon as the call returns, and is never altered afterwards.
- Nothing leaves the page.

**The log counts on this**

- One event for one thing that happened, not one for every frame.
- The message is one plain sentence that stays the same each time, so repeats can be counted. Put numbers, names and addresses in the second argument.
- No keys, passwords or contents of someone's files. People copy the log and post it.
- Leave out clicks, changed settings, and anything the person cancelled. A fallback that nobody would notice is not worth a line either.

**A new source** is one more name in `sources` in [event-log.ts](../packages/waterfall-core/src/sim/event-log.ts). The type check refuses any other name. The window lists it by itself.

**Do not log twice.** Errors that nobody catches, everything told to the console, and the lines over the picture are logged already. So are changes that [the watch](../packages/waterfall-core/src/ui/event-watch.ts) compares. A line over the picture that says the same, or only answers a click, gets `null` as its level: `this.hint(tour.name, null)`.

### Read the log

```ts
import { eventLog } from '../sim/event-log'

eventLog.addEventListener('change', () => show(eventLog.events))
```

`events` is oldest first. Each has an `id`, `level`, `source`, `message`, `detail`, `at`, and for one that repeated, `count` and `since`. `change` carries no event, so read the list. An event that a listener logs is kept, but fires no second `change`.

`eventLog.add({ level, source, message, detail, at })` is the call underneath, for a level that is only known at run time. `clear`, `save` and `restore` empty the log and carry it over a reload.

## In the code

| File | Purpose |
| --- | --- |
| [Event log](../packages/waterfall-core/src/sim/event-log.ts) | The interface above, and the events |
| [Capture](../packages/waterfall-core/src/ui/event-capture.ts) | Errors, the console, the network, stalls, and keeping the log over a reload |
| [Watch](../packages/waterfall-core/src/ui/event-watch.ts) | Compares the app after each update and logs what changed |
| [Window](../packages/waterfall-core/src/ui/event-viewer.ts) and [words](../packages/waterfall-core/src/ui/event-words.ts) | The app |
| [Table](../packages/waterfall-core/src/ui/row-table.ts) | A sorted list of any records, for other apps too |
