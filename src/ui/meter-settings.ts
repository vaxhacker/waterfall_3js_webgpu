import type { MeterInput } from '../audio/meter-kernel'
import type { MeterOptions } from '../audio/meter-session'

export const panels = ['Levels', 'Minimal', 'History', 'RMS values', 'Goniometer', 'Loudness', 'LU values'] as const
export type Panel = typeof panels[number]
export const colors = {
  Night: { glass:'#07181b', ink:'#e1eee7', grid:'#345155', left:'#70edc1', right:'#75caff',
    warm:'#ffcc72', hot:'#ff7667', scope:'#9cfaab', averageInk:'#c7a5ff' },
  Day: { glass:'#edf2e9', ink:'#112d39', grid:'#a7bab9', left:'#007e68', right:'#135bc0',
    warm:'#aa5c00', hot:'#b82737', scope:'#00754f', averageInk:'#7732b0' },
  Amber: { glass:'#1b1310', ink:'#fff3d3', grid:'#654939', left:'#ffd084', right:'#ff9564',
    warm:'#fff3a9', hot:'#ff5948', scope:'#ffe585', averageInk:'#e4b0ff' },
}
export type Ink = keyof typeof colors.Night
export const choices = {
  matrix:['L/R','M/S','M−3/S','M−6/S','Mono'], weight:['Flat','A','C','K'], peak:['sample','truePeak','ppm1','ppm2'],
  average:['rms','vu'], dynamics:['Crest','Range','Loudness'], channels:['Both','First','Second'],
  psr:['TP 3s','SP 3s','TP decay','SP decay'], dialogue:['Off','Estimate','Mark'],
  plot:['Sum / difference','Lissajous'], density:['½×','1×','2×'], stroke:['Line','Dot'],
} as const
export const ranges = {
  integration:[50,2000,10], hold:[0,10,.1], fallout:[1,80,1],
  reference:[-36,0,1], vuRef:[-36,0,1], span:[12,108,1], top:[-24,12,1], overload:[-36,6,.5],
  seconds:[1,120,1], target:[-48,0,.1], limit:[-18,3,.1], luSpan:[12,96,1], luTop:[-24,12,1],
  zoom:[.25,4,.05], fade:[.05,5,.05], brightness:[10,100,1], dim:[5,100,1], tail:[0,60,1],
  crestLow:[0,24,1], crestHigh:[1,42,1], rangeLow:[0,24,1], rangeHigh:[1,42,1],
  size:[75,160,5],
} as const
export const switches = {
  aes17:false, latch:false, link:false, fixed:false, relative:false, live:true, resetOnPlay:false,
  autoStop:true, log:true, infinity:false, combined:true, wave:true, peaks:true, dynamic:true,
  m:true, s:true, i:true, tp:true, d:false, keep:false,
}
type ChoiceValues = { [K in keyof typeof choices]: typeof choices[K][number] }
export type MeterSettings = MeterInput & MeterOptions & ChoiceValues & typeof switches &
  Record<keyof typeof ranges, number> & typeof colors.Night & { visible: Panel[] }

export const factory: MeterSettings = {
  ...colors.Night, ...switches,
  visible:['Levels','Goniometer','LU values'],
  matrix:'L/R', weight:'Flat', peak:'truePeak', average:'rms', integration:300,
  dynamics:'Crest', channels:'Both', reference:0, vuRef:-18, span:60, top:6, overload:0,
  hold:1.5, fallout:24, seconds:30, crestLow:6, crestHigh:14, rangeLow:4, rangeHigh:10,
  target:-23, limit:-1, gate:10, psr:'TP 3s', dialogue:'Off', luSpan:54, luTop:3,
  plot:'Sum / difference', density:'1×', stroke:'Line', zoom:1, fade:.45, brightness:86, dim:35, tail:0, size:100,
}
export const deliveries = {
  'EBU R128':[-23,-1], 'ATSC A/85':[-24,-2], Spotify:[-14,-1], 'Apple Music':[-16,-1],
  'Podcast · stereo':[-16,-1], 'Podcast · mono':[-19,-1], 'Streaming · quiet':[-18,-2],
} as const
export const builtins: Record<string, MeterSettings> = {
  'Studio':factory,
  'Compact':{ ...factory, visible:['Minimal'] },
  'Loudness review':{ ...factory, dynamics:'Loudness', visible:['Loudness','LU values'] },
  'Stereo check':{ ...factory, visible:['Goniometer','RMS values'], matrix:'M/S' },
  'Dynamics':{ ...factory, dynamics:'Range', visible:['History','RMS values'] },
  'All panels':{ ...factory, visible:[...panels] },
}
for (const reference of [-12,-14,-20]) {
  builtins['K' + reference] = { ...factory, reference, weight:'K', aes17:true, visible:['Levels','History'] }
}
export function names(c: MeterSettings) {
  return c.matrix === 'Mono' ? ['Mono'] : c.matrix === 'L/R' ? ['L','R'] : ['M','S']
}
export function channelList(c: MeterSettings): (0 | 1)[] {
  return c.matrix === 'Mono' || c.channels === 'First' ? [0] : c.channels === 'Second' ? [1] : [0,1]
}
export const reference = (c: MeterSettings) => c.average === 'vu' ? c.vuRef : c.reference
export const levelUnit = (c: MeterSettings) => c.average === 'vu' ? 'VU' : c.reference ? 'dBr' : 'dBFS'
export const luUnit = (c: MeterSettings) => c.relative ? 'LU' : 'LUFS'
export const levelOffset = (c: MeterSettings, lu: boolean) => lu ? (c.relative ? c.target : 0) : reference(c)
export const delivery = (c: MeterSettings) => Object.entries(deliveries)
  .find(([, [t, p]]) => t === c.target && p === c.limit && c.gate === 10)?.[0] ?? 'Custom'

export function cleanSettings(value: unknown): MeterSettings {
  const clean = { ...factory }
  if (!value || typeof value !== 'object') return clean
  const data = value as Record<string, unknown>
  for (const [key, [min,max]] of Object.entries(ranges)) {
    const n = data[key]
    if (typeof n === 'number' && Number.isFinite(n)) clean[key as keyof typeof ranges] = Math.max(min, Math.min(n, max))
  }
  for (const [key, list] of Object.entries(choices)) {
    if ((list as readonly unknown[]).includes(data[key])) Object.assign(clean, { [key]: data[key] })
  }
  for (const key of Object.keys(switches)) {
    if (typeof data[key] === 'boolean') clean[key as keyof typeof switches] = data[key]
  }
  for (const key of Object.keys(colors.Night)) {
    const hex = data[key]
    if (typeof hex === 'string' && /^#[\da-f]{6}$/i.test(hex)) clean[key as Ink] = hex
  }
  if (data.gate === 0 || data.gate === 8) clean.gate = data.gate
  if (Array.isArray(data.visible)) {
    const picks = [...new Set(data.visible.filter(v => panels.includes(v)))]
    if (picks.length) clean.visible = picks
  }
  clean.crestHigh = Math.max(clean.crestLow + 1, clean.crestHigh)
  clean.rangeHigh = Math.max(clean.rangeLow + 1, clean.rangeHigh)
  return clean
}

const storage = 'waterfallsim.meters.v1'
export class MeterLibrary {
  readonly saved = new Map<string, MeterSettings>()
  readonly favorites = new Set<string>()
  start = 'Studio'
  private original?: string | null
  conflict = false
  constructor(raw?: string | null) {
    try {
      const source = raw === undefined ? localStorage.getItem(storage) : raw
      const data = JSON.parse(source ?? '{}')
      if (!data || typeof data !== 'object' || Array.isArray(data) ||
          ('saved' in data && (!data.saved || typeof data.saved !== 'object' || Array.isArray(data.saved))) ||
          ('favorites' in data && !Array.isArray(data.favorites))) return
      for (const [name, config] of Object.entries(data.saved ?? {})) {
        if (this.available(name)) this.saved.set(name, cleanSettings(config))
      }
      if (Array.isArray(data.favorites)) for (const name of data.favorites) if (this.get(name)) this.favorites.add(name)
      if (this.get(data.start)) this.start = data.start
      this.original = source
    } catch { /* Session-only in private browsing. */ }
  }
  get(name: string) {
    return typeof name === 'string' && Object.hasOwn(builtins, name) ? builtins[name] : this.saved.get(name)
  }
  available(name: string) {
    return name.trim().length > 0 && name.length <= 48 && !Object.hasOwn(builtins, name)
  }
  list() {
    return [...Object.keys(builtins), ...this.saved.keys()].sort((a,b) =>
      Number(this.favorites.has(b)) - Number(this.favorites.has(a)) || a.localeCompare(b))
  }
  // Replay only this tab's changes against the latest saved copy. A failed
  // write keeps the previous baseline and all local edits for the next try.
  private merge(raw: string | null) {
    if (this.original === undefined) return
    if (this.original === raw) return this
    const before = new MeterLibrary(this.original), latest = new MeterLibrary(raw)
    if (latest.original === undefined) return
    const changedDefault = this.start !== before.start
    if (changedDefault && latest.start !== before.start && latest.start !== this.start) return
    const names = new Set([...before.saved.keys(), ...this.saved.keys(), ...before.favorites, ...this.favorites])
    for (const name of names) {
      const original = JSON.stringify(before.saved.get(name)), config = this.saved.get(name)
      const edited = original !== JSON.stringify(config)
      const starred = this.favorites.has(name), toggled = starred !== before.favorites.has(name)
      if (!edited && !toggled && !(changedDefault && name === this.start)) continue
      // A deleted or replaced workspace may now mean something different.
      if (original !== JSON.stringify(latest.saved.get(name))) return
      if (edited) {
        if (config) latest.saved.set(name, config)
        else {
          if (latest.start === name && before.start !== name) return
          if (latest.favorites.has(name) && !before.favorites.has(name)) return
          latest.saved.delete(name)
        }
      }
      if (toggled) {
        if (starred) latest.favorites.add(name)
        else latest.favorites.delete(name)
      }
    }
    if (changedDefault) latest.start = this.start
    return latest
  }
  persist() {
    this.conflict = false
    try {
      const merged = this.merge(localStorage.getItem(storage))
      if (!merged) {
        this.conflict = true
        return false
      }
      const raw = JSON.stringify({ saved:Object.fromEntries(merged.saved), favorites:[...merged.favorites], start:merged.start })
      localStorage.setItem(storage, raw)
      this.original = raw
      if (merged !== this) {
        this.saved.clear()
        this.favorites.clear()
        for (const [name, config] of merged.saved) this.saved.set(name, config)
        for (const name of merged.favorites) this.favorites.add(name)
        this.start = merged.start
      }
      return true
    } catch { return false }
  }
}
