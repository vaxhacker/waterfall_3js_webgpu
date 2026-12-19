# Styling Cascɐdè

Each CSS file exports one Lit `CSSResult` through the [esbuild plugin](../../../build/styles.mjs). Lit reuses the same compiled stylesheet between instances. Rules stay inside the receiving shadow root. The desktop, offline and browser-test bundles use the same loader.

| Responsibility | Start here |
| --- | --- |
| Layout of the main app | [Shell composition](../style.ts), [stage](stage.css), [toolbar](toolbar.css), [transport](transport.css), [overlays](overlays.css) and [layout breakpoints](layout.css) |
| Glass, control defaults, type and keyboard focus | [Foundation](../foundation.ts), [base](base.css) and [focus](focus.css) |
| Shared pieces | [Actions](action.css), [dialogs](dialog.css), [tool popovers](tool-popover.css) and [recipe grids](recipe-grid.css) |
| Simulation panel | [Inspector](inspector.css), [settings groups](settings.css), [slider](slider.css) and [select](select.css) |
| Scene library | [Layout](library.css), [cards](cards.css), [preview](preview.css) and [breakpoints](library-layout.css) |

## Add a settings panel

Extend `SettingsPanel`. Compose styles in order of increasing specificity of purpose. The base class supplies the foundation, settings fields and pin buttons.

```ts
import { SettingsPanel } from './fields'
import recipeGrid from './styles/recipe-grid.css'
import panelStyles from './styles/current.css'

class CurrentControls extends SettingsPanel {
  static override styles = [...super.styles, recipeGrid, panelStyles]
}
```

For a plain `LitElement`, start with `...foundation`. For a small isolated field, import only the focus rules and its local sheet. Use [FlowAction](../action.ts) for labeled toolbar icons. The component owns the native button, its pressed state, accessible description and help text. The parent supplies the action.

## Theme and motion

- The app host sets `--aqua`, `--tint`, `--opacity`, `--blur`, `--sheen`, `--rim` and `--radius` from the live scene. Use inherited properties for values that change at runtime. Keep preset data out of stylesheet source.
- Use `--ui-label` and `--ui-detail` for text, `--ui-stroke` and `--ui-radius` for controls, and `--ui-on-accent` on bright buttons. Keep focus visible in forced colors. Check readable text on both bright foam and dark water.
- Put layout rules that depend on a panel’s own width in a container query. Use viewport media queries for the shell. Respect reduced motion and reduced transparency.
- Keep static resources in the bundle. The scene sheet uses one direct background URL because the offline data URI exceeds CSS custom-property limits in some browsers.

Run `npm run play -- --test --interface` to check adopted stylesheet reuse, inherited color, keyboard focus, card decoding and controls. Use `--tour` to check toolbar overlap. Use `--desktop` for the live gallery, Showcase and presentation controls.
