import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/controls/dualsense'
    export { SenseReader } from './src/controls/dualsense-input'` },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
})
const { DualSenseTriggers, SenseReader, triggerReport } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

function report(bluetooth = false) {
  const reportId = bluetooth ? 0x31 : 1
  const data = new DataView(new ArrayBuffer(82), 3, bluetooth ? 77 : 63)
  const common = new DataView(data.buffer, data.byteOffset + Number(bluetooth), 63)
  common.setInt16(23, 8192, true)
  common.setUint32(27, 12_000_000, true)
  common.setUint8(32, 0x80)
  common.setUint8(36, 0x80)
  return { reportId, data, common }
}

for (const bt of [false, true]) test(`DualSense ${bt ? 'Bluetooth' : 'USB'} motion, pressure, touch, neutral and expiry`, () => {
  const reader = new SenseReader()
  const { reportId, data, common } = report(bt)
  const receive = time => reader.receive(reportId, data, bt, time)
  common.setUint8(4, 255)
  common.setUint8(32, 2)
  receive(0)
  assert.equal(reader.read(1).left, 0)
  assert.equal(reader.read(1).touch, undefined)
  common.setUint8(4, 0)
  common.setUint8(32, 128)
  receive(2)
  common.setUint8(4, 255)
  common.setUint8(5, 120)
  common.setInt16(15, 160, true)
  common.setInt16(17, -80, true)
  common.setInt16(19, 320, true)
  common.setInt16(21, -5793, true)
  common.setInt16(23, 5793, true)
  common.setUint8(32, 17)
  common.setUint8(36, 98)
  common.setUint8(37, 0x7f)
  common.setUint8(38, 0x77)
  common.setUint8(39, 0x43)
  receive(3)
  assert.deepEqual(reader.read(4), {
    pitch:10, yaw:5, roll:-20, bank:45, left:1, right:120/255,
    touch:{ id:17, x:0, y:0 }, second:{ id:98, x:1, y:1 },
  })
  common.setUint8(32, 0x80)
  receive(6)
  assert.equal(reader.read(7).touch.id, 98)
  assert.equal(reader.read(7).second, undefined)
  assert.equal(reader.read(200), undefined)
  receive(201)
  assert.equal(reader.read(202).left, 0)
  assert.equal(reader.read(202).touch, undefined)
  reader.clear()
  reader.receive(1, new DataView(new ArrayBuffer(9)), bt, 203)
  reader.receive(bt ? 1 : 0x31, data, bt, 204)
  assert.equal(reader.read(205), undefined)
})

test('DualSense recenters only while still, and ignores Bluetooth audio packets', () => {
  const reader = new SenseReader()
  const { reportId, data, common } = report(true)
  data.setUint8(0, 2)
  reader.receive(reportId, data, true, 0)
  assert.equal(reader.read(1), undefined)
  data.setUint8(0, 1)
  common.setInt16(15, 16, true)
  common.setInt16(21, -1500, true)
  reader.receive(reportId, data, true, 2)
  assert.ok(reader.read(3).bank > 0)
  assert.equal(reader.calibrate(4), true)
  assert.equal(reader.read(5).pitch, 0)
  assert.equal(reader.read(5).bank, 0)
  common.setInt16(15, 176, true)
  reader.receive(reportId, data, true, 6)
  assert.equal(reader.calibrate(7), false)
  assert.equal(reader.read(8).pitch, 10)
})

const settle = () => new Promise(setImmediate)
async function connect(t, bluetooth = false) {
  const hid = new EventTarget(), window = new EventTarget(), document = new EventTarget()
  document.hasFocus = () => true
  const reports = [], features = []
  const pad = Object.assign(new EventTarget(), {
    vendorId: 0x054c, productId: 0x0ce6,
    collections: [{ outputReports: [{ reportId:bluetooth ? 0x31 : 2 }], children:[] }],
    async open() {}, async close() {},
    async sendReport(reportId, data) { reports.push({ reportId, data }) },
    async receiveFeatureReport(id) { features.push(id) },
  })
  hid.requestDevice = async () => [pad]
  const restore = []
  for (const [key, value] of Object.entries({ navigator:{ hid }, window, document })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable:true, value })
    restore.push(() => old ? Object.defineProperty(globalThis, key, old) : Reflect.deleteProperty(globalThis, key))
  }
  const ds = new DualSenseTriggers()
  t.after(async () => { await ds.disconnect(); for (const undo of restore) undo() })
  await ds.connect()
  assert.deepEqual(features, bluetooth ? [5] : [])
  const input = () => pad.dispatchEvent(Object.assign(new Event('inputreport'), report(bluetooth)))
  input()
  assert.equal(ds.input.pitch, 0)
  return { ds, pad, window, reports, input }
}

for (const bt of [false, true]) test(`DualSense ${bt ? 'Bluetooth' : 'USB'} detents, motors, light bar and release`, async t => {
  const { ds, reports, window, input } = await connect(t, bt)
  const frame = { left:2, right:5, rightStop:6, weak:1, strong:.5, light:[250, 85, 130] }
  ds.output(frame)
  await settle()
  const count = reports.length
  ds.output(frame)
  await settle()
  assert.equal(reports.length, count)
  const at = bt ? 2 : 0
  const { reportId, data } = reports.at(-1)
  assert.equal(reportId, bt ? 0x31 : 2)
  assert.deepEqual([...data.slice(at, at + 4)], [15, 4, 255, 128])
  assert.deepEqual([...data.slice(at + 44, at + 47)], frame.light)
  assert.deepEqual([...data.slice(at + 10, at + 13)], [0x21, 64, 0])
  assert.equal(Buffer.from(data).readUInt32LE(at + 13), 4 << 18)
  assert.ok(!data.slice(at + 4, at + 10).some(Boolean))
  assert.ok(!data.slice(at + 32, at + 44).some(Boolean))
  if (bt) {
    assert.equal(reports.at(-2).data[at + 1], 8)
    let crc = -1
    for (const byte of [0xa2, reportId, ...data.slice(0, -4)]) {
      crc ^= byte
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    assert.equal(Buffer.from(data).readUInt32LE(73), ~crc >>> 0)
  }
  window.dispatchEvent(new Event('blur'))
  await settle()
  assert.deepEqual([...reports.at(-1).data.slice(at, at + 4)], [15, 8, 0, 0])
  assert.equal(reports.at(-1).data[at + 10], 5)
  input()
  assert.equal(ds.input, undefined)
  ds.output(frame)
  await settle()
  assert.equal(reports.length, count + 1)
  window.dispatchEvent(new Event('focus'))
  await settle()
  assert.equal(ds.input, undefined)
  input()
  assert.ok(ds.input)
  await ds.disconnect()
  input()
  assert.equal(ds.input, undefined)
})

test('a stalled frame stops vibration without clearing the light or detents', async t => {
  const { ds, reports } = await connect(t)
  ds.output({ left:4, right:2, leftStop:4, weak:.45, light:[11, 22, 33] })
  await new Promise(resolve => setTimeout(resolve, 200))
  const quiet = reports.at(-1).data
  assert.deepEqual([...quiet.slice(0, 4)], [15, 4, 0, 0])
  assert.equal(quiet[22], 16)
  assert.deepEqual([...quiet.slice(44)], [11, 22, 33])
})

test('a slow connection drops intermediate reports and never replays an impulse after disconnect', async t => {
  const { ds, pad, reports } = await connect(t)
  let finish
  const send = pad.sendReport
  pad.sendReport = async (...args) => {
    await send(...args)
    if (!finish) await new Promise(resolve => { finish = resolve })
  }
  ds.output({ left:1, right:4, strong:1 })
  await settle()
  for (let i = 0; i < 80; i++) ds.output({ left:3, right:3, strong:i/80 })
  ds.output({ left:6, right:4 })
  finish()
  await settle()
  assert.equal(reports.length, 3)
  assert.equal(reports.at(-1).data[0], 15)
  assert.equal(reports.at(-1).data[3], 0)
  await ds.disconnect()
  assert.deepEqual(reports.at(-1).data, triggerReport(false, 0, 0, 0).data)
})
