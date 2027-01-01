# Styling WaterfallSim

**The wardrobe** · *We took in the mixer by twelve pixels. It can finally sit down on a phone.*

[![Mixer with the Falls instrument open over Hidden Sanctuary](../../../../../docs/postcards/mixer.webp)](../../../../../docs/postcards/mixer.webp)

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Mixer · full size](../../../../../docs/postcards/mixer.webp)

Start at the component that owns the shadow root. When changing a shared rule, compare a standalone window, its embedded face and a narrow view.

[WORKSTATIONS-30.md](../../../../../docs/reviews/WORKSTATIONS-30.md) · [window-controller.ts](../window-controller.ts)

## One window, two faceplates

| **Field Recorder** | **Microphones** |
| --- | --- |
| [![The Field Recorder and its recording controls over Multnomah Falls](../../../../../docs/postcards/field.webp)](../../../../../docs/postcards/field.webp) | [![The microphone desk in Field Recorder over Multnomah Falls](../../../../../docs/postcards/mics.webp)](../../../../../docs/postcards/mics.webp) |

The [esbuild plugin](../../../../../build/styles.mjs) exports a pair of Lit styles for each CSS import. The first supplies shared cursors and the ordinary focus reset. The second contains the local rules. Lit keeps one copy of each sheet in a shadow root and reuses it across instances. The web, standalone and browser-test bundles use the same loader.

| Responsibility | Start here |
| --- | --- |
| Layout of the main app | [Shell composition](../style.ts), [stage](stage.css), [toolbar](toolbar.css), [transport](transport.css), [overlays](overlays.css) and [layout breakpoints](layout.css) |
| Control defaults, type and keyboard focus | [Control styles](../control-styles.ts), [base](base.css), [focus](focus.css), [simple keys](key-focus.css) and [grouped choices](choice-group.css) |
| Window surfaces and placement | [Foundation](../foundation.ts), [glass](glass.css), [window](studio-window.css) and [instrument layouts](instrument-windows.css) |
| Shared pieces | [Actions](action.css), [dialogs](dialog.css), [tool faces](tool-face.css), [the slot and cap of a fader](fader.css), [preset menus](preset-picker.css), [route lists](route-list.css), [pick lists](pick-list.css), [sharing forms](sharing-form.css) [choices side by side](segments.css), [follow action](follow-action.css), [transition and its length](transition-fields.css), [disclosures](settings-details.css), [sliding light](switch.css), [switch in the place of a dial](dial-switch.css), [native fields](desk-field.css) and [dials that nothing plays](idle-dials.css) |
| Settings in any window | [Settings groups](settings.css), [slider](slider.css) and [select](select.css) |
| Field recorder | [Case and tape controls](field-recorder.css), [microphones](field-mic-desk.css) and [waterfall](field-stand-map.css) |
| Explorer | [Explorer](settings-explorer.css), [folders](settings-folders.css), [tree](tree-view.css), [value and marks in a row](setting-brief.css), [breadcrumb](crumb-trail.css), [column splitter](column-splitter.css), [setting row](setting-row.css), [setting details](setting-about.css) and [its marks](setting-marks.css), [search box](search-field.css), and tag [chips](tag-chips.css), [editor](tag-editor.css), [manager](tag-manager.css) and [shelf](tag-shelf.css) |
| History | [Window](history-browser.css), [timeline](step-timeline.css), [sheet](step-sheet.css), [details](step-details.css) and [sessions](session-list.css) |
| Achievements | [Browser](achievements-browser.css), [unlock toasts](achievement-toasts.css), [toast stack](toast-stack.css), [card](achievement-card.css), [pixel icon](pixel-icon.css), [record list](record-list.css), [notebook](divider-notebook.css), [bent title](warp-title.css), [small waterfall](falls-banner.css), [beaker](water-beaker.css), [check box](clip-art-checkbox.css), [foreman](clip-art-foreman.css), [ink of both](ink.css), [brush lettering](brush-lettering.css), [yellow note](desk-note.css), [Warp colors](warp.css) |
| WaterfallScript | [Window](script-listener.css), [terminal tabs](movable-tabs.css), [appearance](command-appearance.css), [prompt](command-prompt.css), [answers](command-log.css), [answers with controls](script-answer.css), [wave of an LFO](lfo-wave.css) and [ASCII picture](ascii-picture.css) |
| Event Viewer | [Window](event-viewer.css) and the [table](row-table.css) it shares with any list of records |
| Ratings in the scene library and the Apps menu | [Rows of a scene or an app](rating-rows.css), [stars](star-rating.css) and [export](ratings-export.css) |
| Titles of tours | [Fields](tour-intro.css) in the Tour Editor, [samples](title-sample.css) and the [canvas over the scene](title-overlay.css). The styles are [drawn](../titles/styles.ts), not styled |
| Growroom | [Panel](growroom.css), [picture](growroom-view.css), [drawn layers](growroom-layer.css), [potting bench](potting-bench.css) and the [things on it](growroom-prop.css) |
| OPIUM | [Panel](opium.css), [picture](opium-picture.css) and [life strip](poppy-life.css) |
| FRONDZ | [Panel](frondz.css), [row of kinds](palm-horizon.css) and [fronds in the wind](wind-fronds.css) |
| WF-33 | [Panel](wf33.css) and the [field with its stick](vector-field.css) |
| Hydrodynamics | [Panel](hydro.css), [chart](flow-chart.css), [water](flow-water.css), [whirlpool](whirl-dial.css), [stream](stream-arrow.css) and [cut through the funnel](funnel-section.css) |
| OPEN WIDE | [Panel](open-wide.css), [patient and handles](patient-view.css), [tooth chart](tooth-chart.css), [film](bone-film.css), [lamps](gaze-lamps.css) and [fan of shades](shade-guide.css) |
| SHROOMZ | [Panel](../instruments/shroomz/shroomz.css), [inspection controls](shroom-glass.css) and [row of kinds](shroom-row.css) |
| FATHOMZ | [Panel](../instruments/fathomz/fathomz.css) and [stamp](sea-stamp.css) |
| Mr. BOILS | [Panel](../instruments/mudd/mudd.css), [basin](mud-glass.css) and the [button](boil-button.css) |
| TOASTER | [Embedded switcher](video-transition.css) and [scene effects](video-effects.css) |
| MOSS | [Panel](pelt.css), [close view](moss-glass.css), [stones](stone-picker.css), [ring](arc-slider.css) and [diamond](balance-pad.css) |
| TOXIC | [Panel](../instruments/toxic/toxic.css), [outfall](outfall-glass.css), [tube](sight-tube.css) with its [sample](tube-sample.css), [meters](panel-meter.css) and [pulse strip](pulse-strip.css) |
| HUSH | [Panel](hush.css), [deer up close](deer-portrait.css), [map](bank-map.css) and [its deer](deer-map.css), [the deer in both](deer-glass.css), [choices with pictures](picture-choice.css) and [ready-made looks](look-pill.css) |
| OLD GROWTH | [Panel](old-growth.css), [tree to scale](tree-scale.css), [foot before its picture](foot-drawing.css), [trees in the fog](far-trees.css) and [tall lettering](tall-type.css) |
| Apps menu | [Menu](instrument-menu.css), [caption](app-caption.css), [picture of the app](app-preview.css), [Start here](app-shortcuts.css), [folders](app-folders.css) and [category and order keys](choice-keys.css) |
| TINSEL | [Panel](tinsel.css), [slider over a list of numbers](step-slider.css) and [trees on the map](tree-map.css). The map, the choices and the looks are those of HUSH |
| PUREMOODS | [Sky](puremoods.css) and the [moods dial](mood-dial.css) |
| Scene library | [Layout](library.css), [cards](cards.css), [preview](preview.css) and [breakpoints](library-layout.css) |
| Macros panel | [Layout](scene-macros.css), [wallpapers](panel-surface.css), [knobs and faders](control-face.css), labels, [a slider that wears them](dressed-slider.css), [samples](look-sample.css) and [the picker](macro-look-picker.css) |

## Add a settings panel

Extend `SettingsPanel`. Compose styles in order of increasing specificity of purpose. The base class supplies the foundation, settings fields and pin buttons.

```ts
import { html } from 'lit'
import { SettingsPanel } from './fields'
import './preset-picker'
import './settings-details'
import controlStack from './styles/control-stack.css'

const currents = { Gentle: { flow: 3 }, Swift: { flow: 12 } }

class CurrentControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack]

  protected override render() {
    return html`<preset-picker subject="current" .recipes=${currents} .settings=${this.settings}>
      </preset-picker>
      <settings-details heading="Flow" open>${this.sliders('flow', 'chop')}</settings-details>`
  }
}
customElements.define('current-controls', CurrentControls)
```

- [ToastStack](../toast-stack.ts) queues messages in a polite live region. Import the module and place `<toast-stack>` where the messages should appear. Call `stack.show({ id: 'save', content: 'Saved' })` with text, a DOM node or a Lit template. The same id replaces its message. Add `openLabel` to make the content a button that emits `open-toast` with the id in `event.detail`. Use `dismiss(id)` or `clear()` to remove messages. Set `held` to hide the queue, `limit` for the number visible and `--toast-time` for the lifetime (default 8s).
- [PresetPicker](../preset-picker.ts) accepts a named patch map or a list of `{ name, patch, description }` entries. `base` supplies defaults. `preserve` lists settings to keep at their current values, such as nozzle position or volume. Browsing previews the edit and Escape cancels. Only Apply emits a composed `tune` event with the resulting patch, then `recipe-applied` with the name. Preserved keys stay out of the patch entirely. Keep any scoped reset visibly separate.
- [SettingsDetails](../settings-details.ts) slots controls into native disclosures. The panel still owns the controls and receives their events. For a tool that also runs inside [StudioWindow](../studio-window.ts), extend [ToolControls](../tool-face.ts) and wrap the fields in `<tool-face>` as in [Pour](../pour.ts). `bank` holds the controls that stand under the dials, or beside them where the window is wide enough for a third column. The window owns positioning, scrolling, folding and closing.
- [RouteList](../route-list.ts) shows LFO connections by default. Set `sidechain` for audio connections and pass `amounts` to display signed percentages. SC sockets show the destination’s shared editor. Explicit matrix links emit `open-input`. A source emits `map-sidechain` to arm the next control click. A–D control the LFO assignments. [RouteAmount](../route-amount.ts) and [RouteRange](../route-range.ts) handle signed amounts and endpoints in both editors.
- Keep the black case, LCD, keys and source menus consistent across desktop themes. Share [panel](route-panel.css), [display](route-display.css) and [picker](route-picker.css) styles. Instruments can size the A–D and SC buttons to fit. Use the same SC controls on the destination and in the matrix. Check both editors with range expanded, including the narrow layout and forced colors.

## Choose the smallest style set that fits

- A plain `LitElement` with native fields can use `static override styles = [...controlStyles, local]`. Paint a keyboard cue on the actual field, as [stars](star-rating.css) do on the focused radio's label. Use `keyStyles` for simple buttons that can take an accent fill and underline. Keep pressed and focused states distinguishable. Leave system outlines intact in forced colors.
- Windows and dialogs use `...foundation` for glass, headings and workstation decoration. A subclass can extend `...super.styles`. Share a sheet between components by importing it into both shadow roots.
- Keep a sheet owned by one new instrument beside its view. [SHROOMZ](../instruments/shroomz/shroomz.ts) imports [its face](../instruments/shroomz/shroomz.css) when the instrument bundle loads. Keep shared controls and frame rules in this directory.
- [StudioWindow](../studio-window.ts) owns the position, title, content slot, scrolling and fold. Set `windowLayout` in the [app definition](../app-definition.ts) to `illustrated` for a picture that fills the window, `side` to keep the falls in sight, or `flush` for an edge-to-edge faceplate. For the same layout as [SHROOMZ](../shroomz-app.ts), set `--window-width` and `--window-preferred-height` in [instrument layouts](instrument-windows.css). [WindowSize](../window-size.ts) overrides the defaults for a saved size. The opaque flag controls compositing independently.
- Use container queries for the arrangement inside a resizable panel. Try a narrow panel on a wide screen. Use viewport queries for the outer placement and media queries for pointer and display preferences.

### Customize a slider

Set the property on the panel for all its sliders or on an individual field for one exception. [Mr. BOILS](../instruments/mudd/mudd.css) has a thicker track for temperature.

```css
:host {
  --slider-track-height: 6px;
  --slider-thumb-width: 16px;
  --slider-thumb-height: 16px;
}
.heat flow-slider { --slider-track-height: 10px; }
```

[FlowSlider](slider.css) resolves dimensions on its native input. The range parts share these values and the WebKit thumb is centered on the track. Optional `--slider-thumb-shadow`, `--slider-thumb-border` and `--slider-thumb-hover` customize the finish where supported. Unset properties fall back to the existing desktop and instrument settings. A [panel surface](panel-looks.css) starts its own palette. Keep changing fill and rotation values on the control that draws them.

Use [FlowAction](../action.ts) for labeled toolbar icons. The component owns the native button, its pressed state, accessible description and help text. The parent supplies the action.

## Reuse the terminal controls

[MovableTabs](../movable-tabs.ts) is a Lit element with a single default slot. The owner supplies `tabs` (each with an ID and label), `selected` and `edge`. The element emits `tabs-request` for a change. Handle that event on the element to keep the request separate from any other tab controls in the slotted content. [TabGroup](../tab-group.ts) is an optional data model for adding, moving, selecting, closing and reopening tabs. An owner can keep it when its view is unmounted.

```ts
import './movable-tabs'
import { TabGroup, type TabRequest } from './tab-group'

// In a LitElement. Put any view in the slot.
private readonly pages = new TabGroup(n => ({ id: String(n), label: `Page ${n}` }), 6)

protected override render() {
  const pages = this.pages
  return html`<movable-tabs closable label="Pages" add-label="New page"
    .tabs=${pages.items} .selected=${pages.selected.id} .edge=${pages.edge} .full=${!pages.canAdd}
    @tabs-request=${(event: CustomEvent<TabRequest>) => {
      if (event.target !== event.currentTarget) return
      pages.apply(event.detail)
      this.requestUpdate()
    }}>
    <p>${pages.selected.label}</p>
  </movable-tabs>`
}
```

Set `add-label` to put **+** on each tab and `closable` to add **−** and the Delete shortcut. Both requests include the tab ID. Add inserts to the right and close targets the named tab. Place extra controls in `slot="tools"` to keep them visible beside the docking arrow. Omit both to keep a predefined set of tabs. Style `::part(bar)`, `::part(tab)`, `::part(add)`, `::part(close)` or `::part(panel)` from outside the shadow root. Give the host an available height and the slotted page its own overflow rules. The bar stays outside that scroll area. Set `--tabs-accent`, `--tabs-background`, `--tabs-selected`, `--tabs-line` and `--tabs-hover` on the element to match the surrounding window.

[CommandPrompt](../command-prompt.ts) takes the current value, earlier inputs and completion callbacks. Save `capture()` before switching histories and use `restore(value, position)` to recover the selection and any unsent line underneath a recalled command. Restoring never submits a command. [CommandLog](../command-log.ts) takes immutable entries. The optional `draw` callback renders a group of lines carrying any application-specific `shown` data. Plain text and clickable examples work on their own. Both elements inherit the font and foreground. The prompt shares the transcript background. Set `--command-accent` for the prompt and caret, `--command-on-accent` for the character under the caret and `--command-soft` for suggestions. Neither element imports the interpreter.

[CommandAppearance](../command-appearance.ts) takes an array of `{ name, background, accent }` swatches in `schemes`, a selected `scheme` and a numeric `opacity` percentage. Handle `appearance-change` to apply `{ scheme, opacity }` to the desired surface. Reset selects the first scheme at 100%. Listen for `appearance-done` to close the editor.

[WaterfallScriptListener](../script-listener.ts) connects those elements to the simulator. Each instance starts with an independent set of terminals. To retain state across a window close, keep a `ScriptSession` object (`{}` initially) in the owner and set `.session` on the replacement listener before mounting. Previews always use private state.


## Reuse the pieces of Explorer

[Explorer](../settings-explorer.ts) only arranges these. Each takes properties, reports events and stores nothing. [explorer-place](../explorer-place.ts) remembers the folder, the open branches and the widths.

- [TreeView](../tree-view.ts) knows no settings. Give it `nodes`, the `expanded` ids and a slot named after each open node that has a body. By default a click opens a node. With `picks` a click chooses it instead, for content that shows elsewhere, and only the arrow opens it. `detail` draws the end of a row. Long trees are built as they scroll. It owns the arrow keys, Home, End, `*` and typing a name, but only while a row has focus.
- [SearchField](../search-field.ts), [TagChips](../tag-chips.ts), [TagEditor](../tag-editor.ts) and [TagManager](../tag-manager.ts) work with plain text. [TagFilters](../tag-filters.ts) counts scenes unless you set `noun`. [TagShelf](../tag-shelf.ts) puts the filter and the manager together.
- [SettingRow](../setting-row.ts) is the usual control with its path, tags and change. [SettingList](../setting-list.ts) builds long lists of them as they scroll. [SettingFolder](../setting-folder.ts) is the controls of one folder. [SettingsFolders](../settings-folders.ts) adds those of the folders inside it, each under a heading.
- [RowTable](../row-table.ts) is a table of any records, sorted by a click on a heading, with one row selected. Give it `columns` that read a row. Each cell has its column's id as a `part` to style from outside.
- [CrumbTrail](../crumb-trail.ts) is a path of buttons and [ColumnSplitter](../column-splitter.ts) a line to drag or move with the arrow keys. Neither knows about settings, and the owner keeps the width.
- [SizeGrip](../size-grip.ts) is the corner to resize a window by. Only a window that shows one can be resized. The [window](../window-size.ts) keeps the size.
- [MatchList](../match-list.ts) shows what fits a word being typed, in columns or in a row for fingers. The field keeps the keyboard and moves `at`. [CommandPrompt](../command-prompt.ts) has one, and its owner supplies `complete`, which [completion](../completion.ts) makes from any list of words. The owner also supplies `closers`, which the prompt shows faintly after the text, and `pair`, the two letters to color at the caret. For WaterfallScript both are in [script-prompt](../script-prompt.ts).
- [KeepInView](../keep-in-view.ts) holds one part of a scrolled area in sight while either changes size. Someone who has scrolled away to read is left alone.
- [SettingBrief](../setting-brief.ts) is a value with its marks in one line. It reads a [SettingFeed](../setting-feed.ts), so a value that moves every frame updates that row and not the tree. [ExplorerTree](../explorer-nodes.ts) makes the rows.
- [ControlMarks](../control-marks.ts) lets a view draw its own buttons beside every pin inside it, however deep. Without one, panels look as they always did.
- [SettingJump](../setting-jump.ts) opens a setting in its own window, as a button with the window's name, a small icon for a row, or a path. Give it a `field`. [setting-place](../setting-place.ts) knows the window for every setting, and `jumpTo` goes there from anywhere else.
- [SettingSpotlight](../setting-spotlight.ts) rings any element with `spotlight(element)`. It follows the element, takes no focus or pointer, and leaves by itself. [revealSetting](../reveal.ts) calls it, so every jump ends with a ring.
- [SettingFrame](../setting-frame.ts) is a still box on the control of its `field`, for a view that describes that setting somewhere else. Put it in the positioned element that holds the controls. It stays until `field` changes.
- [JumpLine](../jump-line.ts) puts jumps in order. A later jump wins: a slow one still loading gives up its focus and ring. After anything slow in a jump, check `overtaken(this)` first.
- [KeepFocus](../keep-focus.ts) is for any panel whose controls come and go. If the one in use is removed, disabled or hidden, it calls you to put the keyboard somewhere that stays, so the next arrow key does not load another scene.
- [SceneFolder.folders](../scene-folders.ts) holds the content of every folder of the scene. Add a control there.
- [MixControls](../mix-controls.ts) is the A/B folder. It arranges the same [scene](../mix-scene.ts), [fader](../mix-fader.ts), [buttons](../mix-transport.ts), [loop](../mix-loop.ts) and [blend](../mix-blend.ts) as the [A/B panel](../crossfader.ts). Each is a [MixPart](../mix-part.ts) that edits the open `Crossfader` and lists what it draws in `reads`. Call `refreshMix()` after changing the mix. Parts in sight draw again if what they read is different.
- [VideoTransitionPicker](../video-transition.ts) gives the A/B mix and tour cues the same transition editor. [Video controls](../video-transport.ts) keep timing and transport on the A/B rail.

## Dress a panel

The Macros panel is built from pieces that know nothing about macros. All of them are drawn with CSS and SVG. Use one alone or all together.

```ts
import './panel-surface'
import './program-bar'

html`<panel-surface .kind=${'Champagne'}>
  <program-bar slot="bar" label="Preset" .options=${presets}></program-bar>
  ${this.slider('flow', 'Discharge', undefined, false, undefined,
    { control: 'Machined knob', label: 'Masking tape', wall: 'Champagne', inlaid: true, seed: 'my-panel/flow' })}
</panel-surface>`
```

- [PanelSurface](../panel-surface.ts) paints a wallpaper behind whatever you put inside. It hands readable colors down as `--panel-ink`, `--panel-key`, `--panel-slot` and `--panel-lamp`. The list at the top of [panel-looks.css](panel-looks.css) explains each one. What you put in its `bar` slot keeps the theme of the window as well, so a list or a menu that opens from there is the ordinary one. A new wallpaper needs an ink and a mark of at least 4.5:1 against its wall.
- [Scenery](../hardware/scenery.ts) paints the wallpapers that are pictures, on a canvas, once for each size of the panel. Keep every colour above the foot at 4.5:1 against the panel's ink. No control stands in the foot, so only there may a picture be brighter or darker. The knobs take colours to match from `coats` in [knobs](../hardware/knobs.ts).
- [ControlFace](../control-face.ts) draws a knob. Set `at` from 0 to 1 to turn it, and put a native range inside. The native range keeps the keyboard, the name and the value. `isKnob(kind)` tells you whether a control style is drawn or stays a slider.
- [TapeLabel](../tape-label.ts) writes a name in marker on masking tape. The same `seed` always tears the tape and forms the letters the same way. It is hidden from assistive technology, so keep a real label beside it.
- [ProgramBar](../program-bar.ts) is one row for the presets of a window: a list with a key at either end, and one [ActionMenu](../action-menu.ts) for the rest. With `relative` the keys ask for the next or previous preset and the owner finds it. With `spread` every preset is a key of its own.
- [RackDevice](../rack-device.ts) frames one device in a chain. With `windowed` its bar works like the one of a window: power, the presets in a ProgramBar, a window of its own, − to fold and × to remove. It only reports what was asked. The owner does it.
- [TitledFace](../titled-face.ts) keeps a face from repeating its titlebar. Put `data-titled` on the element around the face. PresetPicker, DeviceStrip and EQ then leave out the power and the presets. A new part that shows one of those makes a `new TitledFace(this)` and checks `on`.
- [FlowSlider](../fields.ts) puts these together when it has a `dress`. Without one it looks as it always did. A knob turns with a drag up or right. The wheel moves it only while it has the focus.
- [LookSample](../look-sample.ts) is a small panel made from the same parts, or one part alone with `only`.
- [MacroLookPicker](../macro-look-picker.ts) chooses a ready-made look or mixes one. It reports a `tune` event with `macroLook`, or with `undefined` to let the scene choose.

Add a ready-made look to [macro-schemes.ts](../../sim/macro-schemes.ts) and pick looks for well-known scenes in [scene-looks.ts](../../sim/scene-looks.ts). Names of wallpapers, controls and labels are saved in scenes and links, so never rename one. The handwriting on tape is drawn in [lettering](../lettering/pen.ts) from strokes, so it needs no font file. A name with a letter that the alphabet lacks is set in type.

## Draw a live picture

An illustration that follows the settings is drawn in code. Nothing pre-rendered ships with the app. [Growroom](../growroom-view.ts) is made of these parts.

- [LivePicture](../live-picture.ts) is the base for a canvas that depends on settings. Write `*paint({ width, height, density })` and `yield` between strokes. The element repaints when its settings, size or screen change and while it can be seen. [Brushwork](../brushwork.ts) spreads the work over frames, and the old picture stays up until the new one is whole. `updateComplete` resolves when it is on screen.
- [ArcSlider](../arc-slider.ts) is a slider bent around a ring, with ticks and named marks. Lay several over one round picture. Each takes only the presses on its own arc. Set `bare` where a FlowSlider already edits the same value.
- [BalancePad](../balance-pad.ts) sets two amounts with one point in a diamond. It takes the pointer only, so keep a slider for each amount beside it. [BalanceCrust](../balance-crust.ts) paints what each point looks like, from the plates of [crust](../crust.ts).
- [StonePicker](../stone-picker.ts) offers a few things as pictures with their names, along an arc around whatever lies in the middle, or in a row that scrolls where its container is narrow. `sheetFrame` in [mode-samples](../mode-samples.ts) cuts a picture out of a sheet.
- `lift(panel)` from [lift](../lift.ts) brings a panel that lies under the windows over them until someone turns to something else.
- [Sway](../sway.ts) leans a stack of layers in the wind. Speed and reach change without a jump, a pause holds the pose and reduced motion turns it off.
- [HempMark](../hemp-mark.ts) is the mark of Waterfall Co. Hemp. Set `--mark-size`. Fine lines drop out below 40 pixels. `plain` prints it in the current color. [HempSign](../hemp-sign.ts) puts it on a painted board with the letters of [signLetters](../sign-letters.ts).
- [ClayPot](../clay-pot.ts), [GrowLamp](../grow-lamp.ts), [GrowerTag](../grower-tag.ts), [HashJar](../hash-jar.ts), [HempSack](../hemp-sack.ts) and [StencilCrate](../stencil-crate.ts) take the width of their place. [ToneStrip](../tone-strip.ts) shows a row of colors.

## Plot live values

[LivePlot](../live-plot.ts) draws one figure on a canvas while it is in sight, and knows nothing about water. Give it a `figure` and a `frame`. A figure is a plain object with a name, a `note`, and a `draw` that gets a [PlotPen](../plot-pen.ts) with axes, curves, a pointer readout and the checked inks. Add a `drag` that returns a patch, and the plot reports `figure-drag`. The figures of Live math are in [math-figures](../math-figures/index.ts), and the sums behind them in [sim/math-figures.ts](../../sim/math-figures.ts). [ReadingTrace](../reading-trace.ts) is the small line of recent values beside a number.

## Theme and motion

- The app host sets `--aqua`, `--tint`, `--opacity`, `--blur`, `--sheen`, `--rim` and `--radius` from the live scene. Use inherited properties for values that change at runtime. Keep preset data out of stylesheet source.
- Use `--ui-label` and `--ui-detail` for text, `--ui-stroke` and `--ui-radius` for controls, and `--ui-on-accent` on bright buttons. Keep focus visible in forced colors. Check readable text on both bright foam and dark water.
- Put layout rules that depend on a panel’s own width in a container query. Use viewport media queries for the shell. Respect reduced motion and reduced transparency.
- Keep static resources in the bundle. The scene sheet uses one direct background URL because the offline data URI exceeds CSS custom-property limits in some browsers.

## Verify styles

Run `node --test tests/style-delivery.test.mjs tests/focus-lines.test.mjs tests/tool-pointer.test.mjs` for delivery and shared-sheet checks. Run `npm run play -- --test --theme-switch` for keyboard cues, forced colors, window dimensions, folding, theme changes and touch reveals.

The normal site build logs the bytes esbuild attributes to CSS modules, including their Lit wrappers. `npm run build -- --css-report` also writes `.cache/style-report.json` with per-sheet and per-chunk results. Static dependencies of the opening entries count first, then the [instrument import](../studio-loader.ts), then other chunks. The HTML cover has a separate byte count. A shared chunk counts once. The gzip size is for each complete script. Compare the same build options and use `--interface --ui-performance` and `--background --window-performance` separately to investigate timing.

Run `npm run play -- --test --interface` to check adopted stylesheet reuse, inherited color, keyboard focus, card decoding and controls. Use `--tour` to check toolbar overlap. Use `--desktop` for the live gallery, tour and presentation controls.

---

[↑ ui](../README.md) · [Postcards](../../../../../docs/postcards/README.md) · [WaterfallSim](../../../../../README.md)
