import { html, type TemplateResult } from 'lit'
import type { Diagram } from '../../encyclopedia/entry'
import { entries } from '../../encyclopedia/index'
import './models/bow-model'
import './models/channel-model'
import './models/columns-model'
import './models/falling-model'
import './models/pool-model'
import './models/power-model'
import './models/retreat-model'
import './models/year-model'
import './models/sunlight-models'

/** The working element of each diagram. */
export const benches: Record<Diagram, (moving: boolean) => TemplateResult> = {
  retreat: (moving) => html`<retreat-model .running=${moving}></retreat-model>`,
  falling: (moving) => html`<falling-model .running=${moving}></falling-model>`,
  channel: (moving) => html`<channel-model .running=${moving}></channel-model>`,
  pool: (moving) => html`<pool-model .running=${moving}></pool-model>`,
  bow: (moving) => html`<bow-model .running=${moving}></bow-model>`,
  columns: (moving) => html`<columns-model .running=${moving}></columns-model>`,
  power: (moving) => html`<power-model .running=${moving}></power-model>`,
  reflection: (moving) => html`<reflection-model .running=${moving}></reflection-model>`,
  haze: (moving) => html`<haze-model .running=${moving}></haze-model>`,
  year: (moving) => html`<year-model .running=${moving}></year-model>`,
}
/** The article a diagram lives in. Falls only show a picture of it. */
export const homeOf = (diagram: Diagram) => entries.find((entry) => entry.diagram === diagram && entry.subject !== 'falls')
