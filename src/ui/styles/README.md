# Styling WaterfallSim

Each CSS file exports one Lit `CSSResult` through the [esbuild plugin](../../../build/styles.mjs). Lit reuses the same compiled stylesheet between instances. Rules stay inside the receiving shadow root. The desktop, offline and browser-test bundles use the same loader.

| Responsibility | Start here |
| --- | --- |
| Layout of the main app | [Shell composition](../style.ts), [stage](stage.css), [toolbar](toolbar.css), [transport](transport.css), [overlays](overlays.css) and [layout breakpoints](layout.css) |
| Glass, control defaults, type and keyboard focus | [Foundation](../foundation.ts), [base](base.css) and [focus](focus.css) |
| Shared pieces | [Actions](action.css), [dialogs](dialog.css), [tool faces](tool-face.css), [preset menus](preset-picker.css), [route lists](route-list.css) and [disclosures](settings-details.css) |
| Simulation panel | [Inspector](inspector.css), [settings groups](settings.css), [slider](slider.css) and [select](select.css) |
| Explorer | [Explorer](settings-explorer.css), [folders](settings-folders.css), [tree](tree-view.css), [setting row](setting-row.css), [setting details](setting-about.css) and [its marks](setting-marks.css), [search box](search-field.css), and tag [chips](tag-chips.css), [editor](tag-editor.css), [manager](tag-manager.css) and [shelf](tag-shelf.css) |
| Achievements | [Browser](achievements-browser.css), [card](achievement-card.css), [medal](achievement-medal.css), [record list](record-list.css), [filter list](filter-list.css), [notebook](divider-notebook.css), [etched group](etched-group.css), [bent title](warp-title.css), [Warp colors](warp.css), [notice](achievement-notice.css) and the [stack of notices](toast-stack.css) |
| Scene library | [Layout](library.css), [cards](cards.css), [preview](preview.css) and [breakpoints](library-layout.css) |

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

## Show a notice

[ToastStack](../toast-stack.ts) shows any template for a few seconds: `stack.show({ id, content })`. It queues, waits while `held` is set, pauses under the pointer or the keyboard, and reports `open-toast` with the id. It knows nothing about achievements. [AchievementNotice](../achievement-notice.ts) is the content they use.

## Theme and motion

- The app host sets `--aqua`, `--tint`, `--opacity`, `--blur`, `--sheen`, `--rim` and `--radius` from the live scene. Use inherited properties for values that change at runtime. Keep preset data out of stylesheet source.
- Use `--ui-label` and `--ui-detail` for text, `--ui-stroke` and `--ui-radius` for controls, and `--ui-on-accent` on bright buttons. Keep focus visible in forced colors. Check readable text on both bright foam and dark water.
- Put layout rules that depend on a panel’s own width in a container query. Use viewport media queries for the shell. Respect reduced motion and reduced transparency.
- Keep static resources in the bundle. The scene sheet uses one direct background URL because the offline data URI exceeds CSS custom-property limits in some browsers.

Run `npm run play -- --test --interface` to check adopted stylesheet reuse, inherited color, keyboard focus, card decoding and controls. Use `--tour` to check toolbar overlap. Use `--desktop` for the live gallery, tour and presentation controls.
