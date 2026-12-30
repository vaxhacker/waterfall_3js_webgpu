import assert from 'node:assert/strict'

// Exercise the production Web MIDI listener and frame drain, including port
// isolation. Nothing here calls navigator or asks for a physical device.
export async function inputBench(MidiInputs) {
  const port = id => Object.assign(new EventTarget(), { id, name: 'Keys', state: 'connected' })
  const a = port('one'),
    b = port('two')
  const access = Object.assign(new EventTarget(), {
    inputs: new Map([
      [a.id, a],
      [b.id, b],
    ]),
  })
  const released = []
  const inputs = new MidiInputs(
    key => released.push(key),
    () => {},
  )
  await inputs.connect(async () => access)
  assert.equal(inputs.describe().length, 2)
  const send = (device, bytes) => {
    device.dispatchEvent(Object.assign(new Event('midimessage'), { data: Uint8Array.from(bytes) }))
  }
  const drain = () => {
    const values = []
    inputs.drain(({ source, level }) => values.push([source, level]))
    return values
  }
  const data = { sweep: [], transport: [], isolation: [], replays: [] }
  for (let ch = 1; ch <= 16; ch++) {
    const prefix = 'midi:1:' + ch + ':'
    const events = new Map()
    const expect = (bytes, ...values) => {
      send(a, bytes)
      const actual = drain()
      assert.deepEqual(
        actual,
        values.map(([id, v]) => [prefix + id, v]),
        String(bytes),
      )
      const type = bytes[0] >> 4
      events.set(type, (events.get(type) ?? 0) + 1)
    }
    for (let k = 0; k < 128; k++) {
      const v = 127 - k
      expect([143 + ch, k, v], ['note' + k, v / 127])
      expect([127 + ch, k, k], ['note' + k, 0])
      expect([143 + ch, k, 0], ['note' + k, 0])
      expect([159 + ch, k, v], ['poly' + k, v / 127])
      expect([175 + ch, k, v], ['cc' + k, v / 127])
      expect([191 + ch, k], ['program' + k, 1], ['program' + k, 0])
      expect([207 + ch, k], ['pressure', k / 127])
    }
    for (const [lo, hi, sign, level] of [
      [0, 0, '-', 1],
      [127, 63, '-', 1 / 8192],
      [0, 64, '+', 0],
      [1, 64, '+', 1 / 8191],
      [127, 127, '+', 1],
    ]) {
      expect([223 + ch, lo, hi], ['bend' + (sign === '+' ? '-' : '+'), 0], ['bend' + sign, level])
    }
    data.sweep.push({
      channel: ch,
      packets: [...events.values()].reduce((a, b) => a + b, 0),
      byStatus: Object.fromEntries(events),
    })
    inputs.clear()
    released.length = 0
  }
  for (const [status, op] of [
    [250, 'start'],
    [251, 'continue'],
    [252, 'stop'],
  ]) {
    send(a, [status])
    const samples = drain()
    const id = 'midi:1:1:' + op
    assert.deepEqual(samples, [
      [id, 1],
      [id, 0],
    ])
    data.transport.push({ status, samples })
  }
  data.ignored = [
    [],
    [248],
    [240, 1, 247],
    [144, 60],
    [144, 60, 128],
    [192, 1, 2],
    [176, 255, 0],
    [252, 1],
    [0, 12, 14],
  ]
  for (const bytes of data.ignored) {
    send(a, bytes)
    assert.deepEqual(drain(), [])
  }
  for (const control of [120, 123]) {
    // Two ports and two channels hold the same pitch. Panic is local.
    send(a, [144, 60, 100])
    send(a, [160, 60, 72])
    send(a, [159, 60, 127])
    send(b, [144, 60, 83])
    assert.equal(drain().length, 4)
    send(a, [176, control, 0])
    assert.deepEqual(drain(), [['midi:1:1:cc' + control, 0]])
    const panic = released.splice(0)
    assert.deepEqual(panic, ['midi:1:1:note60', 'midi:1:1:poly60'])
    send(b, [144, 64, 87])
    b.state = 'disconnected'
    access.dispatchEvent(new Event('statechange'))
    const detached = released.splice(0)
    assert.deepEqual(detached, ['midi:2:1:note60'])
    assert.deepEqual(drain(), [])
    b.state = 'connected'
    access.dispatchEvent(new Event('statechange'))
    send(b, [144, 64, 87])
    assert.deepEqual(drain(), [['midi:2:1:note64', 87 / 127]])
    inputs.configure(1, 'Keys', false)
    const disabled = released.splice(0)
    assert.deepEqual(disabled, ['midi:1:16:note60'])
    send(a, [144, 60, 127])
    send(b, [144, 64, 0])
    assert.deepEqual(drain(), [['midi:2:1:note64', 0]])
    inputs.configure(1, 'Keys', true)
    inputs.clear()
    assert.deepEqual(released, [])
    data.isolation.push({ control, panic, detached, disabled })
  }
  // Replay the score's program, controller and note packets through the
  // registered listener. The control adapter tracks keys, not voice IDs.
  function replay(id, trials) {
    const counts = []
    for (const trial of trials) {
      const packets = trial.packets.map(packet => packet.slice(1))
      const expected = []
      for (const bytes of packets) {
        const [status, key, val] = bytes,
          ch = (status & 15) + 1
        const address = 'midi:1:' + ch + ':'
        if (status >= 192 && status < 208)
          expected.push([address + 'program' + key, 1], [address + 'program' + key, 0])
        else if (status >= 176 && status < 192) expected.push([address + 'cc' + key, val / 127])
        else {
          assert(status >= 128 && status < 160)
          expected.push([address + 'note' + key, status < 144 ? 0 : val / 127])
        }
        send(a, bytes)
      }
      const actual = drain()
      assert.deepEqual(actual, expected, id + ' ' + trial.name)
      inputs.clear()
      assert(
        !released.splice(0).some(key => key.includes(':note')),
        'Stuck input after ' + id + ' ' + trial.name,
      )
      counts.push({ name: trial.name, packets: packets.length, samples: actual.length })
    }
    data.replays.push({ id, counts })
  }
  function finish() {
    inputs.disconnect()
    send(a, [144, 60, 110])
    assert.deepEqual(drain(), [])
    return data
  }
  return { replay, finish }
}
