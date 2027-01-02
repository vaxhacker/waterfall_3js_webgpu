// Run in the vintage browser fixture. Compare both sides of a real EQ
// trim against an independent pass through one nonlinear board.
export async function eqPlusOrder() {
  const { analogStage, audioNodes, createInsert, deviceKeys, vintageUnits, starting, vintagePlan, makeVintage } = window.eq
  const rate = 48000, n = 4096, trim = 10 ** (-6 / 20)
  const u = vintageUnits[0]
  const v = { id: u.id, on: true, values: { ...starting(u), ...u.example, drive: 18 } }
  const input = Float32Array.from({ length: n }, (_, i) => .37 * Math.sin(.045 * i) + .08 * Math.sin(.92 * i))
  function process(x) {
    const y = new Float32Array(n)
    makeVintage(rate, vintagePlan(v, rate)).process(0, x, undefined, y, new Float32Array(n))
    return y
  }
  const error = (x, y) => Math.max(...x.map((value, i) => Math.abs(value - y[i])))
  const dry = input.map(x => x * trim)
  const early = process(input).map(x => x * trim)
  const late = process(dry)
  const difference = error(early, late)
  if (!(difference > .001)) throw Error('Order probe cannot distinguish the two positions')
  let worst = 0, paths = 0
  for (const id of ['Field', 'TapeA', 'TapeB', 'Master']) {
    const k = deviceKeys(id)
    for (const [scenario, expected] of [
      ['legacy', early], ['both banks', early], ['first', early], ['last', late], ['bypass', dry], ['removed', dry],
    ]) {
      const ctx = new OfflineAudioContext(2, n, rate)
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(2, n, rate)
      src.buffer.getChannelData(0).set(input)
      const tone = id === 'Master' ? analogStage(audioNodes(ctx), id, src) : undefined
      const rack = createInsert(id, tone?.output ?? src, ctx.destination)
      const order = scenario === 'legacy' || scenario === 'removed' ? ['EQ']
        : scenario === 'first' ? ['EQ+', 'EQ'] : ['EQ', 'EQ+']
      const s = {
        effectChains: { [id]: order },
        vintageEQ: scenario === 'legacy' || scenario === 'both banks' ? { [id]: v } : null,
        vintageFX: scenario === 'legacy' ? null : { [id]: { 'EQ+': { ...v, on: scenario !== 'bypass' } } },
        [k.audioEqBypass]: 0, [k.audioEqTrim]: -6, [k.audioEqMix]: 100,
      }
      if (tone) {
        tone.update(s)
        rack.updateMaster(s, order)
      } else rack.update(s)
      await Promise.all([tone?.ready, rack.ready])
      if (order.includes('EQ+') && !rack.tap('EQ+', () => {})) throw Error('Missing EQ+ meter')
      src.start()
      const out = await ctx.startRendering()
      const miss = error(expected, out.getChannelData(0))
      if (!(miss < 2e-5)) throw Error([id, scenario, 'EQ+ order error', miss].join(' '))
      worst = Math.max(worst, miss)
      paths++
      rack.close()
      tone?.close()
    }
  }
  return { paths, difference, worst }
}

// Test the actual inline element at the available device width. A narrow
// instrument window can sit on a desktop, regardless of pointer type.
export async function eqPlusGeometry() {
  const { vintageUnits, starting, boards } = window.eq
  const panel = document.createElement('vintage-panel')
  panel.setAttribute('inline', '')
  panel.track = 'Master'
  panel.effect = 'EQ+'
  document.body.append(panel)
  const measures = []
  try {
    for (const width of [250, 290, 350, 480, 650, 900, 1140]) {
      panel.style.width = `${width}px`
      let minGap = Infinity, minCenter = Infinity, minReadout = Infinity, minSwitch = Infinity
      let knobs = 0, maxOverflow = 0
      for (const u of vintageUnits) {
        panel.fx = { Master: { 'EQ+': { id: u.id, on: true, values: starting(u) } } }
        await panel.updateComplete
        const root = panel.shadowRoot
        const rect = el => el.getBoundingClientRect()
        if (root.querySelector('svg, .scope, .options[open]'))
          throw Error(u.id + ' should open as a knob strip')
        const picker = rect(root.querySelector('select.model'))
        if (root.querySelectorAll('select.model option').length !== vintageUnits.length)
          throw Error(u.id + ' missing circuit choices')
        const options = root.querySelector('.options')
        options.open = true
        const switches = u.dials.filter(d => d.key === 'color' || d.key === 'pre')
        for (const d of switches) {
          const buttons = root.querySelectorAll(`.control.stops[data-key="${d.key}"] button`)
          if (buttons.length !== d.stops.length || [...buttons].some((button, i) =>
            button.textContent !== d.titles[i] || button.getAttribute('aria-pressed') !== String(d.stops[i] === d.start)
            || !rect(button).width || button.scrollWidth > button.clientWidth + 1))
            throw Error([u.id, width, d.label, 'missing, mislabelled or clipped stop'].join(' '))
        }
        for (const d of u.dials) {
          if (d.key === 'core' && !boards[u.id].iron) continue
          const control = root.querySelector('[data-key="' + d.key + '"]')
          if (!control || !rect(control).width || root.querySelectorAll('[data-key="' + d.key + '"]').length !== 1)
            throw Error([u.id, width, d.key, 'missing or duplicate control'].join(' '))
          if (d.stops && !switches.includes(d)) {
            const select = control.querySelector('select')
            if (select.options.length !== d.stops.length || Number(select.value) !== d.start)
              throw Error([u.id, width, d.key, 'wrong stops'].join(' '))
          }
        }
        const boxes = [...root.querySelectorAll('.control i')].map(rect)
        const reads = [...root.querySelectorAll('.control .read')].map(rect)
        const controls = root.querySelectorAll('.control:not(.stops)')
        if (controls.length !== boxes.length || boxes.length !== reads.length)
          throw Error(`${u.id} missing a knob or readout`)
        for (const [i, readout] of reads.entries()) {
          const marks = controls[i].querySelector('.ends')
          if (!marks) continue
          if (rect(marks).top < boxes[i].bottom - 1 || readout.top - rect(marks).bottom < 4)
            throw Error([u.id, width, 'crowded scale', i, rect(marks).top - boxes[i].bottom, readout.top - rect(marks).bottom].join(' '))
        }
        const power = rect(root.querySelector('.power'))
        // The power switch can wrap to the line below the circuit on phones.
        minSwitch = Math.min(minSwitch, Math.max(power.left - picker.right, power.top - picker.bottom))
        knobs += boxes.length
        for (const [i, a] of boxes.entries()) {
          for (let j = i + 1; j < boxes.length; j++) {
            const b = boxes[j]
            if (Math.abs(a.top - b.top) > 1) continue
            minCenter = Math.min(minCenter, b.x + b.width / 2 - a.x - a.width / 2)
            // Toggle handles can travel 11 pixels beyond their rail.
            minGap = Math.min(minGap, b.left - a.right - (a.width < 50 ? 11 : 0) - (b.width < 50 ? 11 : 0))
            minReadout = Math.min(minReadout, reads[j].left - reads[i].right)
          }
        }
        const overflow = panel.scrollWidth - panel.clientWidth
        maxOverflow = Math.max(maxOverflow, overflow)
        if (boxes.length + switches.length < 9 || overflow > 1 || minGap < 6 || minReadout < 4 || minSwitch < 7)
          throw Error(JSON.stringify({ model: u.id, width, overflow, minGap, minReadout, minSwitch, knobs }))
        options.open = false
      }
      measures.push({ width, knobs, minGap, minCenter, minReadout, minSwitch, maxOverflow })
    }
    return measures
  } finally {
    panel.remove()
  }
}
