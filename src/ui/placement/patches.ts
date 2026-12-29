import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing } from 'lit'
import { automaticRoots, mushroomLine, patchResolver, placePatches } from '@waterfallsim/studio/graphics/planting'
import { occupied } from '@waterfallsim/studio/placement/scene'
import { cm, distance, type Point } from '@waterfallsim/studio/placement/world'
import { shroomzMark } from '@waterfallsim/studio/ui/shroomz-mark'
import { mushrooms } from '@waterfallsim/studio/scene/life'
import { patchDefaults, patchLimit, readPatches, writePatches, type Patch } from '@waterfallsim/studio/scene/placed-patches'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { LandArea } from '@waterfallsim/studio/ui/deer-land'
import type { Board, Piece } from '@waterfallsim/studio/ui/placement/map'

const cap = (custom: boolean) => html`<svg viewBox="0 0 32 32" aria-hidden="true">
  <path fill="#f3e3ff" stroke="#1f1033" stroke-width="1.5" d="M13 15h6l2 12q-5 3-10 0z"/>
  <path fill=${custom ? '#73ffac' : '#fc97ff'} stroke="#1f1033" stroke-width="1.5" d="M2 18a14 14 0 0 1 28 0q-14 6-28 0Z"/>
  <g fill="#461460"><circle cx="10" cy="13" r="2.5"/><circle cx="17" cy="9" r="2"/><circle cx="22" cy="15" r="2"/></g></svg>`

/** Avoid rebuilding the automatic grove on every pointer event. Settings
 * outside the generator (including manual edits) leave this cache intact. */
const banks = new WeakMap<Terrain, { key: string, roots: Float32Array }>()
function rootLayout(s: Settings, terrain: Terrain) {
  const key = [mushroomLine(s), s.plantLayout, s.opening, s.bankStart, s.fire, s.altar, s.resortRail,
    s.region, s.terrainSeed, s.cliffShore, s.riverEnabled].join()
  let bank = banks.get(terrain)
  if (!bank || bank.key !== key) {
    const roots = new Float32Array(128)
    automaticRoots(s, terrain, roots)
    bank = { key, roots }
    banks.set(terrain, bank)
  }
  return bank
}

export function patchBoard(s: Settings, terrain: Terrain, selected: number, select: (id: number) => void, owner?: object) {
  const bank = rootLayout(s, terrain)
  const roots = bank.roots.slice()
  placePatches(s, terrain, roots)
  const list = readPatches(s.mushroomPatches), pieces: Piece[] = []
  const taken: Point[] = [], sites: Point[] = []
  const resolve = patchResolver(s, terrain), objects = occupied(s, terrain)
  const total = Math.min(patchLimit, Math.ceil(s.fungi))
  for (let i = 0; i < 32; i++) {
    if (roots[i*4+1]! < -50) continue
    const p = { x: roots[i*4]!, z: roots[i*4+2]! }, id = i - 16
    if (id < 0 || id !== selected && id < total) taken.push(p)
    if (id >= 0 && id < total) pieces.push({ ...p, id, label: `Mushroom patch ${id+1}`, art: cap(!!list[id]) })
  }
  const current = pieces.find(piece => piece.id === selected)
  const patch = list[selected] ?? { ...patchDefaults, x: cm(current?.x ?? 0), z: cm(current?.z ?? 0) }
  function fit(p: Point, avoid = taken) {
    if (Math.abs(p.x) > 20 || Math.abs(p.z) > 20) return
    const next = { ...patch, x: cm(p.x), z: cm(p.z) }
    const site = resolve(next)
    if (!site || avoid.some(o => distance(o, site) < .31) ||
      objects.some(o => o.bottom <= site.y + .3 && o.top > site.y && distance(o, site) < o.radius + .12)) return
    return { ...site, next }
  }
  for (let i = 0; i < 16; i++) {
    const p = { x: bank.roots[64+i*4]!, z: bank.roots[66+i*4]! }
    if (bank.roots[65+i*4]! > -50 && (i >= total || list[i] !== undefined || i === selected) && fit(p)) sites.push(p)
  }
  const change = (next: Patch | null | undefined) => {
    const copy = list.slice()
    copy[selected] = next
    return { mushroomPatches: writePatches(copy) }
  }
  // Fill gaps with a few habitat hints even when all automatic roots
  // are occupied. A blocked suggestion never takes the cursor.
  for (let j = 0; j < 10; j++) {
    for (const sign of [-1, 1]) {
      const p = { x: -.52 + sign * (2.3 + j % 3 * 1.4), z: -.7 + (j * 3.1) % 7.7 }
      if (sites.every(other => distance(other, p) > .9) && fit(p)) sites.push(p)
    }
  }
  const board: Board = {
    valid: p => !!fit(p),
    terrain, owner, opening: s.opening, selected, select, pieces, sites, snap: 10,
    maskKey: [bank.key, s.deer, s.xmasTrees, s.deerSize, s.deerKind, s.xmasKind, s.xmasWidth, selected, ...taken.flatMap(p => [p.x, p.z])].join(),
    start: { mushroomPatches: s.mushroomPatches, fungi: s.fungi },
    resolve(p) {
      const site = fit(p)
      if (!site) return
      return { x: site.x, z: site.z, value: { ...change(site.next), fungi: Math.max(s.fungi, selected + 1) } }
    },
  }
  /** Place a group around the chosen root. Keep the first legal candidate
   * for each member, in deterministic order and with a minimum separation. */
  function arrange(mode: string) {
    const center = current ?? pieces[0] ?? { x: -3.5, z: 2 }
    const next = Array<Patch | null>(16).fill(null)
    const used: Point[] = []
    for (let i = 0; i < 16; i++) if (roots[i*4+1]! > -50) used.push({ x: roots[i*4]!, z: roots[i*4+2]! })
    const count = total || 16
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 48; j++) {
        const angle = i * Math.PI * 2 / count + j * 2.4, r = .08 * j
        const target = mode === 'Ring' ? { x: center.x + Math.cos(i * Math.PI * 2 / count), z: center.z + Math.sin(i * Math.PI * 2 / count) }
          : mode === 'Trail' ? { x: center.x + .4 * Math.sin(i), z: center.z + .45 * (i - count / 2) }
          : center
        const spot = fit({ x: target.x + r * Math.cos(angle), z: target.z + r * Math.sin(angle) }, used)
        if (!spot) continue
        used.push(spot)
        next[i] = { ...patchDefaults, ...list[i], x: spot.next.x, z: spot.next.z }
        break
      }
    }
    if (next.some(Boolean)) return { mushroomPatches: writePatches(next), fungi: s.fungi || 32 }
    return
  }
  return { board, patch, current, change, arrange, manual: list[selected] !== undefined }
}

export function patchPanel(s: Settings, terrain: Terrain, selected: number, select: (i: number) => void,
  write: (value: Partial<Settings>) => void, close: () => void, owner: object | undefined,
  zoom: LandArea | undefined, setZoom: (area?: LandArea) => void) {
  const { board, patch, current, change, arrange, manual } = patchBoard(s, terrain, selected, select, owner)
  if (zoom) board.area = zoom
  const range = (label: string, key: 'count' | 'spread' | 'scale' | 'glow', min: number, max: number, value: string) =>
    html`<label>${label}<input type="range" min=${min} max=${max} .value=${String(patch[key])}
      @input=${(e: Event) => write(change({ ...patch, [key]: (e.target as HTMLInputElement).valueAsNumber }))}><output>${value}</output></label>`
  return html`<div class="patch-panel">
    <div class="patch-head"><strong aria-label=${appTitles.shroomz}>${shroomzMark}</strong>
      <button type="button" ?disabled=${!current && !zoom} aria-pressed=${!!zoom}
        @click=${() => setZoom(!zoom && current ? { x: current.x - 2.4, z: current.z - 2.4, across: 4.8 } : undefined)}>${zoom ? 'Whole' : 'Zoom'}</button>
      <button type="button" data-setting="mushroomPatches" aria-label="Done"
          aria-description="Return to the mushroom controls with your changes in place." @click=${close}>Done</button></div>
    <placement-map .board=${board}></placement-map>
    <div class="patch-controls">
      <div class="patch-actions">
        <select aria-label="Patch" @change=${(e: Event) => { setZoom(); select((e.target as HTMLSelectElement).selectedIndex) }}>
          ${Array.from({ length: 16 }, (_, id) => html`<option ?selected=${id === selected}>Patch ${id+1}${board.pieces.some(p => p.id === id) ? '' : ' +'}</option>`)}
        </select>
        <button type="button" ?disabled=${!current} @click=${() => write(change(null))}>Remove</button>
        <button type="button" ?disabled=${!manual} @click=${() => write(change(undefined))}>Reset</button>
      </div>
      ${current ? html`<select aria-label="Patch species" @change=${(e: Event) => write(change({ ...patch, kind: (e.target as HTMLSelectElement).selectedIndex }))}>
        ${['Use grove kind', ...mushrooms].map((name, i) => html`<option ?selected=${patch.kind === i}>${name}</option>`)}
      </select>
      ${range('Cap limit', 'count', 1, 5, String(patch.count))}
      ${range('Spread', 'spread', 0, 256, patch.spread + ' mm')}
      ${range('Size', 'scale', 1, 15, patch.scale / 8 + '×')}
      ${range('Glow', 'glow', 0, 15, patch.glow / 8 + '×')}` : nothing}
      <div class="patch-actions">
        ${['Ring', 'Trail', 'Cluster'].map(name => html`<button type="button" @click=${() => { const result = arrange(name); if (result) write(result) }}>${name}</button>`)}
        <button type="button" ?disabled=${!s.mushroomPatches} @click=${() => write({ mushroomPatches: '' })}>Auto</button>
      </div>
    </div>
  </div>`
}
