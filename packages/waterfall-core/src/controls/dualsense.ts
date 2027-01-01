import { senseFilters as filters } from '@waterfallsim/studio/controls/controllers/catalog'
import { crc32 } from '@waterfallsim/studio/app/crc32'
import { SenseReader } from '@waterfallsim/studio/controls/dualsense-input'
import { ControllerAudio } from '@waterfallsim/studio/controls/dualsense-haptics'
import type { SenseOutput } from '@waterfallsim/studio/controls/sense-types'

// Buttons and sticks still use the Gamepad API. Only the extended reports
// require a second, explicitly granted WebHID connection.
interface Collection {
  outputReports: readonly { reportId: number }[]
  children: readonly Collection[]
}
interface Pad extends EventTarget {
  vendorId: number
  productId: number
  collections: readonly Collection[]
  open(): Promise<void>
  close(): Promise<void>
  sendReport(report: number, data: Uint8Array): Promise<void>
  receiveFeatureReport(report: number): Promise<DataView>
}
interface HID extends EventTarget {
  requestDevice(options: { filters: typeof filters }): Promise<Pad[]>
}
const browserHid = () => (globalThis.navigator as (Navigator & { hid?: HID }) | undefined)?.hid
const hasReport = (groups: readonly Collection[], id: number): boolean =>
  groups.some(group => group.outputReports.some(r => r.reportId === id) || hasReport(group.children, id))
const quantize = (value: number, max: number) => Math.min(max, Math.max(0, Math.round(value))) || 0

// Feedback mode has ten travel zones. An isolated zone gives a tactile
// detent. For a spring, leave the first fifth free then increase the force.
function spring(data: Uint8Array, at: number, strength: number, stop?: number) {
  const peak = quantize(strength, 8)
  if (!peak) {
    data[at] = 0x05 // Explicit Off. Zero force in an enabled zone still pushes.
    return
  }
  data[at] = 0x21
  const view = new DataView(data.buffer, data.byteOffset + at)
  const zone = quantize(stop ?? 0, 8)
  view.setUint16(1, zone ? 1 << zone : 0x3fc, true)
  let levels = 0
  if (zone) levels = (peak - 1) << (3 * zone)
  else for (let i = 2; i < 10; i++) levels |= Math.round((i - 2) / 7 * (peak - 1)) << (3 * i)
  view.setUint32(3, levels, true)
}

/** Keep all speaker, microphone and player LED enable bits clear. */
function payload(frame: SenseOutput) {
  const data = new Uint8Array(47)
  data[0] = 0x0c
  spring(data, 10, frame.right, frame.rightStop)
  spring(data, 21, frame.left, frame.leftStop)
  data[2] = quantize((frame.weak ?? 0) * 255, 255)
  data[3] = quantize((frame.strong ?? 0) * 255, 255)
  if (data[2] || data[3]) data[0] = 0x0f // Compatible vibration, both motors
  if (frame.light) {
    data[1] = 0x04
    data.set(frame.light.map(v => quantize(v, 255)), 44)
  }
  return data
}

/** WebHID supplies the report ID separately. Bluetooth checksums the HID
 * output prefix and report ID, followed by all but the last four bytes. */
function packet(bluetooth: boolean, seq: number, data: Uint8Array) {
  if (!bluetooth) return { report: 2, data }
  const bytes = new Uint8Array(79)
  bytes.set([0xa2, 0x31, (seq & 15) << 4, 0x10])
  bytes.set(data, 4)
  new DataView(bytes.buffer).setUint32(75, crc32(bytes.subarray(0, 75)), true)
  return { report: 0x31, data: bytes.subarray(2) }
}

export function triggerReport(bluetooth: boolean, seq: number, left: number, right: number) {
  return packet(bluetooth, seq, payload({ left, right }))
}

const off = payload({ left: 0, right: 0 })

export class DualSenseTriggers {
  constructor(private readonly hapticsEnabled = true) {
    if (!hapticsEnabled) this.strength = 0
  }
  readonly haptics = new ControllerAudio()
  get usb() { return this.connected && !this.bluetooth }
  toggleHaptics() {
    if (!this.hapticsEnabled) return
    if (this.haptics.active || this.haptics.busy) this.haptics.close()
    else if (this.usb && !this.paused) void this.haptics.enable()
  }
  get supported() { return !!browserHid() }
  status = ''
  private opening = false
  private closing = false
  get busy() { return this.opening || this.closing }
  strength = 4
  private pad: Pad | undefined
  private bluetooth = false
  private sequence = 0
  private lightReady = 0
  private listeners: AbortController | undefined
  private limited = 0
  private suspended = false
  private blurred = false
  private reader = new SenseReader()
  private last: Uint8Array | undefined
  private written: Uint8Array | undefined
  private pending: Uint8Array | undefined
  private writing: Promise<void> | undefined
  private timeout = 0
  private generation = 0
  get connected() { return !!this.pad }
  get input() { return this.reader.read(performance.now()) }
  calibration = ''
  calibrate() {
    this.calibration = this.reader.calibrate(performance.now()) ? 'Gyro centered.' : 'Hold still and try again.'
  }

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
      this.lightReady = bluetooth ? performance.now() + 3400 : 0
      this.blurred = false
      this.reader = new SenseReader()
      this.listeners = new AbortController()
      const { signal } = this.listeners
      hid.addEventListener('disconnect', e => {
        if ((e as Event & { device: Pad }).device === pad) void this.disconnect('Disconnected', true)
      }, { signal })
      pad.addEventListener?.('inputreport', event => {
        if (this.paused) return
        const { reportId, data } = event as Event & { reportId: number; data: DataView }
        // Bluetooth ignores RGB during its pairing animation. The controller
        // clock is in thirds of a microsecond and can already be past it.
        if (this.lightReady && reportId === 0x31 && data.byteLength >= 77 &&
            !(data.getUint8(0) & 2) && data.getUint32(28, true) >= 10_200_000) this.lightReady = 0
        this.reader.receive(reportId, data, bluetooth, performance.now())
      }, { signal })
      window.addEventListener('blur', () => { this.blurred = true; this.release() }, { signal })
      window.addEventListener('focus', () => { this.blurred = false; this.refresh() }, { signal })
      window.addEventListener('pagehide', () => void this.disconnect(), { signal })
      document.addEventListener('visibilitychange', this.refresh, { signal })
      // Bluetooth starts with a short report lacking the IMU and touchpad.
      // Reading the calibration feature asks for extended input reports.
      if (bluetooth) void pad.receiveFeatureReport?.(5).catch(() => {})
      this.refresh()
      await this.writing
    } catch {
      if (generation === this.generation) await this.disconnect('Cannot open DualSense. Check access or try USB.')
    } finally {
      this.opening = false
    }
  }
  setStrength(value: number) {
    if (!this.hapticsEnabled || ![0, 2, 4, 6].includes(value)) return
    this.strength = value
    this.refresh()
  }
  update(suspended: boolean, limited: number) {
    if (this.suspended === suspended && limited === this.limited) return
    this.suspended = suspended
    this.limited = limited
    this.refresh()
  }
  private get paused() {
    return this.suspended || this.blurred || document.hidden || !document.hasFocus()
  }
  private release() {
    clearTimeout(this.timeout)
    this.haptics.silence()
    this.reader.clear()
    this.send(off)
  }
  private refresh = () => {
    if (!this.pad) return
    if (this.paused) return this.release()
    const force = this.strength
    this.output({
      left: force && force + (this.limited < 0 ? 2 : 0),
      right: force && force + (this.limited > 0 ? 2 : 0),
    })
  }
  output(frame: SenseOutput) {
    if (!this.pad || this.paused) return
    const next = this.hapticsEnabled
      ? payload(this.usb && this.haptics.play(frame) ? { ...frame, strong:0, weak:0 } : frame)
      : payload({ left: 0, right: 0, ...(frame.light && { light: frame.light }) })
    if (this.lightReady > performance.now()) next[1] = 0
    clearTimeout(this.timeout)
    // A stalled animation must not leave a short impact rumbling forever.
    if (next[2] || next[3]) this.timeout = setTimeout(() => {
      const quiet = next.slice()
      quiet[0] = 0x0c
      quiet[2] = quiet[3] = 0
      this.send(quiet)
    }, 150)
    this.send(next)
  }
  private async write(pad: Pad, next: Uint8Array) {
    if (this.bluetooth && next[1] && !this.written?.[1]) {
      // End the controller-owned animation before setting a custom color.
      const reset = new Uint8Array(47)
      reset[1] = 0x08
      const { report, data } = packet(true, this.sequence++, reset)
      await pad.sendReport(report, data)
      if (pad !== this.pad || this.paused) return
    }
    const bytes = next.slice()
    if (this.written?.[1] && !next[1]) bytes[1] = 0x08 // Release the light bar
    if (this.written?.[0] === 0x0f && !next[2] && !next[3] && !this.haptics.active) bytes[0] = 0x0f // Explicit zero
    this.written = next
    const { report, data } = packet(this.bluetooth, this.sequence++, bytes)
    return pad.sendReport(report, data)
  }
  private send(next: Uint8Array) {
    const pad = this.pad
    if (!pad || this.last?.every((byte, i) => byte === next[i])) return
    this.last = next
    this.pending = next
    if (this.writing) return
    // Keep at most one queued frame. If HID falls behind, send the current
    // state after the in-flight write instead of replaying stale impulses.
    const run = async () => {
      try {
        while (pad === this.pad && this.pending) {
          const data = this.pending
          this.pending = undefined
          await this.write(pad, data)
          if (pad === this.pad) this.status = this.paused ? 'Paused' : this.bluetooth ? 'Bluetooth' : 'USB'
        }
      } catch {
        if (pad === this.pad) void this.disconnect('Write failed. Try USB.')
      } finally {
        this.writing = undefined
      }
    }
    this.writing = run()
  }
  async disconnect(status = '', unplugged = false) {
    if (this.closing) return
    this.haptics.close()
    this.generation++
    clearTimeout(this.timeout)
    this.reader.clear()
    this.listeners?.abort()
    this.calibration = ''
    this.listeners = undefined
    const pad = this.pad
    this.pad = undefined
    this.last = this.pending = undefined
    this.status = status
    if (!pad) return
    this.closing = true
    try {
      if (this.writing) await this.writing
      if (!unplugged) await this.write(pad, off)
    } catch {
      this.status = 'Reset failed. Reconnect the controller.'
    } finally {
      this.written = undefined
      await pad.close().catch(() => {})
      this.closing = false
    }
  }
}
