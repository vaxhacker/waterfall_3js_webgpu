import type { Contact, SenseInput } from '@waterfallsim/studio/controls/sense-types'

function point(data: DataView, at: number): Contact | undefined {
  const id = data.getUint8(at)
  if (id & 0x80) return
  const x = data.getUint16(at + 1, true) & 0xfff
  const y = data.getUint16(at + 2, true) >> 4
  return { id, x: Math.min(1, x / 1919), y: Math.min(1, y / 1079) }
}

// Nominal DualSense gyro sensitivity, with a small stationary dead band.
function rate(raw: number) {
  return Math.abs(raw) < 12 ? 0 : raw / 16
}

/** Accept full motion reports only. WebHID has stripped the report ID.
 * Keep the latest packet, then decode it at the app's display rate. */
export class SenseReader {
  private packet: DataView | undefined
  private time = -Infinity
  private held = 7
  private x = 0
  private y = 0
  private z = 0
  private level = 0

  receive(report: number, data: DataView, bluetooth: boolean, now: number) {
    if (bluetooth ? report !== 0x31 || data.byteLength < 77 : report !== 1 || data.byteLength < 63) return
    const at = bluetooth ? 1 : 0
    // Do not interpret a Bluetooth audio packet as a gesture.
    if (bluetooth && (data.getUint8(0) & 2)) return
    if (now - this.time > 150) this.held = 7
    this.time = now
    this.packet = bluetooth ? new DataView(data.buffer, data.byteOffset + at, 63) : data
    // A finger or trigger held on connect or refocus must release before
    // taking a picture, pouring, changing a tool or starting a gesture.
    if (this.held) {
      if (data.getUint8(at + 4) < 12) this.held &= ~1
      if (data.getUint8(at + 5) < 12) this.held &= ~2
      if (data.getUint8(at + 32) & data.getUint8(at + 36) & 0x80) this.held &= ~4
    }
  }

  clear() {
    this.packet = undefined
    this.held = 7
  }

  calibrate(now: number) {
    const data = this.packet
    if (!data || now - this.time > 150) return false
    const x = data.getInt16(15, true), y = data.getInt16(17, true), z = data.getInt16(19, true)
    // Reject a moving calibration instead of creating permanent drift.
    if (Math.hypot(x, y, z) > 80) return false
    this.x = x
    this.y = y
    this.z = z
    this.level = bankAngle(data)
    return true
  }

  read(now: number): SenseInput | undefined {
    const data = this.packet
    if (!data || now - this.time > 150) return
    const input: SenseInput = {
      left: this.held & 1 ? 0 : data.getUint8(4) / 255,
      right: this.held & 2 ? 0 : data.getUint8(5) / 255,
      pitch: rate(data.getInt16(15, true) - this.x),
      yaw: rate(this.y - data.getInt16(17, true)),
      roll: rate(this.z - data.getInt16(19, true)),
      bank: bankAngle(data) - this.level,
    }
    if (!(this.held & 4)) {
      const first = point(data, 32), second = point(data, 36)
      if (first) input.touch = first
      if (second) {
        if (first) input.second = second
        else input.touch = second
      }
    }
    return input
  }
}

// In the controller's Y-up frame, a right bank lowers its positive X side.
function bankAngle(data: DataView) {
  const x = data.getInt16(21, true), y = data.getInt16(23, true)
  return Math.hypot(x, y) < 1024 ? 0 : Math.atan2(-x, y) * 180 / Math.PI
}
