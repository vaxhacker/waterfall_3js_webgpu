# Styling WaterfallSim

Each CSS file exports one Lit `CSSResult` through the [esbuild plugin](../../../build/styles.mjs). Lit reuses the same compiled stylesheet between instances. Rules stay inside the receiving shadow root. The desktop, offline and browser-test bundles use the same loader.

| Responsibility | Start here |
| --- | --- |
| Layout of the main app | [Shell composition](../style.ts), [stage](stage.css), [toolbar](toolbar.css), [transport](transport.css), [overlays](overlays.css) and [layout breakpoints](layout.css) |
| Glass, control defaults, type and keyboard focus | [Foundation](../foundation.ts), [base](base.css) and [focus](focus.css) |
| Shared pieces | [Actions](action.css), [dialogs](dialog.css), [tool faces](tool-face.css), [preset menus](preset-picker.css), [route lists](route-list.css), [pick lists](pick-list.css), [sharing forms](sharing-form.css) and [disclosures](settings-details.css) |
| Simulation panel | [Inspector](inspector.css), [settings groups](settings.css), [slider](slider.css) and [select](select.css) |
| Explorer | [Explorer](settings-explorer.css), [folders](settings-folders.css), [tree](tree-view.css), [value and marks in a row](setting-brief.css), [breadcrumb](crumb-trail.css), [column splitter](column-splitter.css), [setting row](setting-row.css), [setting details](setting-about.css) and [its marks](setting-marks.css), [search box](search-field.css), and tag [chips](tag-chips.css), [editor](tag-editor.css), [manager](tag-manager.css) and [shelf](tag-shelf.css) |
| Achievements | [Browser](achievements-browser.css), [card](achievement-card.css), [pixel icon](pixel-icon.css), [record list](record-list.css), [notebook](divider-notebook.css), [bent title](warp-title.css), [small waterfall](falls-banner.css), [beaker](water-beaker.css), [check box](clip-art-checkbox.css), [foreman](clip-art-foreman.css), [ink of both](ink.css), [brush lettering](brush-lettering.css), [yellow note](desk-note.css), [Warp colors](warp.css) |
| Event Viewer | [Window](event-viewer.css) and the [table](row-table.css) it shares with any list of records |
| Growroom | [Panel](growroom.css), [picture](growroom-view.css), [drawn layers](growroom-layer.css), [potting bench](potting-bench.css) and the [things on it](growroom-prop.css) |
| Scene library | [Layout](library.css), [cards](cards.css), [preview](preview.css) and [breakpoints](library-layout.css) |
| Macros panel | [Layout](scene-macros.css), [wallpapers](panel-surface.css), [knobs and faders](control-face.css), [labels](label-strip.css), [a slider that wears them](dressed-slider.css), [samples](look-sample.css) and [the picker](macro-look-picker.css) |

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

- [PresetPicker](../preset-picker.ts) accepts a named patch map or a list of `{ name, patch, description }` entries. `base` supplies defaults. `preserve` lists settings to keep at their current values, such as nozzle position or volume. Browsing previews the edit and Escape cancels. Only Apply emits a composed `tune` event with the resulting patch, then `recipe-applied` with the name. Preserved keys stay out of the patch entirely. Keep any scoped reset visibly separate.
- [SettingsDetails](../settings-details.ts) slots controls into native disclosures. The panel still owns the controls and receives their events. For a tool that also runs inside [StudioWindow](../studio-window.ts), extend [ToolControls](../tool-face.ts) and wrap the fields in `<tool-face>` as in [Pour](../pour.ts). The window owns positioning, scrolling, folding and closing.
- [RouteList](../route-list.ts) shows LFO connections by default. Set `sidechain` for audio connections and pass `amounts` to display signed percentages. Each removal emits `map-lfo` with the same key and bit as the slider.

For a plain `LitElement`, start with `...foundation`. For a small isolated field, import only the focus rules and its local sheet. Use [FlowAction](../action.ts) for labeled toolbar icons. The component owns the native button, its pressed state, accessible description and help text. The parent supplies the action.

## Reuse the pieces of Explorer

[Explorer](../settings-explorer.ts) only arranges these. Each takes properties, reports events and stores nothing. [explorer-place](../explorer-place.ts) remembers the folder, the open branches and the widths.

- [TreeView](../tree-view.ts) knows no settings. Give it `nodes`, the `expanded` ids and a slot named after each open node that has a body. By default a click opens a node. With `picks` a click chooses it instead, for content that shows elsewhere, and only the arrow opens it. `detail` draws the end of a row. Long trees are built as they scroll. It owns the arrow keys, Home, End, `*` and typing a name, but only while a row has focus.
- [SearchField](../search-field.ts), [TagChips](../tag-chips.ts), [TagEditor](../tag-editor.ts) and [TagManager](../tag-manager.ts) work with plain text. [TagFilters](../tag-filters.ts) counts scenes unless you set `noun`. [TagShelf](../tag-shelf.ts) puts the filter and the manager together.
- [SettingRow](../setting-row.ts) is the usual control with its path, tags and change. [SettingList](../setting-list.ts) builds long lists of them as they scroll. [SettingFolder](../setting-folder.ts) is the controls of one folder. [SettingsFolders](../settings-folders.ts) adds those of the folders inside it, each under a heading.
- [RowTable](../row-table.ts) is a table of any records, sorted by a click on a heading, with one row selected. Give it `columns` that read a row. Each cell has its column's id as a `part` to style from outside.
- [CrumbTrail](../crumb-trail.ts) is a path of buttons and [ColumnSplitter](../column-splitter.ts) a line to drag or move with the arrow keys. Neither knows about settings, and the owner keeps the width.
- [SettingBrief](../setting-brief.ts) is a value with its marks in one line. It reads a [SettingFeed](../setting-feed.ts), so a value that moves every frame updates that row and not the tree. [ExplorerTree](../explorer-nodes.ts) makes the rows.
- [ControlMarks](../control-marks.ts) lets a view draw its own buttons beside every pin inside it, however deep. Without one, panels look as they always did.
- [SettingJump](../setting-jump.ts) opens a setting in its own window, as a button with the window's name, a small icon for a row, or a path. Give it a `field`. [setting-place](../setting-place.ts) knows the window for every setting, and `jumpTo` goes there from anywhere else.
- [SettingSpotlight](../setting-spotlight.ts) rings any element with `spotlight(element)`. It follows the element, takes no focus or pointer, and leaves by itself. [revealSetting](../reveal.ts) calls it, so every jump ends with a ring.
- [JumpLine](../jump-line.ts) puts jumps in order. A later jump wins: a slow one still loading gives up its focus and ring. After anything slow in a jump, check `overtaken(this)` first.
- [KeepFocus](../keep-focus.ts) is for any panel whose controls come and go. If the one in use is removed, disabled or hidden, it calls you to put the keyboard somewhere that stays, so the next arrow key does not load another scene.
- [SimulationPanel.folders](../simulation-folders.ts) holds the content of every Simulation folder. The side panel and Explorer both draw from it, so add a control there and not in `inspector.ts`.
- [MixControls](../mix-controls.ts) is the A/B folder. It arranges the same [scene](../mix-scene.ts), [fader](../mix-fader.ts), [buttons](../mix-transport.ts), [loop](../mix-loop.ts) and [blend](../mix-blend.ts) as the [A/B panel](../crossfader.ts). Each is a [MixPart](../mix-part.ts) that edits the open `Crossfader` and lists what it draws in `reads`. Call `refreshMix()` after changing the mix. Parts in sight draw again if what they read is different.

## Dress a panel

The Macros panel is built from pieces that know nothing about macros. All of them are drawn with CSS and SVG. Use one alone or all together.

```ts
import './panel-surface'

html`<panel-surface .kind=${'Walnut'} data-shape="dial">
  ${this.slider('flow', 'Discharge', undefined, false, undefined,
    { control: 'Synth knob', label: 'Masking tape', seed: 'my-panel/flow', roll: 'my-panel', tone: 0 })}
</panel-surface>`
```

- [PanelSurface](../panel-surface.ts) paints a wallpaper and its screws or trim behind whatever you put inside. It hands readable colors down as `--wall-ink`, `--wall-mark`, `--wall-base` and `--wall-light`. The list at the top of [its stylesheet](panel-surface.css) explains each one. A new wallpaper needs an ink and a mark of at least 4.5:1 against its base.
- [ControlFace](../control-face.ts) draws a knob, fader or lever. Set `--at` from 0 to 1 to move it, and put a native range inside. The native range keeps the keyboard, the name and the value. `controlShape(kind)` tells you whether it is a dial, an upright fader or a level one.
- [LabelStrip](../label-strip.ts) writes a name on tape, a plate or the panel. The same `seed` always tears the tape and forms the letters the same way. Strips with the same `roll` come off one roll. It is hidden from assistive technology, so keep a real label beside it.
- [FlowSlider](../fields.ts) puts these together when it has a `dress`. Without one it looks as it always did. A dial turns with a drag up or right. The wheel moves a drawn control only while it has the focus.
- [LookSample](../look-sample.ts) is a small panel made from the same parts, or one part alone with `only`.
- [MacroLookPicker](../macro-look-picker.ts) chooses a ready-made look or mixes one. It reports a `tune` event with `macroLook`, or with `undefined` to let the scene choose.

Add a ready-made look to [macro-schemes.ts](../../sim/macro-schemes.ts) and pick looks for well-known scenes in [scene-looks.ts](../../sim/scene-looks.ts). Names of wallpapers, controls and labels are saved in scenes and links, so never rename one. Handwriting, stencils and engraving are drawn in [lettering](../lettering/pen.ts) from strokes, so they need no font file. The stop tab, carved stone and typed card use the system’s own type, and so does any letter that the alphabets lack.

## Draw a live picture

An illustration that follows the settings is drawn in code. Nothing pre-rendered ships with the app. [Growroom](../growroom-view.ts) is made of these parts.

- [LivePicture](../live-picture.ts) is the base for a canvas that depends on settings. Write `*paint({ width, height, density })` and `yield` between strokes. The element repaints when its settings, size or screen change and while it can be seen. [Brushwork](../brushwork.ts) spreads the work over frames, and the old picture stays up until the new one is whole. `updateComplete` resolves when it is on screen.
- `lift(panel)` from [lift](../lift.ts) brings a panel that lies under the windows over them until someone turns to something else.
- [Sway](../sway.ts) leans a stack of layers in the wind. Speed and reach change without a jump, a pause holds the pose and reduced motion turns it off.
- [HempMark](../hemp-mark.ts) is the mark of Waterfall Co. Hemp. Set `--mark-size`. Fine lines drop out below 40 pixels. `plain` prints it in the current color. [HempSign](../hemp-sign.ts) puts it on a painted board with the letters of [signLetters](../sign-letters.ts).
- [ClayPot](../clay-pot.ts), [GrowLamp](../grow-lamp.ts), [GrowerTag](../grower-tag.ts), [HashJar](../hash-jar.ts), [HempSack](../hemp-sack.ts) and [StencilCrate](../stencil-crate.ts) take the width of their place. [ToneStrip](../tone-strip.ts) shows a row of colors.

## Theme and motion

- The app host sets `--aqua`, `--tint`, `--opacity`, `--blur`, `--sheen`, `--rim` and `--radius` from the live scene. Use inherited properties for values that change at runtime. Keep preset data out of stylesheet source.
- Use `--ui-label` and `--ui-detail` for text, `--ui-stroke` and `--ui-radius` for controls, and `--ui-on-accent` on bright buttons. Keep focus visible in forced colors. Check readable text on both bright foam and dark water.
- Put layout rules that depend on a panel’s own width in a container query. Use viewport media queries for the shell. Respect reduced motion and reduced transparency.
- Keep static resources in the bundle. The scene sheet uses one direct background URL because the offline data URI exceeds CSS custom-property limits in some browsers.

Run `npm run play -- --test --interface` to check adopted stylesheet reuse, inherited color, keyboard focus, card decoding and controls. Use `--tour` to check toolbar overlap. Use `--desktop` for the live gallery, tour and presentation controls.
