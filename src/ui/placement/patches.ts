import { flash } from './memory'
import { html, nothing } from 'lit'
import { patchResolver, placePatches } from '../../gpu/planting'
import { Brush, formation, type Transform } from '../../placement/formation'
import { reservations, rootLayout } from '../../placement/scene'
import { cm, distance, type Point } from '../../placement/world'
import { shroomzMark } from '../shroomz-mark'
import { mushrooms } from '../../sim/life'
import { patchDefaults, patchLimit, readPatches, writePatches, type Patch } from '../../sim/placed-patches'
import type { Settings } from '../../sim/settings'
import type { Terrain } from '../../sim/terrain'
import type { LandArea } from '../deer-land'
import type { Board, Piece } from './map'

const cap = (custom: boolean) => html`<svg viewBox="0 0 32 32" aria-hidden="true">
  <path fill="#f3e3ff" stroke="#1f1033" stroke-width="1.5" d="M13 15h6l2 12q-5 3-10 0z"/>
  <path fill=${custom ? '#73ffac' : '#fc97ff'} stroke="#1f1033" stroke-width="1.5" d="M2 18a14 14 0 0 1 28 0q-14 6-28 0Z"/>
  <g fill="#461460"><circle cx="10" cy="13" r="2.5"/><circle cx="17" cy="9" r="2"/><circle cx="22" cy="15" r="2"/></g></svg>`

export function patchBoard(s: Settings, terrain: Terrain, selected: number, select: (id: number) => void, owner?: object) {
  const bank = rootLayout(s, terrain)
  const roots = bank.roots.slice()
  placePatches(s, terrain, roots)
  const list = readPatches(s.mushroomPatches), pieces: Piece[] = []
  const taken: Point[] = [], sites: Point[] = [], fixed: Point[] = []
  const resolve = patchResolver(s, terrain), objects = reservations(s, terrain, 'grove')
  const total = Math.min(patchLimit, Math.ceil(s.fungi))
  for (let i = 0; i < 32; i++) {
    if (roots[i*4+1]! < -50) continue
    const p = { x: roots[i*4]!, z: roots[i*4+2]! }, id = i - 16
    if (id < 0) fixed.push(p)
    if (id < 0 || id !== selected && id < Math.max(total, selected + 1)) taken.push(p)
    if (id >= 0 && id < total) pieces.push({ ...p, id, label: `Mushroom patch ${id+1}`, art: cap(!!list[id]) })
  }
  const current = pieces.find(piece => piece.id === selected)
  const patch = list[selected] ?? { ...patchDefaults, x: cm(current?.x ?? 0), z: cm(current?.z ?? 0) }
  function fit(p: Point, avoid: readonly Point[] = taken) {
    if (Math.abs(p.x) > 20 || Math.abs(p.z) > 20) return
    const next = { ...patch, x: cm(p.x), z: cm(p.z) }
    const site = resolve(next)
    if (!site || avoid.some(o => distance(o, site) < .31) ||
      objects.blocker(site, .12, site.y, site.y + .3)) return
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
  for (let j = 0; j < 28; j++) {
    for (const sign of [-1, 1]) {
      const p = { x: -.52 + sign * (2.3 + j % 3 * 1.4), z: -.7 + (j * 3.1) % 7.7 }
      if (sites.length >= 16 || sites.some(other => distance(other, p) < 1.2) ||
        pieces.some(other => distance(other, p) < .95)) continue
      const found = fit(p)
      if (found) sites.push({ x: found.x, z: found.z })
    }
  }
  const board: Board = {
    valid: p => !!fit(p),
    footprint: { wide: .31, deep: .31 },
    volumes: [...objects.select(), ...taken.map(p => ({ ...p, radius: .31, bottom: 0, top: .3, layer: 'root' }))],
    blocker(p) {
      const near = taken.find(o => distance(o, p) < .31)
      if (near) return { ...near, radius: .31 }
      const site = resolve({ ...patch, ...p })
      return site && objects.blocker(p, .12, site.y, site.y + .3)
    },
    terrain, owner, opening: s.opening, selected, select, pieces, sites, socket: 'spore', snap: 13, glide: 15,
    maskKey: [bank.key, s.deer, s.xmasTrees, s.deerSize, s.deerKind, s.xmasKind, s.xmasWidth, selected, ...objects.select(['orbit']).flatMap(v => [v.x,v.z,v.box?.wide,v.box?.deep,v.bottom,v.top]), ...taken.flatMap(p => [p.x, p.z])].join(),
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
  const traits = (id: number, pos: Point): Patch => ({ ...patchDefaults, ...list[id], x: cm(pos.x), z: cm(pos.z) })
  function transform(ids: readonly number[], op: Transform) {
    const members = pieces.filter(p => ids.includes(p.id))
    const reserved = [...fixed, ...pieces.filter(p => !ids.includes(p.id))]
    const targets = formation(members, op, (_, target, accepted) => fit(target, [...reserved, ...accepted]))
    if (!targets) return
    const copy = list.slice()
    members.forEach(({ id }, i) => { copy[id] = traits(id, targets[i]!) })
    return { mushroomPatches: writePatches(copy) }
  }
  function duplicate(ids: readonly number[], locked: readonly number[]) {
    const members = pieces.filter(p => ids.includes(p.id))
    const empty = Array.from({length:patchLimit}, (_,id) => id)
      .filter(id => !pieces.some(p => p.id === id) && !locked.includes(id) && (id >= total && !list[id] || list[id] === null))
    if (!members.length || empty.length < members.length) return
    const reserved = [...fixed, ...pieces]
    for (let i=1; i<=48; i++) {
      const angle = i * 2.4, radius = .44 + .055*i
      const offset = { x: Math.cos(angle)*radius, z: Math.sin(angle)*radius }
      const targets = formation(members, {offset}, (_, target, accepted) => fit(target, [...reserved, ...accepted]))
      if (!targets) continue
      const copy = list.slice()
      members.forEach(({id}, j) => { copy[empty[j]!] = traits(id, targets[j]!) })
      return { mushroomPatches:writePatches(copy), fungi:Math.max(s.fungi, empty[members.length-1]!+1) }
    }
    return
  }
  function stroke(erase: boolean, locked: readonly number[]) {
    // Capture the visible set once. Never awaken a hidden automatic patch
    // when a new brush mark increases the population.
    const initial = Array<Point | null>(patchLimit).fill(null)
    for (const piece of pieces) initial[piece.id] = piece
    function brushState() {
      const slots = initial.slice()
      const edits = list.slice()
      const nearest = (p: Point) => {
        let index = -1, best = .42
        slots.forEach((q, i) => {
          if (!q) return
          const d = distance(q, p)
          if (d < best) { index = i; best = d }
        })
        return locked.includes(index) ? -1 : index
      }
      const free = () => slots.findIndex((p,i) => !p && !locked.includes(i) && !edits[i])
      const target = (p: Point) => fit(p, [...fixed, ...slots.flatMap(site => site ? [site] : [])])
      return {
        valid: (p: Point) => erase ? nearest(p) >= 0 : free() >= 0 && !!target(p),
        dab(p: Point, before: Partial<Settings>) {
          const slot = erase ? nearest(p) : free()
          if (slot < 0) return
          if (erase) {
            slots[slot] = null
            edits[slot] = null
          } else {
            const hit = target(p)
            if (!hit) return
            slots[slot] = hit
            edits[slot] = hit.next
          }
          return { mushroomPatches: writePatches(edits), fungi: Math.max(before.fungi ?? 0, slot + 1) }
        },
      }
    }
    board.maskKey += [erase, ...locked, s.mushroomPatches, s.fungi].join('/')
    board.sites = []
    board.valid = brushState().valid
    board.stroke = () => new Brush<Partial<Settings>>(.22, board.start, brushState().dab)
  }
  return { board, patch, current, change, arrange, transform, duplicate, stroke, manual: list[selected] !== undefined }
}

type Mode = 'Move' | 'Paint' | 'Erase' | 'Group'
export const freshTools = () => ({ mode: 'Move' as Mode, selected: [] as number[], locked: [] as number[] })
type Tools = ReturnType<typeof freshTools>

export function patchPanel(s: Settings, terrain: Terrain, selected: number, select: (i: number) => void,
  write: (value: Partial<Settings>) => void, close: () => void, owner: object | undefined,
  zoom: LandArea | undefined, setZoom: (area?: LandArea) => void,
  tools: Tools, set: (tools: Tools) => void) {
  const { board, patch, current, change, arrange, manual, stroke, transform, duplicate } = patchBoard(s, terrain, selected, select, owner)
  if (zoom) board.area = zoom
  const { mode, locked } = tools
  board.context = [mode, ...locked, zoom?.x, zoom?.z, zoom?.across, s.deer, s.xmasTrees,
    s.orbCount, s.orbAnchor, s.orbX, s.orbY, s.orbZ, s.orbRadius, s.orbYaw, s.orbClear].join('/')
  const toggle = (ids: number[], id: number) => ids.includes(id) ? ids.filter(x => x !== id) : [...ids,id]
  const ids = board.pieces.map(p => p.id)
  const group = tools.selected.filter(id => ids.includes(id) && !locked.includes(id))
  const lock = locked.includes(selected)
  if (mode === 'Paint' || mode === 'Erase') stroke(mode === 'Erase', locked)
  if (mode === 'Group') {
    board.highlighted = group
    board.select = id => { if (!locked.includes(id)) set({ ...tools, selected: toggle(group,id) }) }
    board.sites = []
    board.valid = () => true
    board.resolve = () => undefined
    board.maskKey += '/group'
  } else if (mode === 'Move' && lock) {
    board.resolve = () => undefined
    board.valid = () => false
    board.sites = []
    board.maskKey += '/locked'
  }
  const edit = (op: Transform, event: Event) => {
    const result = transform(group, op)
    if (result) write(result)
    flash(event.currentTarget as HTMLElement, !!result)
  }
  const memory = html`<placement-memory bank="grove" .read=${() => board.start}
    .recall=${(input: Partial<Settings>) => {
      if (locked.length || typeof input.mushroomPatches !== 'string' || typeof input.fungi !== 'number' || !Number.isInteger(input.fungi) ||
        input.fungi < 0 || input.fungi > 80) return false
      const saved = readPatches(input.mushroomPatches)
      const candidate = { ...s, fungi: input.fungi, mushroomPatches: input.mushroomPatches }
      for (const [id, entry] of saved.entries()) if (entry && id < input.fungi) {
        if (!patchBoard(candidate, terrain, id, () => {}).board.valid?.(entry)) return false
      }
      write({ mushroomPatches: input.mushroomPatches, fungi: input.fungi })
      return true
    }}></placement-memory>`
  const modes: Mode[] = ['Move','Paint','Erase','Group']
  const range = (label: string, key: 'count' | 'spread' | 'scale' | 'glow', min: number, max: number, value: string) =>
    html`<label>${label}<input type="range" min=${min} max=${max} .value=${String(patch[key])}
      @input=${(e: Event) => write(change({ ...patch, [key]: (e.target as HTMLInputElement).valueAsNumber }))}><output>${value}</output></label>`
  return html`<div class="patch-panel">
    <div class="patch-head"><strong aria-label="SHROOMZ">${shroomzMark}</strong>
      <button type="button" ?disabled=${!current && !zoom} aria-pressed=${!!zoom}
        @click=${() => setZoom(!zoom && current ? { x: current.x - 2.4, z: current.z - 2.4, across: 4.8 } : undefined)}>${zoom ? 'Whole' : 'Zoom'}</button>
      <button type="button" data-setting="mushroomPatches" aria-label="Done"
          aria-description="Return to the mushroom controls with your changes in place." @click=${close}>Done</button></div>
    <placement-map .board=${board}></placement-map>
    <div class="patch-controls">
      <div class="modes">${modes.map(m => html`<button type="button" aria-pressed=${mode === m}
        @click=${() => set({ ...tools, mode: m, selected: m === 'Group' ? ids : [] })}>${m}</button>`)}</div>
      ${mode !== 'Move' ? html`<div class="pads">${Array.from({length:patchLimit}, (_, id) =>
        html`<button type="button" ?data-lit=${ids.includes(id)} ?data-lock=${locked.includes(id)}
          aria-pressed=${mode === 'Group' ? group.includes(id) : locked.includes(id)}
          aria-label=${(mode === 'Group' ? 'Include patch ' : 'Lock patch ') + (id+1)}
          ?disabled=${!ids.includes(id) || mode === 'Group' && locked.includes(id)}
          @click=${() => set(mode === 'Group' ? { ...tools, selected: toggle(group,id) } : { ...tools, locked: toggle(locked,id) })}>
          ${String(id+1).padStart(2,'0')}</button>`)}</div>
        ${mode === 'Group' ? html`<div class="moves">
          ${([['↶',{angle:-15}],['↷',{angle:15}],['⇋',{mirror:true}],['−',{scale:.9}],['+',{scale:1.1}],
            ['←',{offset:{x:-.15,z:0}}],['↑',{offset:{x:0,z:-.15}}],['↓',{offset:{x:0,z:.15}}],['→',{offset:{x:.15,z:0}}]] as const)
            .map(([name,op], i) => html`<button type="button" ?disabled=${!group.length} aria-label=${['Rotate left','Rotate right','Mirror','Contract','Expand','Move left','Move up','Move down','Move right'][i]}
              @click=${(e: Event) => edit(op,e)}>${name}</button>`)}
          <button type="button" aria-label="Duplicate" ?disabled=${!group.length || group.length + ids.length > patchLimit}
            @click=${(e: Event) => {
              const copy = duplicate(group, locked)
              if (copy) write(copy)
              flash(e.currentTarget as HTMLElement, !!copy)
            }}>⧉</button>
        </div><div class="patch-actions"><button @click=${() => set({ ...tools, selected: group.length ? [] : ids })}>${group.length ? 'None' : 'All'}</button>
        <button ?disabled=${group.length < 2} @click=${(e: Event) => edit({scatter: Math.random},e)}>Shuffle</button>
        <button ?disabled=${!group.length} @click=${() => set({ ...tools, locked: [...locked,...group], selected: [] })}>Lock</button>
        <button ?disabled=${!locked.length} @click=${() => set({ ...tools, locked: [] })}>Unlock</button></div>` :
        html`<div class="patch-actions"><button ?disabled=${!ids.length} @click=${() => {
          const list = readPatches(s.mushroomPatches)
          for(let i=0;i<patchLimit;i++) if(!locked.includes(i)) list[i]=null
          write({ mushroomPatches: writePatches(list) })
        }}>Clear free</button><button @click=${() => set({ ...tools, locked: [] })}>Unlock</button></div>`}
        ${memory}` : html`
      <div class="patch-actions">
        <select aria-label="Patch" @change=${(e: Event) => { setZoom(); select((e.target as HTMLSelectElement).selectedIndex) }}>
          ${Array.from({ length: 16 }, (_, id) => html`<option ?selected=${id === selected}>Patch ${id+1}${board.pieces.some(p => p.id === id) ? '' : ' +'}</option>`)}
        </select>
        <button type="button" ?disabled=${!current || lock} @click=${() => write(change(null))}>Remove</button>
        <button type="button" ?disabled=${!manual || lock} @click=${() => write(change(undefined))}>Reset</button>
      </div>
      ${current && !lock ? html`<select aria-label="Patch species" @change=${(e: Event) => write(change({ ...patch, kind: (e.target as HTMLSelectElement).selectedIndex }))}>
        ${['Use grove kind', ...mushrooms].map((name, i) => html`<option ?selected=${patch.kind === i}>${name}</option>`)}
      </select>
      ${range('Cap limit', 'count', 1, 5, String(patch.count))}
      ${range('Spread', 'spread', 0, 256, patch.spread + ' mm')}
      ${range('Size', 'scale', 1, 15, patch.scale / 8 + '×')}
      ${range('Glow', 'glow', 0, 15, patch.glow / 8 + '×')}` : nothing}
      <div class="patch-actions">
        ${['Ring', 'Trail', 'Cluster'].map(name => html`<button type="button" ?disabled=${!!locked.length} @click=${() => { const result = arrange(name); if (result) write(result) }}>${name}</button>`)}
        <button type="button" ?disabled=${!s.mushroomPatches || !!locked.length} @click=${() => write({ mushroomPatches: '' })}>Auto</button>
      </div>`}
    </div>
  </div>`
}
