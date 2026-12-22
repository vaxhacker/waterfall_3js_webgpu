# Styling WaterfallSim

Each CSS file exports one Lit `CSSResult` through the [esbuild plugin](../../../build/styles.mjs). Lit reuses the same compiled stylesheet between instances. Rules stay inside the receiving shadow root. The desktop, offline and browser-test bundles use the same loader.

| Responsibility | Start here |
| --- | --- |
| Layout of the main app | [Shell composition](../style.ts), [stage](stage.css), [toolbar](toolbar.css), [transport](transport.css), [overlays](overlays.css) and [layout breakpoints](layout.css) |
| Glass, control defaults, type and keyboard focus | [Foundation](../foundation.ts), [base](base.css) and [focus](focus.css) |
| Shared pieces | [Actions](action.css), [dialogs](dialog.css), [tool faces](tool-face.css), [preset menus](preset-picker.css), [route lists](route-list.css) and [disclosures](settings-details.css) |
| Simulation panel | [Inspector](inspector.css), [settings groups](settings.css), [slider](slider.css) and [select](select.css) |
| Explorer | [Explorer](settings-explorer.css), [folders](settings-folders.css), [tree](tree-view.css), [setting row](setting-row.css) and [its marks](setting-marks.css), [search box](search-field.css), and tag [chips](tag-chips.css), [editor](tag-editor.css), [manager](tag-manager.css) and [shelf](tag-shelf.css) |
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

[Explorer](../settings-explorer.ts) only arranges these. Each takes properties, reports events and stores nothing.

- [TreeView](../tree-view.ts) knows no settings. Give it `nodes`, the `expanded` ids and a slot named after each open node that has a body. Set `paged` on a small screen to show one level at a time. It owns the arrow keys, Home, End, `*` and typing a name, but only while a row has focus.
- [SearchField](../search-field.ts), [TagChips](../tag-chips.ts), [TagEditor](../tag-editor.ts) and [TagManager](../tag-manager.ts) work with plain text. [TagFilters](../tag-filters.ts) counts scenes unless you set `noun`. [TagShelf](../tag-shelf.ts) puts the filter and the manager together.
- [SettingRow](../setting-row.ts) is the usual control with its path, tags and change. [SettingList](../setting-list.ts) builds long lists of them as they scroll. [SettingsFolders](../settings-folders.ts) is the whole tree with those controls inside, without search or tabs.
- [ControlMarks](../control-marks.ts) lets a view draw its own buttons beside every pin inside it, however deep. Without one, panels look as they always did.
- [SimulationPanel.folders](../simulation-folders.ts) holds the content of every Simulation folder. The side panel and Explorer both draw from it, so add a control there and not in `inspector.ts`.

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

## Theme and motion

- The app host sets `--aqua`, `--tint`, `--opacity`, `--blur`, `--sheen`, `--rim` and `--radius` from the live scene. Use inherited properties for values that change at runtime. Keep preset data out of stylesheet source.
- Use `--ui-label` and `--ui-detail` for text, `--ui-stroke` and `--ui-radius` for controls, and `--ui-on-accent` on bright buttons. Keep focus visible in forced colors. Check readable text on both bright foam and dark water.
- Put layout rules that depend on a panel’s own width in a container query. Use viewport media queries for the shell. Respect reduced motion and reduced transparency.
- Keep static resources in the bundle. The scene sheet uses one direct background URL because the offline data URI exceeds CSS custom-property limits in some browsers.

Run `npm run play -- --test --interface` to check adopted stylesheet reuse, inherited color, keyboard focus, card decoding and controls. Use `--tour` to check toolbar overlap. Use `--desktop` for the live gallery, tour and presentation controls.
