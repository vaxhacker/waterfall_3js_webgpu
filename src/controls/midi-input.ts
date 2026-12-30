/** MIDI input only. No output port is opened and no system-exclusive access is requested. */
export const midiIcons = ['Keys', 'Pads', 'Faders', 'Knobs', 'Pedal', 'MIDI'] as const
export type MidiIcon = typeof midiIcons[number]
export function midiIcon(name: string): MidiIcon {
  if (/foot|pedal|fcb1010|stomp|pacer/i.test(name)) return 'Pedal'
  if (/launchkey|key|piano|mpk|oxygen|synth|keystation|microkorg|minilab|arturia.*lab/i.test(name)) return 'Keys'
  if (/pad|mpc|mpd|push|maschine|drum|grid|apc|sp-404/i.test(name)) return 'Pads'
  if (/fader|mix|mackie|x-touch|nanokontrol|midimix|launch control xl|bcf2000/i.test(name)) return 'Faders'
  if (/knob|dial|twister|bcr2000|encoder|launch control/i.test(name)) return 'Knobs'
  return 'MIDI'
}

export interface ControlSample { source: string; level: number }
/** One complete Web MIDI packet. Velocity-zero Note On is Note Off. Split the
 * centered 14-bit wheel like a stick, releasing the other direction first. */
export function midiSamples(port: number, data: ArrayLike<number>): ControlSample[] {
  const status = data[0], key = data[1], value = data[2]
  if (!Number.isInteger(port) || port < 1 || port > 99 || status === undefined ||
      !Number.isInteger(status) || status < 128 || status > 255) return []
  const prefix = 'midi:' + port + ':'
  const id = prefix + ((status & 15) + 1) + ':'
  const one = (suffix: string, level: number) => ({ source: id + suffix, level })
  const pulse = (source: string) => [{ source, level: 1 }, { source, level: 0 }]
  const type = status >> 4
  if (type === 15) {
    const transport = status === 250 ? 'start' : status === 251 ? 'continue' : status === 252 ? 'stop' : ''
    return transport && data.length === 1 ? pulse(prefix + '1:' + transport) : []
  }
  if (key === undefined || !Number.isInteger(key) || key < 0 || key > 127) return []
  if (type === 12 || type === 13) {
    if (data.length !== 2) return []
    return type === 12 ? pulse(id + 'program' + key) : [one('pressure', key / 127)]
  }
  if (data.length !== 3 || value === undefined || !Number.isInteger(value) || value < 0 || value > 127) return []
  if (type === 8 || type === 9) return [one('note' + key, type === 8 ? 0 : value / 127)]
  if (type === 10) return [one('poly' + key, value / 127)]
  if (type === 11) return [one('cc' + key, value / 127)]
  const bend = (value << 7) + key - 8192
  return [one(bend < 0 ? 'bend+' : 'bend-', 0), one(bend < 0 ? 'bend-' : 'bend+', Math.abs(bend) / (bend < 0 ? 8192 : 8191))]
}

interface Saved { id: string; port: number; icon: MidiIcon; enabled: boolean }
export interface MidiRow { port: number; icon: MidiIcon; name: string; connected: boolean; enabled: boolean }
type OpenInput = { input: MIDIInput; receive: (event: MIDIMessageEvent) => void }
export class MidiInputs {
  private access?: MIDIAccess
  private epoch = 0
  private slots: Saved[] = []
  private inputs = new Map<number, OpenInput>()
  private pending: ControlSample[] = []
  // Idle faders still have an absolute position to forget on disconnect.
  private readonly controls = new Map<string, 'held' | 'blocked' | 'idle'>()
  private observed = new Set<string>()
  /** Discovery includes user-operated messages, without recording values or timing. */
  sources() { return [...this.observed] }
  revision = 0
  requesting = false
  status = 'MIDI inputs off'
  get connected() { return !!this.access }
  get waiting() { return this.pending.length > 0 }
  constructor(private readonly release: (id: string) => void, private readonly save: () => void) {}
  /** This registry belongs only in local profile storage. Public snapshots omit port IDs. */
  serialize() { return this.slots.map(slot => ({ ...slot })) }
  restore(data: unknown) {
    if (this.connected || !Array.isArray(data) || data.length > 99) return
    const slots: Saved[] = []
    for (const row of data as Saved[]) {
      if (!row || typeof row.id !== 'string' || !Number.isInteger(row.port) || row.port < 1 || row.port > 99 ||
          slots.some(s => s.id === row.id || s.port === row.port) || !midiIcons.includes(row.icon) || typeof row.enabled !== 'boolean') return
      slots.push({ id: row.id, port: row.port, icon: row.icon, enabled: row.enabled })
    }
    this.slots = slots
  }
  describe(): MidiRow[] {
    return this.slots.map(({ port, icon, enabled }) => {
      const input = this.inputs.get(port)?.input
      return { port, name: input?.name || 'MIDI ' + port, connected: !!input, icon, enabled }
    })
  }
  configure(port: number, icon: MidiIcon, enabled: boolean) {
    const row = this.slots.find(item => item.port === port)
    if (!row || !midiIcons.includes(icon) || typeof enabled !== 'boolean') throw RangeError('Invalid MIDI port settings')
    row.icon = icon
    row.enabled = enabled
    if (!enabled) this.releasePort(port)
    this.revision++
    this.save()
  }
  async connect(request = () => navigator.requestMIDIAccess({ sysex: false })) {
    if (this.connected || this.requesting) return
    const epoch = ++this.epoch
    this.requesting = true
    this.status = 'Requesting MIDI inputs…'
    this.revision++
    try {
      const access = await request()
      if (epoch !== this.epoch) return
      this.access = access
      access.addEventListener('statechange', this.sync)
      this.sync()
    } catch {
      if (epoch !== this.epoch) return
      this.disconnect()
      this.status = 'MIDI access unavailable. Check browser permissions and use HTTPS or localhost.'
    } finally {
      if (epoch === this.epoch) this.requesting = false
      this.revision++
    }
  }
  private sync = () => {
    if (!this.access) return
    let changed = false
    for (const [port, {input}] of this.inputs) {
      if (this.access.inputs.get(input.id) !== input || input.state !== 'connected') this.detach(port)
    }
    for (const input of this.access.inputs.values()) {
      if (input.state !== 'connected') continue
      let slot = this.slots.find(item => item.id === input.id)
      if (!slot) {
        let port = 1
        while (this.slots.some(item => item.port === port)) port++
        if (port > 99) continue
        slot = { port, id: input.id, icon: midiIcon((input.manufacturer ?? '') + ' ' + (input.name ?? '')), enabled: true }
        this.slots.push(slot)
        changed = true
      }
      if (this.inputs.has(slot.port)) continue
      const row = slot
      const receive = (event: MIDIMessageEvent) => {
        if (row.enabled && event.data) this.enqueue(row.port, event.data)
      }
      this.inputs.set(row.port, {input, receive})
      input.addEventListener('midimessage', receive)
    }
    this.status = this.inputs.size ? this.inputs.size + ' MIDI input' + (this.inputs.size === 1 ? '' : 's') : 'Waiting for a MIDI controller'
    this.revision++
    if (changed) this.save()
  }
  /** Hosts can feed a native bridge or a test port through exactly the same decoder. */
  enqueue(port: number, data: ArrayLike<number>) {
    const samples = midiSamples(port, data)
    if (!samples.length) return
    if (this.pending.length + samples.length > 4096) {
      this.clear()
      return
    }
    this.pending.push(...samples)
  }
  /** Release a changed assignment now and wait for neutral before rearming. */
  blockHeld(matches: (source: string) => boolean) {
    for (const [source, state] of this.controls) if (state === 'held' && matches(source)) {
      this.controls.set(source, 'blocked')
      this.release(source)
    }
  }
  private forget(matches?: (source: string) => boolean) {
    for (const source of this.controls.keys()) if (!matches || matches(source)) {
      this.controls.delete(source)
      this.release(source)
    }
  }
  private deliver(sample: ControlSample, apply: (sample: ControlSample) => void) {
    const { source, level } = sample
    if (this.controls.get(source) === 'blocked') {
      if (!level) this.controls.delete(source)
      return
    }
    if (level && this.observed.size < 512) this.observed.add(source)
    this.controls.set(source, level ? 'held' : 'idle')
    apply(sample)
  }
  /** Drain inside the host frame so focus, modal and Learn checks happen
   * before a command can fire. A command may synchronously cancel the queue. */
  drain(apply: (sample: ControlSample) => void) {
    const pending = this.pending
    for (const sample of pending) {
      if (this.pending !== pending) break
      const { source, level } = sample
      if (source.endsWith(':cc123') || source.endsWith(':cc120')) {
        const prefix = source.slice(0, source.lastIndexOf(':') + 1)
        this.forget(id => id.startsWith(prefix + 'note') || id.startsWith(prefix + 'poly'))
      } else if (!level && source.includes(':note')) {
        // Note Off can be the last message for this key. Release its
        // pressure through the usual envelope, only if it had pressure.
        const pressure = source.replace(':note', ':poly')
        const state = this.controls.get(pressure)
        if (state === 'held' || state === 'blocked') this.deliver({ source: pressure, level: 0 }, apply)
      }
      if (this.pending === pending) this.deliver(sample, apply)
    }
    if (pending === this.pending) this.pending = []
  }
  private releasePort(port: number) {
    const prefix = 'midi:' + port + ':'
    this.pending = this.pending.filter(sample => !sample.source.startsWith(prefix))
    this.forget(id => id.startsWith(prefix))
  }
  clear() {
    this.pending = []
    this.forget()
  }
  private detach(port: number) {
    const entry = this.inputs.get(port)
    if (!entry) return
    this.inputs.delete(port)
    entry.input.removeEventListener('midimessage', entry.receive)
    this.releasePort(port)
  }
  disconnect() {
    this.epoch++
    this.requesting = false
    this.access?.removeEventListener('statechange', this.sync)
    delete this.access
    for (const port of this.inputs.keys()) this.detach(port)
    this.clear()
    this.observed.clear()
    this.status = 'MIDI inputs off'
    this.revision++
  }
}
