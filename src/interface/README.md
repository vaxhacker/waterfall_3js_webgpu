# Styling WaterfallSim

Each CSS file exports one Lit `CSSResult` through the [esbuild plugin](../../build/styles.mjs). Lit reuses the same compiled stylesheet between instances. Rules stay inside the receiving shadow root. The desktop, offline and browser-test bundles use the same loader.

| Responsibility | Start here |
| --- | --- |
| Layout of the main app | [Shell composition](shell/style.ts), [stage](shell/stage.css), [toolbar](shell/toolbar.css), [transport](shell/transport.css), [overlays](shell/overlays.css) and [layout breakpoints](shell/layout.css) |
| Glass, control defaults, type and keyboard focus | [Foundation](controls/foundation.ts), [base](controls/base.css) and [focus](controls/focus.css) |
| Shared pieces | [Actions](controls/action.css), [dialogs](controls/dialog.css), [tool faces](apps/tools/tool-face.css), [preset menus](settings/preset-picker.css), [route lists](modulation/route-list.css), [pick lists](controls/pick-list.css), [sharing forms](scenes/sharing/sharing-form.css) [choices side by side](camera/loupe/segments.css), [follow action](tours/follow-action.css), [transition and its length](tours/transitions/transition-fields.css) and [disclosures](settings/settings-details.css) |
| Settings in any window | [Settings groups](settings/settings.css), [slider](controls/slider.css) and [select](controls/select.css) |
| Field recorder | [Case and tape controls](instruments/field/field-recorder.css), [microphones](instruments/field/field-mic-desk.css) and [waterfall](instruments/field/field-stand-map.css) |
| Explorer | [Explorer](settings/explorer/settings-explorer.css), [folders](settings/explorer/settings-folders.css), [tree](controls/tree-view.css), [value and marks in a row](settings/explorer/setting-brief.css), [breadcrumb](settings/explorer/crumb-trail.css), [column splitter](settings/explorer/column-splitter.css), [setting row](settings/explorer/setting-row.css), [setting details](settings/explorer/setting-about.css) and [its marks](settings/explorer/setting-marks.css), [search box](controls/search-field.css), and tag [chips](controls/tags/tag-chips.css), [editor](controls/tags/tag-editor.css), [manager](controls/tags/tag-manager.css) and [shelf](controls/tags/tag-shelf.css) |
| History | [Window](history/history-browser.css), [timeline](history/step-timeline.css), [sheet](history/step-sheet.css), [details](history/step-details.css) and [sessions](history/session-list.css) |
| Achievements | [Browser](achievements/achievements-browser.css), [card](achievements/achievement-card.css), [pixel icon](achievements/pixel-icon.css), [record list](achievements/record-list.css), [notebook](achievements/divider-notebook.css), [bent title](achievements/warp-title.css), [small waterfall](achievements/falls-banner.css), [beaker](achievements/water-beaker.css), [check box](achievements/clip-art-checkbox.css), [foreman](achievements/clip-art-foreman.css), [ink of both](achievements/ink.css), [brush lettering](achievements/brush-lettering.css), [yellow note](achievements/desk-note.css), [Warp colors](achievements/warp.css) |
| WaterfallLISP | [Window](lisp/lisp-listener.css), [prompt](lisp/command-prompt.css), [answers](lisp/command-log.css), [answers with controls](lisp/lisp-answer.css), [wave of an LFO](modulation/lfo/lfo-wave.css) and [ASCII picture](lisp/ascii-picture.css) |
| Event Viewer | [Window](events/event-viewer.css) and the [table](controls/row-table.css) it shares with any list of records |
| Ratings in the scene library and the Apps menu | [Rows of a scene or an app](scenes/ratings/rating-rows.css), [stars](scenes/ratings/star-rating.css) and [export](scenes/ratings/ratings-export.css) |
| Titles of tours | [Fields](tours/tour-intro.css) in the Tour Editor, [samples](tours/titles/title-sample.css) and the [canvas over the scene](tours/titles/title-overlay.css). The styles are [drawn](tours/titles/styles.ts), not styled |
| Growroom | [Panel](plants/growroom/growroom.css), [picture](plants/growroom/growroom-view.css), [drawn layers](plants/growroom/growroom-layer.css), [potting bench](plants/growroom/potting-bench.css) and the [things on it](plants/growroom/growroom-prop.css) |
| OPIUM | [Panel](plants/poppies/opium.css), [picture](plants/poppies/opium-picture.css) and [life strip](plants/poppies/poppy-life.css) |
| FRONDZ | [Panel](plants/palms/frondz.css), [row of kinds](plants/palms/palm-horizon.css) and [fronds in the wind](plants/palms/wind-fronds.css) |
| WF-33 | [Panel](instruments/wf33/wf33.css) and the [field with its stick](instruments/wf33/vector-field.css) |
| Hydrodynamics | [Panel](water/hydro/hydro.css), [chart](water/hydro/flow-chart.css), [water](water/hydro/flow-water.css), [whirlpool](water/hydro/whirl-dial.css), [stream](water/hydro/stream-arrow.css) and [cut through the funnel](water/hydro/funnel-section.css) |
| OPEN WIDE | [Panel](buildings/mask/open-wide.css), [patient and handles](buildings/mask/patient-view.css), [tooth chart](buildings/mask/tooth-chart.css), [film](buildings/mask/bone-film.css), [lamps](buildings/mask/gaze-lamps.css) and [fan of shades](buildings/mask/shade-guide.css) |
| SHROOMZ | [Panel](plants/mushrooms/shroomz.css), [inspection controls](plants/mushrooms/shroom-glass.css) and [row of kinds](plants/mushrooms/shroom-row.css) |
| FATHOMZ | [Panel](objects/fathomz/fathomz.css) and [stamp](objects/fathomz/sea-stamp.css) |
| Mr. BOILS | [Panel](water/mud/mudd.css), [basin](water/mud/mud-glass.css) and the [button](water/mud/boil-button.css) |
| TOASTER | [Embedded switcher](picture/switcher/video-transition.css) and [scene effects](picture/switcher/video-effects.css) |
| PELT | [Panel](plants/moss/pelt.css), [close view](plants/moss/moss-glass.css), [stones](plants/moss/stone-picker.css), [ring](plants/moss/arc-slider.css) and [diamond](plants/moss/balance-pad.css) |
| TOXIC | [Panel](water/outfall/toxic.css), [outfall](water/outfall/outfall-glass.css), [tube](water/outfall/sight-tube.css) with its [sample](water/outfall/tube-sample.css), [meters](water/outfall/panel-meter.css) and [pulse strip](water/outfall/pulse-strip.css) |
| HUSH | [Panel](objects/deer/hush.css), [deer up close](objects/deer/deer-portrait.css), [map](land/terrain/bank-map.css) and [its deer](objects/deer/deer-map.css), [the deer in both](objects/deer/deer-glass.css), [choices with pictures](controls/picture-choice.css) and [ready-made looks](settings/look-pill.css) |
| OLD GROWTH | [Panel](plants/redwoods/old-growth.css), [tree to scale](plants/redwoods/tree-scale.css), [foot before its picture](plants/redwoods/foot-drawing.css), [trees in the fog](plants/redwoods/far-trees.css) and [tall lettering](plants/redwoods/tall-type.css) |
| Apps menu | [Menu](apps/instrument-menu.css), [caption](apps/app-caption.css), [picture of the app](apps/app-preview.css), [favorites beside the list](apps/app-shortcuts.css) and [category and order keys](controls/choice-keys.css) |
| TINSEL | [Panel](plants/christmas/tinsel.css), [slider over a list of numbers](controls/step-slider.css) and [trees on the map](plants/christmas/tree-map.css). The map, the choices and the looks are those of HUSH |
| PUREMOODS | [Sky](instruments/moods/puremoods.css) and the [moods dial](instruments/moods/mood-dial.css) |
| Scene library | [Layout](scenes/library.css), [cards](scenes/cards.css), [preview](scenes/preview.css) and [breakpoints](scenes/library-layout.css) |
| Macros panel | [Layout](modulation/macros/scene-macros.css), [wallpapers](modulation/macros/panel-surface.css), [knobs and faders](modulation/macros/control-face.css), labels, [a slider that wears them](modulation/macros/dressed-slider.css), [samples](modulation/macros/look-sample.css) and [the picker](modulation/macros/macro-look-picker.css) |

## Add a settings panel

Extend `SettingsPanel`. Compose styles in order of increasing specificity of purpose. The base class supplies the foundation, settings fields and pin buttons.

```ts
import { html } from 'lit'
import { SettingsPanel } from './settings/fields'
import './settings/preset-picker'
import './settings/settings-details'
import controlStack from './controls/control-stack.css'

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

- [PresetPicker](settings/preset-picker.ts) accepts a named patch map or a list of `{ name, patch, description }` entries. `base` supplies defaults. `preserve` lists settings to keep at their current values, such as nozzle position or volume. Browsing previews the edit and Escape cancels. Only Apply emits a composed `tune` event with the resulting patch, then `recipe-applied` with the name. Preserved keys stay out of the patch entirely. Keep any scoped reset visibly separate.
- [SettingsDetails](settings/settings-details.ts) slots controls into native disclosures. The panel still owns the controls and receives their events. For a tool that also runs inside [StudioWindow](windows/studio-window.ts), extend [ToolControls](apps/tools/tool-face.ts) and wrap the fields in `<tool-face>` as in [Pour](water/pour/pour.ts). `bank` holds the controls that stand under the dials, or beside them where the window is wide enough for a third column. The window owns positioning, scrolling, folding and closing.
- [RouteList](modulation/route-list.ts) shows LFO connections by default. Set `sidechain` for audio connections and pass `amounts` to display signed percentages. Route buttons emit `map-lfo` with the same key and bit as the slider. Bit 16 opens Sens0R. A–D control the LFO assignments. [RouteAmount](modulation/route-amount.ts) and [RouteRange](modulation/route-range.ts) handle signed amounts and endpoints in both editors.

For a plain `LitElement`, start with `...foundation`. For a small isolated field, import only the focus rules and its local sheet. Use [FlowAction](controls/action.ts) for labeled toolbar icons. The component owns the native button, its pressed state, accessible description and help text. The parent supplies the action.

## Reuse the pieces of Explorer

[Explorer](settings/explorer/settings-explorer.ts) only arranges these. Each takes properties, reports events and stores nothing. [explorer-place](settings/explorer/explorer-place.ts) remembers the folder, the open branches and the widths.

- [TreeView](controls/tree-view.ts) knows no settings. Give it `nodes`, the `expanded` ids and a slot named after each open node that has a body. By default a click opens a node. With `picks` a click chooses it instead, for content that shows elsewhere, and only the arrow opens it. `detail` draws the end of a row. Long trees are built as they scroll. It owns the arrow keys, Home, End, `*` and typing a name, but only while a row has focus.
- [SearchField](controls/search-field.ts), [TagChips](controls/tags/tag-chips.ts), [TagEditor](controls/tags/tag-editor.ts) and [TagManager](controls/tags/tag-manager.ts) work with plain text. [TagFilters](controls/tags/tag-filters.ts) counts scenes unless you set `noun`. [TagShelf](controls/tags/tag-shelf.ts) puts the filter and the manager together.
- [SettingRow](settings/explorer/setting-row.ts) is the usual control with its path, tags and change. [SettingList](settings/explorer/setting-list.ts) builds long lists of them as they scroll. [SettingFolder](settings/explorer/setting-folder.ts) is the controls of one folder. [SettingsFolders](settings/explorer/settings-folders.ts) adds those of the folders inside it, each under a heading.
- [RowTable](controls/row-table.ts) is a table of any records, sorted by a click on a heading, with one row selected. Give it `columns` that read a row. Each cell has its column's id as a `part` to style from outside.
- [CrumbTrail](settings/explorer/crumb-trail.ts) is a path of buttons and [ColumnSplitter](settings/explorer/column-splitter.ts) a line to drag or move with the arrow keys. Neither knows about settings, and the owner keeps the width.
- [SizeGrip](controls/size-grip.ts) is the corner to resize a window by. Only a window that shows one can be resized. The [window](windows/window-size.ts) keeps the size.
- [MatchList](lisp/match-list.ts) shows what fits a word being typed, in columns or in a row for fingers. The field keeps the keyboard and moves `at`. [CommandPrompt](lisp/command-prompt.ts) has one, and its owner supplies `complete`, which [completion](lisp/completion.ts) makes from any list of words. The owner also supplies `closers`, which the prompt shows faintly after the text, and `pair`, the two letters to color at the caret. For Lisp both are in [lisp-parens](../simulation/lisp/lisp-parens.ts).
- [KeepInView](controls/keep-in-view.ts) holds one part of a scrolled area in sight while either changes size. Someone who has scrolled away to read is left alone.
- [SettingBrief](settings/explorer/setting-brief.ts) is a value with its marks in one line. It reads a [SettingFeed](settings/explorer/setting-feed.ts), so a value that moves every frame updates that row and not the tree. [ExplorerTree](settings/explorer/explorer-nodes.ts) makes the rows.
- [ControlMarks](settings/control-marks.ts) lets a view draw its own buttons beside every pin inside it, however deep. Without one, panels look as they always did.
- [SettingJump](settings/jumps/setting-jump.ts) opens a setting in its own window, as a button with the window's name, a small icon for a row, or a path. Give it a `field`. [setting-place](settings/jumps/setting-place.ts) knows the window for every setting, and `jumpTo` goes there from anywhere else.
- [SettingSpotlight](settings/jumps/setting-spotlight.ts) rings any element with `spotlight(element)`. It follows the element, takes no focus or pointer, and leaves by itself. [revealSetting](settings/reveal.ts) calls it, so every jump ends with a ring.
- [SettingFrame](settings/setting-frame.ts) is a still box on the control of its `field`, for a view that describes that setting somewhere else. Put it in the positioned element that holds the controls. It stays until `field` changes.
- [JumpLine](settings/jumps/jump-line.ts) puts jumps in order. A later jump wins: a slow one still loading gives up its focus and ring. After anything slow in a jump, check `overtaken(this)` first.
- [KeepFocus](controls/keep-focus.ts) is for any panel whose controls come and go. If the one in use is removed, disabled or hidden, it calls you to put the keyboard somewhere that stays, so the next arrow key does not load another scene.
- [SceneFolder.folders](settings/explorer/scene-folders.ts) holds the content of every folder of the scene. Add a control there.
- [MixControls](scenes/crossfader/mix-controls.ts) is the A/B folder. It arranges the same [scene](scenes/crossfader/mix-scene.ts), [fader](scenes/crossfader/mix-fader.ts), [buttons](scenes/crossfader/mix-transport.ts), [loop](scenes/crossfader/mix-loop.ts) and [blend](scenes/crossfader/mix-blend.ts) as the [A/B panel](scenes/crossfader/crossfader.ts). Each is a [MixPart](scenes/crossfader/mix-part.ts) that edits the open `Crossfader` and lists what it draws in `reads`. Call `refreshMix()` after changing the mix. Parts in sight draw again if what they read is different.
- [VideoTransitionPicker](picture/switcher/video-transition.ts) gives the A/B mix and tour cues the same transition editor. [Video controls](picture/switcher/video-transport.ts) keep timing and transport on the A/B rail.

## Dress a panel

The Macros panel is built from pieces that know nothing about macros. All of them are drawn with CSS and SVG. Use one alone or all together.

```ts
import './modulation/macros/panel-surface'
import './settings/program-bar'

html`<panel-surface .kind=${'Champagne'}>
  <program-bar slot="bar" label="Preset" .options=${presets}></program-bar>
  ${this.slider('flow', 'Discharge', undefined, false, undefined,
    { control: 'Machined knob', label: 'Masking tape', wall: 'Champagne', inlaid: true, seed: 'my-panel/flow' })}
</panel-surface>`
```

- [PanelSurface](modulation/macros/panel-surface.ts) paints a wallpaper behind whatever you put inside. It hands readable colors down as `--panel-ink`, `--panel-key`, `--panel-slot` and `--panel-lamp`. The list at the top of [panel-looks.css](modulation/macros/panel-looks.css) explains each one. What you put in its `bar` slot keeps the theme of the window as well, so a list or a menu that opens from there is the ordinary one. A new wallpaper needs an ink and a mark of at least 4.5:1 against its wall.
- [Scenery](controls/hardware/scenery.ts) paints the wallpapers that are pictures, on a canvas, once for each size of the panel. Keep every colour above the foot at 4.5:1 against the panel's ink. No control stands in the foot, so only there may a picture be brighter or darker. The knobs take colours to match from `coats` in [knobs](controls/hardware/knobs.ts).
- [ControlFace](modulation/macros/control-face.ts) draws a knob. Set `at` from 0 to 1 to turn it, and put a native range inside. The native range keeps the keyboard, the name and the value. `isKnob(kind)` tells you whether a control style is drawn or stays a slider.
- [TapeLabel](modulation/macros/tape-label.ts) writes a name in marker on masking tape. The same `seed` always tears the tape and forms the letters the same way. It is hidden from assistive technology, so keep a real label beside it.
- [ProgramBar](settings/program-bar.ts) is one row for the presets of a window: a list with a key at either end, and one [ActionMenu](controls/action-menu.ts) for the rest.
- [FlowSlider](settings/fields.ts) puts these together when it has a `dress`. Without one it looks as it always did. A knob turns with a drag up or right. The wheel moves it only while it has the focus.
- [LookSample](modulation/macros/look-sample.ts) is a small panel made from the same parts, or one part alone with `only`.
- [MacroLookPicker](modulation/macros/macro-look-picker.ts) chooses a ready-made look or mixes one. It reports a `tune` event with `macroLook`, or with `undefined` to let the scene choose.

Add a ready-made look to [macro-schemes.ts](../simulation/modulation/macros/macro-schemes.ts) and pick looks for well-known scenes in [scene-looks.ts](../simulation/modulation/macros/scene-looks.ts). Names of wallpapers, controls and labels are saved in scenes and links, so never rename one. The handwriting on tape is drawn in [lettering](controls/lettering/pen.ts) from strokes, so it needs no font file. A name with a letter that the alphabet lacks is set in type.

## Draw a live picture

An illustration that follows the settings is drawn in code. Nothing pre-rendered ships with the app. [Growroom](plants/growroom/growroom-view.ts) is made of these parts.

- [LivePicture](controls/live-picture.ts) is the base for a canvas that depends on settings. Write `*paint({ width, height, density })` and `yield` between strokes. The element repaints when its settings, size or screen change and while it can be seen. [Brushwork](controls/brushwork.ts) spreads the work over frames, and the old picture stays up until the new one is whole. `updateComplete` resolves when it is on screen.
- [ArcSlider](plants/moss/arc-slider.ts) is a slider bent around a ring, with ticks and named marks. Lay several over one round picture. Each takes only the presses on its own arc. Set `bare` where a FlowSlider already edits the same value.
- [BalancePad](plants/moss/balance-pad.ts) sets two amounts with one point in a diamond. It takes the pointer only, so keep a slider for each amount beside it. [BalanceCrust](plants/moss/balance-crust.ts) paints what each point looks like, from the plates of [crust](plants/moss/crust.ts).
- [StonePicker](plants/moss/stone-picker.ts) offers a few things as pictures with their names, along an arc around whatever lies in the middle, or in a row that scrolls where its container is narrow. `sheetFrame` in [mode-samples](picture/textures/mode-samples.ts) cuts a picture out of a sheet.
- `lift(panel)` from [lift](windows/lift.ts) brings a panel that lies under the windows over them until someone turns to something else.
- [Sway](plants/growroom/sway.ts) leans a stack of layers in the wind. Speed and reach change without a jump, a pause holds the pose and reduced motion turns it off.
- [HempMark](plants/growroom/hemp-mark.ts) is the mark of Waterfall Co. Hemp. Set `--mark-size`. Fine lines drop out below 40 pixels. `plain` prints it in the current color. [HempSign](plants/growroom/hemp-sign.ts) puts it on a painted board with the letters of [signLetters](plants/growroom/sign-letters.ts).
- [ClayPot](plants/growroom/clay-pot.ts), [GrowLamp](plants/growroom/grow-lamp.ts), [GrowerTag](plants/growroom/grower-tag.ts), [HashJar](plants/growroom/hash-jar.ts), [HempSack](plants/growroom/hemp-sack.ts) and [StencilCrate](plants/growroom/stencil-crate.ts) take the width of their place. [ToneStrip](plants/growroom/tone-strip.ts) shows a row of colors.

## Plot live values

[LivePlot](math/live-plot.ts) draws one figure on a canvas while it is in sight, and knows nothing about water. Give it a `figure` and a `frame`. A figure is a plain object with a name, a `note`, and a `draw` that gets a [PlotPen](math/plot-pen.ts) with axes, curves, a pointer readout and the checked inks. Add a `drag` that returns a patch, and the plot reports `figure-drag`. The figures of Live math are in [math-figures](math/figures/index.ts), and the sums behind them in [simulation/math/math-figures.ts](../simulation/math/math-figures.ts). [ReadingTrace](math/reading-trace.ts) is the small line of recent values beside a number.

## Theme and motion

- The app host sets `--aqua`, `--tint`, `--opacity`, `--blur`, `--sheen`, `--rim` and `--radius` from the live scene. Use inherited properties for values that change at runtime. Keep preset data out of stylesheet source.
- Use `--ui-label` and `--ui-detail` for text, `--ui-stroke` and `--ui-radius` for controls, and `--ui-on-accent` on bright buttons. Keep focus visible in forced colors. Check readable text on both bright foam and dark water.
- Put layout rules that depend on a panel’s own width in a container query. Use viewport media queries for the shell. Respect reduced motion and reduced transparency.
- Keep static resources in the bundle. The scene sheet uses one direct background URL because the offline data URI exceeds CSS custom-property limits in some browsers.

Run `npm run play -- --test --interface` to check adopted stylesheet reuse, inherited color, keyboard focus, card decoding and controls. Use `--tour` to check toolbar overlap. Use `--desktop` for the live gallery, tour and presentation controls.
