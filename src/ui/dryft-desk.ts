import type { Family } from '@waterfallsim/studio/scene/mote-air'
import { airKeys, type MoteLayer, moteLayers } from '@waterfallsim/studio/scene/mote-layers'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import type { RegulatorForm } from '@waterfallsim/studio/ui/regulator-art'

/** One page of controls. `axes` are the two settings its grip on the picture
 * moves, across and up. `down` turns the second one over. */
export interface DeskPage {
  readonly name: string
  readonly keys: readonly Parameter[]
  readonly axes: readonly [Parameter, Parameter]
  readonly down?: boolean
  /** Another layer that moves with these settings. */
  readonly shared?: string
}
export interface DeskLayer {
  readonly id: Family
  readonly name: string
  readonly amount: MoteLayer['amount']
  readonly hue: string
  readonly pages: readonly DeskPage[]
}

const page = (name: string, keys: readonly Parameter[], axes: DeskPage['axes'], rest: Pick<DeskPage, 'down' | 'shared'> = {}): DeskPage =>
  ({ name, keys, axes, ...rest })
const flight: DeskPage['keys'] = ['emberLife', 'emberLift', 'emberSpread', 'emberCurl']
const flake: DeskPage['keys'] = ['ashFall', 'ashSize', 'ashFlutter', 'ashLight']

function layer(id: Family, hue: string, ...pages: DeskPage[]): DeskLayer {
  const { name, amount } = moteLayers.find(item => item.id === id)!
  return { id, name, amount, hue, pages }
}
/** The eight tubes from left to right. */
export const desk: readonly DeskLayer[] = [
  layer('fog', '#c294ff',
    page('Bank', ['fogX', 'fogZ', 'fogRadius'], ['fogX', 'fogZ']),
    page('Texture', ['fogHeight', 'fogDepth', 'fogSpeed'], ['fogSpeed', 'fogHeight']),
    page('Wisps', ['fogSize', 'fogOpacity'], ['fogSize', 'fogOpacity'])),
  layer('mist', '#98dbfa',
    page('Plume', ['mistRise', 'mistFan', 'mistLife'], ['mistFan', 'mistRise']),
    page('Billow', ['mistSize', 'mistAspect', 'mistTwist'], ['mistSize', 'mistAspect']),
    page('Veil', ['mistOpacity', 'mistSoftness'], ['mistSoftness', 'mistOpacity'])),
  layer('ash', '#cbbde2', page('Fall & tumble', flake, ['ashSize', 'ashFall'], { down: true, shared: 'Campfire ash' })),
  layer('fireAsh', '#ffbf93',
    page('Flight', flight, ['emberSpread', 'emberLift'], { shared: 'Embers' }),
    page('Flakes', flake, ['ashSize', 'ashLight'], { shared: 'Falling ash' })),
  layer('embers', '#ff8652',
    page('Flight', flight, ['emberSpread', 'emberLift'], { shared: 'Campfire ash' }),
    page('Spark', ['emberSize', 'emberTrail', 'emberGlow', 'emberBurst'], ['emberSize', 'emberGlow'])),
  layer('pollen', '#ffdc75', page('Airborne motion', ['pollenSize', 'pollenFall', 'pollenLight', 'pollenHue'], ['pollenSize', 'pollenFall'], { down: true })),
  layer('flies', '#d6f398', page('Flight & light', ['flySpeed', 'flyGlow', 'flyBlink', 'flySize'], ['flySpeed', 'flyGlow'])),
  layer('glitter', '#efa7f7',
    page('Shimmer', ['glitterSize', 'glitterGain', 'glitterStars', 'glitterSpin'], ['glitterSize', 'glitterGain']),
    page('Color', ['glitterHue', 'glitterSpread'], ['glitterHue', 'glitterSpread']),
    page('Fall', ['glitterFall', 'glitterDrift'], ['glitterDrift', 'glitterFall'], { down: true }),
    page('Place', ['glitterReach', 'glitterHeight', 'glitterZ'], ['glitterReach', 'glitterHeight'])),
]
export const deskLayer = (id: Family) => desk.find(item => item.id === id)!

/** Short names, read under the layer they belong to. */
export const parts: Partial<Record<Parameter, readonly [label: string, form: RegulatorForm]>> = {
  fogX: ['X', 'slide'], fogZ: ['Z', 'slide'], fogRadius: ['Radius', 'lens'],
  fogHeight: ['Height', 'lift'], fogDepth: ['Thickness', 'lift'], fogSpeed: ['Drift', 'slide'],
  fogSize: ['Wisp width', 'fan'], fogOpacity: ['Opacity', 'glow'],
  mistRise: ['Lift', 'lift'], mistFan: ['Fan', 'fan'], mistLife: ['Lifetime', 'clock'],
  mistSize: ['Size', 'lens'], mistAspect: ['Tallness', 'lift'], mistTwist: ['Curl', 'coil'],
  mistOpacity: ['Opacity', 'glow'], mistSoftness: ['Softness', 'lens'],
  ashFall: ['Fall speed', 'drop'], ashSize: ['Size', 'lens'], ashFlutter: ['Tumble', 'wave'], ashLight: ['Lightness', 'glow'],
  emberLife: ['Lifetime', 'clock'], emberLift: ['Lift', 'lift'], emberSpread: ['Spread', 'fan'], emberCurl: ['Rotation', 'coil'],
  emberSize: ['Size', 'lens'], emberTrail: ['Trails', 'slide'], emberGlow: ['Glow', 'glow'], emberBurst: ['Bursts', 'wave'],
  pollenSize: ['Size', 'lens'], pollenFall: ['Fall speed', 'drop'], pollenLight: ['Glint', 'glow'], pollenHue: ['Hue', 'hue'],
  flySpeed: ['Flight speed', 'slide'], flyGlow: ['Glow', 'glow'], flyBlink: ['Pulse', 'wave'], flySize: ['Size', 'lens'],
  glitterSize: ['Size', 'lens'], glitterGain: ['Brightness', 'glow'], glitterStars: ['Glint spikes', 'wave'], glitterSpin: ['Tumble', 'coil'],
  glitterHue: ['Hue', 'hue'], glitterSpread: ['Color spread', 'fan'], glitterFall: ['Fall speed', 'drop'], glitterDrift: ['Drift', 'slide'],
  glitterReach: ['Radius', 'fan'], glitterHeight: ['Height', 'lift'], glitterZ: ['Depth', 'slide'],
  moteWind: ['Wind scale', 'slide'], moteTurbulence: ['Eddies', 'coil'], moteSeed: ['Seed', 'scatter'],
}

/** What the console shows. `mix` is the first level. */
export type DeskView =
  | { readonly at: 'mix' }
  | { readonly at: 'layer', readonly layer: Family, readonly page: number }
  | { readonly at: 'engine', readonly page: number, readonly from?: DeskView }
  | { readonly at: 'presets' }

/** Where a setting is shown. A shared one stays with the layer in view. */
export function findView(key: string, view: DeskView): DeskView | undefined {
  if ((airKeys as readonly string[]).includes(key)) return { at: 'engine', page: 0 }
  const near = view.at === 'layer' ? [deskLayer(view.layer), ...desk] : desk
  for (const item of near) {
    const index = item.pages.findIndex(({ keys }) => (keys as readonly string[]).includes(key))
    if (index >= 0) return { at: 'layer', layer: item.id, page: index }
    if (item.amount === key) return { at: 'layer', layer: item.id, page: 0 }
  }
  return
}
