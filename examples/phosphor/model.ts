import { DocumentHistory } from '@waterfallsim/sdk/history'
import { defineDials, readDialPatch } from '@waterfallsim/sdk/parameters'
import { models, classicIndex, bands, type Model } from '@phosphor/sdk/music'
import { analog, digital, fractals, toaster } from '@phosphor/sdk/programs'
import bank from './looks.json'

export const forms = ['Halo', 'Silk', 'Knot', 'Dunes', 'Falls', 'Lorenz', 'Nova', 'Weave', 'Rift', 'Geode']
export const palettes = [
  { name: 'Flare', colors: ['#ffb24a', '#ff3c21', '#ff207e', '#7431ff', '#35ceff'] },
  { name: 'Lagoon', colors: ['#ccff58', '#08ec80', '#19fcea', '#186bff', '#8c4bff'] },
  { name: 'Iris', colors: ['#feaab5', '#ff2483', '#af32fd', '#4f34f6', '#b7caff'] },
  { name: 'Dusk', colors: ['#ffcf57', '#ff3b40', '#ef2888', '#a733ff', '#5138e9'] },
  { name: 'Ice', colors: ['#ffffff', '#aeeeff', '#6cabff', '#5867ad', '#cfeaff'] },
  { name: 'Mineral', colors: ['#f2fffc', '#67f9ff', '#12dabb', '#196aff', '#b861ff'] },
]

export const dials = defineDials({
  form: [0, 'Form', 0, forms.length - 1, 1, '', 'Geometry of the light field'],
  palette: [0, 'Palette', 0, palettes.length - 1, 1, '', 'Colors across the light field'],
  twist: [34, 'Twist', -100, 100, 1, '%', 'Drag horizontally to wind or unwind the strands'],
  fold: [62, 'Fold', 0, 100, 1, '%', 'Drag up to deepen the folds'],
  trail: [38, 'Trails', 0, 100, 1, '%', 'How long the previous frame lingers'],
  drift: [38, 'Drift', 0, 100, 1, '%', 'Speed of free motion, independent of audio'],
  model: [
    0,
    'Music model',
    0,
    models.length - 1,
    1,
    '',
    'Choose one response for the whole picture. Keeps your visual settings.',
  ],
  strength: [
    82,
    'Strength',
    0,
    100,
    1,
    '%',
    'How much the music moves the picture. Zero disconnects every response.',
  ],
  fractal: [
    0,
    'Fractal',
    0,
    fractals.length - 1,
    1,
    '',
    'Bend the image through an orbit or switch the lens off',
  ],
  mix: [78, 'Fractal mix', 0, 100, 1, '%', 'Blend in the refracted picture and the orbit contours'],
  zoom: [100, 'Zoom', 25, 400, 1, '%', 'Magnify the selected region of the complex plane'],
  depth: [0, 'Depth', 0, 16, 1, '', 'Each step doubles magnification toward a chosen boundary point'],
  detail: [100, 'Contours', 15, 240, 1, '%', 'Space the bands of colour along escape contours'],
  lens: [100, 'Refraction', 0, 200, 1, '%', 'Bend light from the sculpture around the orbit'],
  bash: [0, 'Glitch & Bash', 0, digital.length - 1, 1, '', 'Choose a digital corruption program'],
  damage: [63, 'Bash mix', 0, 100, 1, '%', 'Mix digital damage into the picture'],
  rack: [0, 'Analog rack', 0, analog.length - 1, 1, '', 'Choose an analog VideoRack performance'],
  wet: [56, 'Analog mix', 0, 100, 1, '%', 'Mix in the decoded television signal'],
  toaster: [0, 'Toaster', 0, toaster.length - 1, 1, '', 'Process the final picture with the video mixer'],
  send: [68, 'Toaster mix', 0, 100, 1, '%', 'Blend in the final video pass'],
})
export type Scene = typeof dials.defaults
export type Key = keyof Scene
export const keys = Object.keys(dials.controls) as Key[]
export const visual = keys.filter(k => k !== 'strength' && k !== 'model')
export const menus: Partial<Record<Key, string[]>> = {
  form: forms,
  palette: palettes.map(p => p.name),
  model: models.map(m => m.name),
  fractal: fractals.map(f => f.name),
  bash: digital.map(b => b.name),
  rack: analog.map(r => r.name),
  toaster: toaster.map(t => t.name),
}
export const pages = [
  { name: 'Sculpt', fields: ['form', 'palette', 'twist', 'fold', 'trail', 'drift'] },
  { name: 'Fractals', fields: ['fractal', 'mix', 'depth', 'zoom', 'detail', 'lens'] },
  { name: 'Video FX', fields: ['bash', 'damage', 'rack', 'wet', 'toaster', 'send'] },
] satisfies { name: string; fields: Key[] }[]
const storageKey = 'phosphor.scene.v2'
const effects = Object.fromEntries(
  pages
    .slice(1)
    .flatMap(p => p.fields)
    .map(k => [k, dials.defaults[k]]),
)
function read(input: unknown, required: Key[]) {
  const patch = readDialPatch(dials, input)
  if (Object.keys(patch).length !== required.length || required.some(key => !Number.isInteger(patch[key])))
    throw TypeError('Incomplete Phosphor scene')
  return patch
}
export const looks = bank.map(({ name, ...values }) => ({
  name,
  values: read({ ...effects, ...values }, visual),
}))
const flux = looks.filter(look => look.name.startsWith('Flux '))
export function same(a: Scene, b: Partial<Scene>, fields = keys) {
  return fields.every(k => a[k] === b[k])
}

/** Only finished gestures enter history and local storage. A cancelled drag
 * must leave even the redo branch intact. No audio device or song data here. */
export class Picture {
  readonly history: DocumentHistory<Scene>
  private preview?: Scene | undefined
  private pinned: Partial<Scene>[] = []
  /** Pins of this tab that found every slot in storage taken. */
  private waiting: Partial<Scene>[] = []
  /** Stored pins this version cannot read. Written back as they were. */
  private unread: unknown[] = []
  /** What this tab pinned or unpinned since storage last took a save. */
  private changes: { look: Partial<Scene>; pinned: boolean }[] = []
  /** Picture in storage when a save failed. Only retry over that same picture. */
  private retryOver: string | undefined
  private classic = [80, 65, 75]
  private readonly bank = [...models]
  warning = ''
  constructor(private update: () => void) {
    let initial = { ...dials.defaults, ...flux[0]!.values }
    try {
      const saved = localStorage.getItem(storageKey)
      const raw = saved ?? localStorage.getItem('phosphor.scene.v1')
      if (raw) {
        const data = JSON.parse(raw)
        const { scene, pins } = data
        const legacy = !saved
        this.collect(pins, legacy)
        const classic = legacy ? bands.map(k => scene[k]) : data.classic
        if (
          !Array.isArray(classic) ||
          classic.length !== 3 ||
          !classic.every(n => Number.isInteger(n) && n >= 0 && n <= 100)
        )
          throw TypeError()
        if (legacy) {
          const old = { ...scene }
          for (const key of bands) delete old[key]
          initial = read(
            { ...effects, ...old, model: classicIndex, strength: classic.some(Boolean) ? 100 : 0 },
            keys,
          ) as Scene
        } else initial = read({ depth: 0, ...scene }, keys) as Scene
        if (classic.some(Boolean)) this.classic = classic
      }
    } catch {
      this.warning = 'Could not restore the last picture.'
    }
    if (this.unread.length) this.warning = 'Some pinned looks could not be read. They stay in this browser.'
    // Keep the previous installation's depths as its Classic model.
    const old = this.bank[classicIndex]!
    this.bank[classicIndex] = {
      ...old,
      moves: old.moves.map(([band, key], i) => [band, key, this.classic[i]! / 100]),
    }
    this.history = new DocumentHistory(initial)
  }
  /** One damaged pin never costs the others. */
  private collect(pins: unknown, legacy = false) {
    this.pinned = []
    this.waiting = []
    this.unread = []
    if (!Array.isArray(pins)) return
    for (const item of pins) {
      try {
        if (this.full) throw RangeError()
        this.pinned.push(read(legacy ? { ...effects, ...item } : { depth: 0, ...item }, visual))
      } catch {
        this.unread.push(item)
      }
    }
  }
  /** Another tab may have pinned or unpinned a look since this one last saved.
   * Start from its list and repeat only the changes that never got stored.
   * Returns the picture stored with them. */
  private refresh(): { scene?: unknown; classic?: unknown } | undefined {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
      if (Array.isArray(stored?.pins)) {
        this.collect(stored.pins)
        for (const change of this.changes) this.apply(change)
      }
      return { scene: stored?.scene, classic: stored?.classic }
    } catch (error) {
      // An invalid document can be replaced. A blocked read may hide valid pins.
      if (error instanceof SyntaxError) return {}
    }
  }
  private apply({ look, pinned }: { look: Partial<Scene>; pinned: boolean }) {
    const alike = (other: Partial<Scene>) => visual.every(key => other[key] === look[key])
    if (!pinned) {
      this.pinned = this.pinned.filter(other => !alike(other))
      this.waiting = this.waiting.filter(other => !alike(other))
    } else if (![...this.pinned, ...this.waiting].some(alike)) this.waiting.push(look)
    while (!this.full && this.waiting.length) this.pinned.push(this.waiting.shift()!)
  }
  get response(): Model {
    return this.bank[this.value.model]!
  }
  get value() {
    return this.preview ?? this.history.value
  }
  get dragging() {
    return !!this.preview
  }
  get presets() {
    const pins = [...this.pinned, ...this.waiting]
    return [...looks, ...pins.map((values, i) => ({ name: 'Pinned ' + (i + 1), values }))]
  }
  get match() {
    return this.presets.findIndex(look => same(this.value, look.values, visual))
  }
  /** Released versions discard the whole list if it holds more than twelve,
   * and that includes the pins nobody can read. */
  get full() {
    return this.pinned.length + this.unread.length >= 12
  }
  nextFlux() {
    const index = flux.findIndex(look => same(this.value, look.values, visual))
    this.edit({ ...flux[(index + 1) % flux.length]!.values, model: 0, strength: 92 })
  }
  clearLook() {
    const { model, strength } = this.value
    this.edit({ ...dials.defaults, trail: 0, model, strength })
  }
  pin() {
    const pinned = this.match < looks.length
    const free = !this.full
    this.refresh()
    // Another tab may have done the same already.
    if (pinned ? this.match >= 0 || !free : this.match < looks.length) {
      // It may also have left a slot for a pin that waits here.
      if (this.changes.some(change => this.pinned.includes(change.look))) this.save(false)
      else this.update()
      return
    }
    const look: Partial<Scene> = Object.fromEntries(visual.map(key => [key, this.value[key]]))
    const change = { look, pinned }
    this.changes = this.changes.filter(old => visual.some(key => old.look[key] !== look[key]))
    this.changes.push(change)
    this.apply(change)
    this.save(false)
  }
  /** Pin-only changes preserve the latest picture, including its Classic settings. */
  private save(picture = true) {
    const stored = this.refresh()
    const snapshot = () => JSON.stringify([stored?.scene, stored?.classic])
    try {
      // A failed read cannot tell us which pins another tab has saved.
      if (!stored) throw Error('Storage unavailable')
      const retry = this.retryOver !== undefined && this.retryOver === snapshot()
      const writeScene = picture || !stored.scene || retry
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          scene: writeScene ? this.history.value : stored.scene,
          pins: [...this.pinned, ...this.unread],
          classic: writeScene ? this.classic : (stored.classic ?? this.classic),
        }),
      )
      if (writeScene) this.retryOver = undefined
      this.changes = this.changes.filter(change => this.waiting.includes(change.look))
      this.warning = this.waiting.length
        ? 'Every pin slot is taken. New pins last until this tab closes. Unpin a look to make room.'
        : this.retryOver
          ? 'Picture unsaved'
          : ''
    } catch {
      if (picture) this.retryOver = snapshot()
      this.warning = 'Storage unavailable. Edits last until this tab closes.'
    }
    this.update()
  }
  start() {
    this.preview = this.history.value
  }
  edit(patch: Partial<Scene>) {
    const next = { ...this.value, ...patch }
    if (same(next, this.value)) return
    if (this.preview) {
      this.preview = next
      this.update()
    } else {
      this.history.edit(next)
      this.save()
    }
  }
  finish(cancel = false) {
    if (!this.preview) return
    const pending = this.preview
    this.preview = undefined
    if (cancel || same(pending, this.value)) this.update()
    else this.edit(pending)
  }
  travel(redo: boolean) {
    this.finish(true)
    const before = this.value
    if (redo) this.history.redo()
    else this.history.undo()
    // Nothing to travel to. Saving would put this scene over another tab's.
    if (this.value !== before) this.save()
  }
}
