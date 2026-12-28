import { crc32 } from '../crc32'

// The Gamepad API supplies input. Only the optional trigger motors use WebHID.
const filters = [0x0ce6, 0x0df2].map(productId => ({ vendorId: 0x054c, productId }))
interface Collection {
  outputReports: readonly { reportId: number }[]
  children: readonly Collection[]
}
interface Pad {
  vendorId: number
  productId: number
  collections: readonly Collection[]
  open(): Promise<void>
  close(): Promise<void>
  sendReport(report: number, data: Uint8Array): Promise<void>
}
interface HID extends EventTarget {
  requestDevice(options: { filters: typeof filters }): Promise<Pad[]>
}
const browserHid = () => (globalThis.navigator as (Navigator & { hid?: HID }) | undefined)?.hid
const hasReport = (groups: readonly Collection[], id: number): boolean =>
  groups.some(group => group.outputReports.some(r => r.reportId === id) || hasReport(group.children, id))

// Feedback mode has ten travel zones. Keep the beginning of the pull free,
// then increase resistance towards the stop. Each active zone stores force − 1.
function spring(data: Uint8Array, at: number, peak: number) {
  if (!peak) {
    data[at] = 0x05 // Explicit Off. Zero force in an enabled zone still pushes.
    return
  }
  data[at] = 0x21
  const view = new DataView(data.buffer, data.byteOffset + at)
  view.setUint16(1, 0x3fc, true)
  let levels = 0
  for (let i = 2; i < 10; i++) levels |= Math.round((i - 2) / 7 * (peak - 1)) << (3 * i)
  view.setUint32(3, levels, true)
}

/** WebHID supplies the report ID separately. Bluetooth also checks the HID
 * output prefix and report ID, followed by all but the last four bytes. */
export function triggerReport(bluetooth: boolean, seq: number, left: number, right: number) {
  const report = bluetooth ? 0x31 : 0x02
  const bytes = new Uint8Array(bluetooth ? 79 : 47)
  const data = bluetooth ? bytes.subarray(2) : bytes
  const at = bluetooth ? 2 : 0
  data[at] = 0x0c // Only L2 and R2. Leave audio, rumble and LEDs alone.
  spring(data, at + 10, right)
  spring(data, at + 21, left)
  if (bluetooth) {
    bytes.set([0xa2, report, (seq & 15) << 4, 0x10])
    new DataView(bytes.buffer).setUint32(75, crc32(bytes.subarray(0, 75)), true)
  }
  return { report, data }
}

export class DualSenseTriggers {
  get supported() { return !!browserHid() }
  status = ''
  private opening = false
  private closing = false
  get busy() { return this.opening || this.closing }
  strength = 4
  private pad: Pad | undefined
  private bluetooth = false
  private sequence = 0
  private listeners: AbortController | undefined
  private last = -1
  private limited = 0
  private suspended = false
  private writing: Promise<void> | undefined
  private generation = 0
  get connected() { return !!this.pad }

  // Called directly by the Connect button. No silent reconnect on page load.
  async connect() {
    const hid = browserHid()
    if (!hid || this.busy || this.pad) return
    const generation = ++this.generation
    this.opening = true
    this.status = 'Choose a DualSense'
    try {
      const [pad] = await hid.requestDevice({ filters })
      if (generation !== this.generation) return
      if (!pad) { this.status = 'No controller chosen'; return }
      if (!filters.some(f => f.vendorId === pad.vendorId && f.productId === pad.productId))
        throw Error('Unsupported controller')
      const bluetooth = hasReport(pad.collections, 0x31)
      if (!bluetooth && !hasReport(pad.collections, 2)) throw Error('Missing output report')
      await pad.open()
      if (generation !== this.generation) return await pad.close()
      this.pad = pad
      this.sequence = 0
      this.bluetooth = bluetooth
      this.listeners = new AbortController()
      const { signal } = this.listeners
      hid.addEventListener('disconnect', e => {
        if ((e as Event & { device: Pad }).device === pad) void this.disconnect('Disconnected', true)
      }, { signal })
      window.addEventListener('blur', this.release, { signal })
      window.addEventListener('focus', this.refresh, { signal })
      window.addEventListener('pagehide', () => void this.disconnect(), { signal })
      document.addEventListener('visibilitychange', this.refresh, { signal })
      this.refresh()
      await this.writing
    } catch {
      if (generation === this.generation) await this.disconnect('Cannot open DualSense. Check access or try USB.')
    } finally {
      this.opening = false
    }
  }
  setStrength(value: number) {
    if (![2, 4, 6].includes(value)) return
    this.strength = value
    this.refresh()
  }
  update(suspended: boolean, limited: number) {
    if (this.suspended === suspended && limited === this.limited) return
    this.suspended = suspended
    this.limited = limited
    this.refresh()
  }
  private release = () => this.send(0, 0)
  private refresh = () => {
    if (!this.pad) return
    if (document.hidden || !document.hasFocus() || this.suspended) return this.release()
    const force = this.strength
    this.send(force + (this.limited < 0 ? 2 : 0), force + (this.limited > 0 ? 2 : 0))
  }
  private write(pad: Pad, left: number, right: number) {
    const { report, data } = triggerReport(this.bluetooth, this.sequence++, left, right)
    return pad.sendReport(report, data)
  }
  private send(left: number, right: number) {
    const pad = this.pad, key = left * 16 + right
    if (!pad || this.last === key) return
    this.last = key
    const run = async () => {
      if (pad !== this.pad || key !== this.last) return
      try {
        await this.write(pad, left, right)
        if (pad === this.pad) this.status = key ? this.bluetooth ? 'Bluetooth' : 'USB' : 'Paused'
      } catch {
        if (pad === this.pad) void this.disconnect('Write failed. Try USB.')
      }
    }
    // A late write must never put the springs back after Off.
    const current = this.writing ? this.writing.then(run) : run()
    this.writing = current
    void current.then(() => { if (current === this.writing) this.writing = undefined })
  }
  async disconnect(status = '', unplugged = false) {
    if (this.closing) return
    this.generation++
    this.listeners?.abort()
    this.listeners = undefined
    const pad = this.pad
    this.pad = undefined
    this.last = -1
    this.status = status
    if (!pad) return
    this.closing = true
    try {
      if (this.writing) await this.writing
      if (!unplugged) await this.write(pad, 0, 0)
    } catch {
      this.status = 'Reset failed. Reconnect the controller.'
    } finally {
      await pad.close().catch(() => {})
      this.closing = false
    }
  }
}
