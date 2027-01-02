# Embed a WaterfallMusic instrument

Import the Lit templates from `@waterfallmusic/sdk/elements`. The host owns the
rack, the transport and any audio engine. A panel only renders the supplied
snapshot and reports edits through its callback. You can use the controls in
a silent patch editor.

Use a TypeScript-aware bundler with Lit and the SDK peers installed. The
Constellation surfaces use the Studio wordmark and note helpers. They do
not open the desktop or create a project.

## Show a startup screen

Import `registerMusicOpening` from `@waterfallmusic/sdk/opening` for a small
entry that can load before the instruments. Call it once, then put
`<music-opening></music-opening>` in a container with a height. It fills that
space and leaves the background visible. Remove the element when the host
is ready. The page waits for the first render of the desktop.

The `title` and `artwork` slots replace the name and icon. Text in the
default slot updates the live status. Set `--music-accent` to change the tint.
Use `<music-waveform>` separately for a decorative trace. Its `.peaks`
property takes an array of amplitudes from 0 to 1. Both components work
without an audio context, project or document-level listeners.

For a full-page opening, add the `cover` attribute. Put a decorative image
in `slot="landscape"` behind the waveform and the release name or version
in `slot="caption"`. Keep the loading message in the default slot. The
`failure` attribute stops the animation and leaves room for a retry button.
The host handles the retry. The opening also respects reduced motion.

## Embed the mixer

The Studio `sound-mixer` element reads a boolean `.haptics` property. Pass
`.haptics=${false}` to hide the H channel and its sends. Input labels and
routing stay independent of that choice. The property controls the view.
WaterfallMusic also sets `haptics: false` on its controller host and in its
`FallsAudio` options so a saved preset cannot turn the motors back on.

For a routed strip, pass the full `input` description and an optional short
`summary` alongside its `name`. A name like “Keys + lead” is one name.
The host counts sources from its routes before formatting the summary.

`audioStrips` and `returnStrips` map a channel to what its strip shows. Without
`returnStrips` there are Return A and Return B. An empty map hides them. Give a
strip a `letter` to make it a return and a list of `sends` for its dials. A
send has a setting in `param`, or a `value` and `set`. With `off` a press calls
`enable`. The reason in `blocked` disables the dial. `returnStrips(project)` and
`sendsOf(project, id)` from `@waterfallmusic/sdk/return-strips` build both.

On the WaterfallMusic desktop, **Audio FX** in MIDI Mixer selects the
instrument’s output strip in Audio Mixer. If you embed `midi-channel-mixer`
without an audio mixer, the strip’s effects appear below the instrument
in the MIDI chain.

To show the strip in your own mixer, pass an async `openAudio(channel, uid?)`
callback as the last argument to `DeviceWindows`. The `channel` identifies
the MIDI source. Read its output with `project.destination(channel)`.
When the user adds a strip effect from a MIDI
track, `uid` identifies the new effect. Track effects stay in the MIDI chain.

## Song windows

- `music-history` from `@waterfallmusic/sdk/history-window` takes the desk's `.history` and shows its searchable steps and branches.
- `music-explorer` from `@waterfallmusic/sdk/explorer` takes `.project` and a `.visit(place, uid?)` callback to open a mixer track or device. Host it inside the desk's Studio `tune` and mapping event handlers.

## Two independent instruments

Give each panel a shadow root so its SVG references and styles stay local.
For a LitElement, use `static styles = deviceStyles` and return the panel
from its render method. Plain Lit can use `adoptStyles` once per root.

```ts
import { adoptStyles, nothing, render } from "lit";
import {
	devicePanel,
	deviceStyles,
	type PanelTransport,
	type Rack,
} from "@waterfallmusic/sdk/elements";

function attach(host: HTMLElement, id: string) {
	const root = host.attachShadow({ mode: "open" });
	adoptStyles(root, [deviceStyles]);
	let rack: Rack = {};
	let transport: PanelTransport = {};

	function draw() {
		render(
			devicePanel(
				rack,
				id,
				(next) => {
					rack = next;
					draw();
				},
				transport,
			),
			root,
		);
	}

	draw();
	return {
		read: () => rack,
		display(frame: PanelTransport) {
			transport = frame;
			draw();
		},
		dispose() {
			render(nothing, root);
		},
	};
}

const left = attach(
	document.body.appendChild(document.createElement("div")),
	"foreverfalls",
);
const right = attach(
	document.body.appendChild(document.createElement("div")),
	"foreverfalls",
);
left.display({ running: true, tick: 4.5, tempo: 120 });
```

Turn on the left panel to see its playhead at the supplied position. The
right panel stays stopped. Pass new frames from your own clock. `tick` is
the position in sixteenth notes and `tempo` is beats per minute. A stopped
or disabled panel shows position zero. No playback starts from a display
update. Call `left.dispose()` and `right.dispose()` before dropping the hosts.

- `ids` lists Constellation device IDs. An empty rack displays factory settings
  with power off. `fresh(id)` supplies a complete new slot for an explicit
  initial value. Validate imported snapshots with `readRack` before rendering.
- `devicePanel(rack, id, change, transport?)` passes a new rack to `change`.
  Treat shared, unchanged fields as immutable. Render the accepted snapshot
  after each edit. To connect a modulator and a target, share one rack and
  redraw both panels on each change. Program history belongs to the host.
  When renders are deferred, set `transport.readRack = () => rack` so a second
  control uses the accepted first edit even before the next draw.
  Set `transport.titled` when your own titlebar has the power and the programs.
- `control`, `parameters` and `programs` expose the same field and preset
  templates for a custom layout. They use `deviceStyles`.

## A channel device without the mixer

Use `rackPanel` and `rackStyles` for a channel instrument, MIDI processor,
monitor or audio effect. These are the same controls the mixer uses. This
example hosts Abyssal Engine in a silent editor. Use separate shadow roots
and state for additional instances.

A host with its own power and preset bar can mark the wrapper with
`data-titled` and set `container: device-column / inline-size` on it.
The shared face styles fit the available width. Set `--resting-controls`
to `grid` to inspect inactive banks alongside the modulation keys.

```ts
import { adoptStyles, render } from "lit";
import { rackPanel, rackStyles } from "@waterfallmusic/sdk/elements";
import {
	deviceBank,
	defaultsFor,
	patchFor,
	type Patch,
	type Score,
} from "@waterfallmusic/sdk/processors";

const root = document.body
	.appendChild(document.createElement("div"))
	.attachShadow({ mode: "open" });
adoptStyles(root, [rackStyles]);
const device = deviceBank.get("abyssal")!;
const score: Score = {
	notes: [],
	controls: [],
	channel: 1,
	tempo: 120,
	length: 16,
};
let patch = defaultsFor(device);
function change(values: Patch, expected?: Patch) {
	if (
		expected &&
		Object.entries(expected).some(([key, value]) => patch[key] !== value)
	)
		return;
	patch = patchFor(device, { ...patch, ...values });
	draw();
}
function draw() {
	render(rackPanel(device, score, patch, change), root);
}
draw();
```

To animate a playing editor, pass a fifth argument with `tick` in sixteenth
notes and a `now()` callback that samples the transport during a gesture.
It returns -1 while stopped. Only the host starts a clock or renders audio.

## Guitar controls

`guitarFace` accepts `'Pedal'`, `'Amp'` or `'Cabinet'`. It includes its own
styles and reports a **partial patch**. Merge the changed values before
rendering again. Missing controls use the effect's factory defaults.
A fourth argument of `true` leaves out the power and the programs, for a host
that shows them in a titlebar.

```ts
import { render } from "lit";
import { guitarFace, type Patch } from "@waterfallmusic/sdk/elements";

const host = document.body.appendChild(document.createElement("div"));
const root = host.attachShadow({ mode: "open" });
let amp: Patch = {};
function drawAmp() {
	render(
		guitarFace("Amp", amp, (values) => {
			amp = { ...amp, ...values };
			drawAmp();
		}),
		root,
	);
}
drawAmp();
```

## One Wave

Register the element once per window. Give each editor a patch and a callback.
The editor draws its own waveform. The host decides when to play or save the
patch. This example opens a silent editor in a container named `root`.

```ts
import {
	registerOneWave,
	type OneWavePanel,
} from "@waterfallmusic/sdk/elements";
import { initialWave } from "@waterfallmusic/sdk/processors";

registerOneWave();
const editor = document.createElement("music-one-wave") as OneWavePanel;
let current = { ...initialWave };
editor.patch = current;
editor.change = (values) => {
	current = { ...current, ...values };
	editor.patch = current;
};
root.append(editor);
```

Changing the patch replaces the displayed values. Removing the element ends
its current gesture. Program selection and reset belong to the host.

Choosing a tone updates its root note and clears fine calibration in the same
edit. Loading a saved patch keeps its tuning. Score bends use semitones.
The stored `bendRange` applies only to normalized pitch input on the Reader.

Set `editor.tempo` to the current project BPM to show **Fit to tempo** and
synced times in seconds. In Sample and Loop modes, **Source BPM** converts
the speed of a recording into the trim’s beat count. It changes only
`warpBeats`. An editor without a clock shows synced lengths in beats.

During song playback the white line follows the newest sounding key in
the recording. The two lines on the Warp graph show its position in the
trim and in the stretched output. A ping-pong loop sends them back together.
In Wavetable mode the line ends when the oscillator takes over.

## Orb, slider, numbers and keys

The transport bar is made of nine elements. None of them knows a song, so any
panel can use them. Each takes properties and sends events. The owner keeps
the value.

```ts
import { html } from "lit";
import { mark } from "@waterfallmusic/sdk/pen-marks";
import "@waterfallmusic/sdk/drag-number";
import "@waterfallmusic/sdk/soft-key";

const panel = (cutoff: number, set: (value: number) => void) => html`
	<soft-key .label=${"Reset"} @click=${() => set(1000)}>${mark("rewind")}</soft-key>
	<drag-number
		.label=${"Cutoff"}
		.unit=${"Hz"}
		.min=${20}
		.max=${8000}
		.reset=${1000}
		.value=${cutoff}
		@number-input=${(e: CustomEvent<number>) => set(e.detail)}
	></drag-number>
`;
```

| Element             | What it is                                                                                                                                                                                                                                                      |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `water-orb`         | A button in a ball of water for anything that is on or off. Sends `orb-toggle`                                                                                                                                                                                  |
| `song-slider`       | The A/B fader with `bars` and `beats` on its slot. Sends `scrub` while the hand moves it and `seek` when it lets go. With a `loop` it has two marks for the part that repeats and sends `loop-change`                                                           |
| `slide-digits`      | A running number, such as a clock or a counter                                                                                                                                                                                                                  |
| `drag-number`       | A number to drag, type, step or reset. Sends `number-input` for each new number and `number-change` once for each edit                                                                                                                                          |
| `stream-fader`      | A fader with a `twin-meter` in its groove. Sends `fader-input` and `fader-change`                                                                                                                                                                               |
| `program-bar`       | Preset picker, arrows and bank actions. LFO Studio, Octopus and Sens0R pair it with a `soft-key` for power in the window titlebar.                                                                                                                              |
| `music-rack-mount`  | A rack unit with ears, handles and a Waterfall Co nameplate. `title` is the slot for the name. `--rack-plate`, `--rack-rule` and `--rack-ink` color it, and `--rack-case`, `--rack-face`, `--rack-ear` and the other names in its file make it another material |
| `music-signal-rack` | The rack mount as the case of a 1980s terminal. The Studio panel of signal controls inside it shows its green screen. Octopus uses it                                                                                                                           |
| `soft-key`          | An icon key. Sends a plain `click`. `pressed` is for a key that stays on, `busy` for one that waits, `opens` for one with a popover                                                                                                                             |
| `still-glass`       | Frosted glass over the picture behind the page                                                                                                                                                                                                                  |
| `column-stack`      | Devices in one column, in signal order                                                                                                                                                                                                                          |
| `orb-bar`           | The layout of the bar, with a slot for each part. What does not fit moves into a panel                                                                                                                                                                          |

`level`, `pulse`, `levels`, `position` and the `value` of `slide-digits`
may be set on every frame. They move or fade what is there and lay nothing out.
Use `number-change` for an edit that is costly, as a new tempo is.

Size and color them with CSS variables. The comment above each class lists them.

## Routing and undo

WaterfallMusic mounts this same panel for every Constellation
device. In a separate host, supply the MIDI channel in the slot. Set
`channel` to zero for the internal clock or choose 1 through 16. Assign a
Cascade Eight MIDI trigger by setting its channel and `patch.noteSource`
to 1. The editor preserves that routing, including on program recall and undo.
The optional `alert` string lets a mixer describe a muted signal path.
Return your mixer's name for a strip from `stripName(id)` to show it in the
Input menu. The menu shows the strip IDs by default.

## Drop-downs

`<music-dropdown>` from `@waterfallmusic/sdk/dropdown` is a compact list for
narrow strips. Its rows can carry a live level. It keeps no choice of its own.

```ts
import type { MusicDropdown } from "@waterfallmusic/sdk/dropdown";
import "@waterfallmusic/sdk/dropdown";

const list = document.createElement("music-dropdown") as MusicDropdown;
Object.assign(list, { label: "Channel 2 From", text: "Drums", value: "1" });
list.rows = () => [
	{ id: "", label: "No Input" },
	{ id: "1", group: "Channels", label: "1-Drums", level: () => [0.7] },
	{ id: "3", group: "Channels", label: "3-Bass", blocked: "Makes a loop" },
];
list.addEventListener("drop-choose", (event) => {
	const id = (event as CustomEvent<string>).detail;
	list.value = id;
	list.text = id === "1" ? "Drums" : "No Input";
});
document.body.append(list);
```

`rows` runs only while the list is open. A line parts one `group` from the next.
`level` returns one or two values from 0 to 1 and is read at most 25 times a
second. Leave it out, or return undefined, when there is nothing to measure. A
`blocked` row stays in the list, cannot be chosen and gives its reason as a
tooltip and to screen readers. Use `true` when no reason is needed. Set `on` for a row that is connected besides
`value`. It gets a × and choosing it sends its id, so the host can unplug it.
`more` shows how many of those there are.

The list keeps clear of a `music-dock` and becomes a sheet on a phone. Colours
follow `--drop-ink`, `--drop-field`, `--drop-field-over`, `--drop-line`,
`--drop-lit`, `--drop-focus`, `--drop-menu`, `--drop-menu-ink`, `--drop-rule`,
`--drop-cursor-ink` and `--drop-level`.

### A setting with choices

Every list in a Music panel comes from `@waterfallmusic/sdk/choice`. Do not
write a `<select>` in a panel. `choiceMenu` takes a dial as it is:

```ts
import { html, render } from "lit";
import { choiceMenu } from "@waterfallmusic/sdk/choice";
import "@waterfallmusic/sdk/dropdown";

const wave = { label: "Wave", choices: ["Sine", "Saw"], setting: "wave" };
const host = document.body.appendChild(document.createElement("div"));
function draw(value: number) {
	render(choiceMenu(html, wave, value, draw), host);
}
draw(0);
```

Choices count up from `min` in steps of `step`, and `reserved` values are left
out. `placeholder` shows while the value is none of them. Use `rowMenu` with
rows for groups, blocked rows or ids that are not numbers, and `keptMenu` for a
list that only a button reads.

These lists set `fit`, which lays the field out like a native select: the
panel's own CSS gives the element its width, border, padding, font and colours,
and it is as wide as its longest label. The open list keeps the shared look.
`--drop-focus` colours the focus ring and `--drop-arrow: 0px` removes the
arrow. The arrow keys on the closed field step through the choices. Enter,
Space or Alt with Down opens the list. `disabled`, a `fieldset` and a `label` work as they do for a native
select.

The host passes its own `html`, so a device bank still loads without Lit. A
host that has not registered `music-dropdown` gets a native select. Style both
with `:is(select, music-dropdown)`.

`<music-route-menu>` from `@waterfallmusic/sdk/route-menu` puts a caption above
one of these. With `points` and a current `point`, a second list below it says
where the source is tapped. It sends `route-choose` with a `RouteChoice`. Its
`point` is set only when the tap alone changes. The host owns the routes.

## Keys

`<music-key>` from `@waterfallmusic/sdk/key` is the push button of the device
panels. It takes the place of a native button in the layout of the panel, and the
panel sizes and colours it. It fires a plain `click` and keeps no state. Draw it
with `keyButton` from `@waterfallmusic/sdk/choice`:

```ts
import { html, render } from "lit";
import { keyButton } from "@waterfallmusic/sdk/choice";
import "@waterfallmusic/sdk/key";

const place = document.body.appendChild(document.createElement("div"));
function show(held: boolean) {
	const key = { label: "Hold the scene", hint: "Keep this one", pressed: held };
	render(
		keyButton(html, key, "Hold", () => show(!held)),
		place,
	);
}
show(false);
```

`label` is the accessible name and `hint` the tooltip. Leave out `pressed` for a
key that only acts. `"mixed"` is partly on. `current` marks the one that plays in
a row of keys. `data` writes the panel's own `data-*` attributes, and `keydown`
hears keys such as the arrows. `disabled`, a `fieldset` and a `label` work as they
do for a native button.

A host that has not registered `music-key` gets a native button. Style both with
`:is(button, music-key)`, also with `[aria-pressed]`, `[aria-current]`, `:hover`
and `:disabled`. The keyboard is on the button inside, so name the ring as
`:is(button:focus-visible, music-key[data-ring])` and a held key as
`:is(:active, [data-down])`. Without a rule the ring follows `--drop-focus`.

Leave the cells of a step grid and anything that is painted by dragging as native
buttons.

## Illustrated menus

`illustratedChoice` and `illustratedMenu` share the Studio picker. Music
registers `@waterfallsim/studio/ui/face-picker` when it mounts the workstation.
A browser host can import that module once with the Studio CSS loader to
enable the same diagrams, keyboard controls and popovers. Without it, a
native select commits the same choice IDs. Browsing never changes a patch.

For a single small diagram and its label, pass `compact: true` to
`illustratedMenu`. The picker sizes the list to the widest choice and the
button, then aligns their edges. Use the standard layout for a second
sample or a preview pane. Numeric illustrated dials use the compact layout.

For a numeric dial, import `illustratedDial` from `@waterfallmusic/sdk/elements`.
Pass the complete, immutable choice list in the instrument's original order.
Keep the existing selector as a fallback for unregistered hosts and lists
without a full set of pictures.

```ts
import { html } from "lit";
import { illustratedDial } from "@waterfallmusic/sdk/elements";
import { choiceMenu } from "@waterfallmusic/sdk/choice";

const field = {
	key: "filter",
	label: "Filter",
	choices: ["Low pass", "Band pass", "High pass"],
};
const draw = (value: number, change: (value: number) => void) =>
	illustratedDial(field, value, change) ??
	choiceMenu(html, field, value, change);
```

`choiceMenu` comes from `@waterfallmusic/sdk/choice`. The picture
menu uses the dial's minimum and step to recover numeric codes, with defaults
of 0 and 1. Share immutable options across renders. Supply the current value
and edit callback on every render. For sparse codes use `illustratedMenu`
with explicit IDs. Keep disabled options and action menus on their existing
controls.
