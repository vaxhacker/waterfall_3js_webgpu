import { html, type TemplateResult } from 'lit'
import type { Diagram } from '@waterfallsim/studio/encyclopedia/entry'
import { entryOf } from '@waterfallsim/studio/encyclopedia'
import '@waterfallsim/studio/ui/encascada/models/bow-model'
import '@waterfallsim/studio/ui/encascada/models/channel-model'
import '@waterfallsim/studio/ui/encascada/models/columns-model'
import '@waterfallsim/studio/ui/encascada/models/falling-model'
import '@waterfallsim/studio/ui/encascada/models/miniature-model'
import '@waterfallsim/studio/ui/encascada/models/pool-model'
import '@waterfallsim/studio/ui/encascada/models/power-model'
import '@waterfallsim/studio/ui/encascada/models/retreat-model'
import '@waterfallsim/studio/ui/encascada/models/year-model'
import '@waterfallsim/studio/ui/encascada/models/sunlight-models'

/** The working element of each diagram. */
export const benches: Record<Diagram, (moving: boolean) => TemplateResult> = {
  retreat: (moving) => html`<retreat-model .running=${moving}></retreat-model>`,
  falling: (moving) => html`<falling-model .running=${moving}></falling-model>`,
  channel: (moving) => html`<channel-model .running=${moving}></channel-model>`,
  miniature: (moving) => html`<miniature-model .running=${moving}></miniature-model>`,
  pool: (moving) => html`<pool-model .running=${moving}></pool-model>`,
  bow: (moving) => html`<bow-model .running=${moving}></bow-model>`,
  columns: (moving) => html`<columns-model .running=${moving}></columns-model>`,
  power: (moving) => html`<power-model .running=${moving}></power-model>`,
  reflection: (moving) => html`<reflection-model .running=${moving}></reflection-model>`,
  haze: (moving) => html`<haze-model .running=${moving}></haze-model>`,
  year: (moving) => html`<year-model .running=${moving}></year-model>`,
}
// Several articles can share a bench. A new title earlier in the alphabet
// must leave the Diagrams menu and existing links pointing at the original.
const homes: Record<Diagram, string> = {
  retreat: 'retreat', falling: 'falling', channel: 'discharge', pool: 'plunge-pool',
  bow: 'spray-bow', columns: 'basalt-columns', power: 'hydropower', year: 'seasons',
  reflection: 'reflected-light', haze: 'sun-shafts', miniature: 'model-scale',
}
export const homeOf = (diagram: Diagram) => entryOf(homes[diagram])
