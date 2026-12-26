;(() => {
  const root = document.getElementById('wf-listening'),
    $ = (s) => root.querySelector(s),
    stage = $('.stage'),
    mic = $('.mic'),
    play = $('.play'),
    verb = $('.verb'),
    places = [...root.querySelectorAll('.positions button')],
    points = [
      [9, 0],
      [8, 5],
      [2, 9],
    ],
    data = JSON.parse(document.getElementById('response').textContent)
  const takes = JSON.parse(document.getElementById('takes').textContent)
  const picker = $('select')
  for (const { name } of takes) picker.add(new Option(name))
  picker.hidden = takes.length === 1
  let x = 8,
    y = 5,
    wet = false,
    ctx,
    source,
    filter,
    pan,
    direct,
    mix,
    analyser,
    room,
    timer,
    running = false,
    drag = null,
    last = ''

  const bound = (v, n) => Math.max(0, Math.min(n, Math.round(v)))
  function draw() {
    const w = stage.clientWidth,
      h = stage.clientHeight,
      u = 26 + (x * (w - 52)) / 16,
      v = 0.35 * h + (y * (0.65 * h - 25)) / 10,
      p = data.grid[y * 17 + x]
    mic.style.left = `${u}px`
    mic.style.top = `${v}px`
    $('.rays line').setAttribute('x2', u)
    $('.rays line').setAttribute('y2', v)
    $('.rays path').setAttribute(
      'd',
      `M${u} ${v} L${0.06 * w} ${0.55 * h} L${0.45 * w} ${0.53 * h} L${0.94 * w} ${0.54 * h} L${u} ${v}`,
    )
    stage.classList.toggle('live', wet)
    verb.setAttribute('aria-pressed', wet)
    $('.tag').textContent = wet ? 'Hidden Sanctuary · Model' : `${takes[picker.selectedIndex].name} · Stereo`
    $('.dist').textContent = wet
      ? `${p[0].toFixed(1)} m from falls`
      : `${x === 8 ? 'Centre' : `${Math.abs(x - 8) * 12.5}% ${x < 8 ? 'left' : 'right'}`} · ${y < 3 ? 'Near' : y < 7 ? 'Mid' : 'Far'}`
    $('.echo').textContent = wet
      ? `First return ${Math.min(...[2, 5, 8, 11, 14, 17].filter((i) => p[i + 1] > 0).map((i) => p[i])).toFixed(1)} ms`
      : 'Dry'
    places.forEach((b, i) => {
      b.setAttribute('aria-pressed', x === points[i][0] && y === points[i][1])
    })
    if (!source) return
    const t = ctx.currentTime
    pan.pan.setTargetAtTime(p[1] * 0.82, t, 0.03)
    filter.frequency.setTargetAtTime(16500 / (1 + 0.26 * p[0]), t, 0.03)
    direct.gain.setTargetAtTime((1.1 / (1 + 0.15 * p[0])) * (wet ? 0.83 : 1), t, 0.03)
    const key = [wet, x, y].join()
    if (key === last) return
    clearTimeout(timer)
    last = key
    timer = setTimeout(() => changeRoom(p), drag === null ? 0 : 75)
  }
  function changeRoom(p) {
    const t = ctx.currentTime
    if (room) {
      const old = room,
        previous = source
      old.g.gain.setTargetAtTime(0, t, 0.018)
      setTimeout(() => {
        previous.disconnect(old.c)
        old.c.disconnect()
        old.g.disconnect()
      }, 160)
      room = null
    }
    if (!wet) return
    const rate = ctx.sampleRate,
      imp = ctx.createBuffer(2, Math.ceil(rate * (data.decay + 0.16)), rate)
    for (let ch = 0; ch < 2; ch++) {
      const a = imp.getChannelData(ch)
      for (let i = 2; i < p.length; i += 3) {
        const n = Math.round((rate * p[i]) / 1000)
        if (n < a.length) a[n] += p[i + 1] * Math.sqrt(0.5 * (1 + (ch ? 1 : -1) * p[i + 2]))
      }
      let seed = 73 + ch,
        l = 0
      for (let n = 0; n < a.length - rate * 0.025; n++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        l += (seed / 2147483648 - 1 - l) * (1 - Math.exp((-6.283 * data.cutoff) / rate))
        a[n + Math.floor(rate * 0.025)] += 0.026 * l * Math.exp((-6.91 * n) / (rate * data.decay))
      }
    }
    const c = ctx.createConvolver(),
      g = ctx.createGain()
    c.normalize = false
    c.buffer = imp
    g.gain.value = 0
    source.connect(c).connect(g).connect(mix)
    g.gain.setTargetAtTime(0.66, t, 0.02)
    room = { c, g }
  }
  function move(e) {
    const r = stage.getBoundingClientRect()
    x = bound(((e.clientX - r.left - 26) * 16) / (r.width - 52), 16)
    y = bound(((e.clientY - r.top - 0.35 * r.height) * 10) / (0.65 * r.height - 25), 10)
    draw()
  }
  stage.onpointerdown = (e) => {
    if (e.button || drag !== null) return
    drag = e.pointerId
    stage.setPointerCapture(drag)
    mic.focus({ preventScroll: true })
    if (!mic.contains(e.target)) move(e)
  }
  stage.onpointermove = (e) => {
    if (e.pointerId === drag) move(e)
  }
  stage.onlostpointercapture = (e) => {
    if (drag === e.pointerId) {
      drag = null
    }
  }
  mic.onkeydown = (e) => {
    const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (d) {
      e.preventDefault()
      x = bound(x + d[0], 16)
      y = bound(y + d[1], 10)
      draw()
    }
  }
  places.forEach((b, i) => {
    b.onclick = () => {
      ;[x, y] = points[i]
      draw()
    }
  })
  verb.onclick = () => {
    wet = !wet
    draw()
  }
  const samples = new Float32Array(512)
  let frame
  function meter() {
    if (!running) {
      $('.meter em').style.width = '0%'
      return
    }
    analyser.getFloatTimeDomainData(samples)
    let energy = 0
    for (const v of samples) energy += v * v
    $('.meter em').style.width = `${Math.min(100, Math.sqrt(energy / samples.length) * 970)}%`
    frame = requestAnimationFrame(meter)
  }
  // Keep the same position when comparing a recording with its local mix.
  let generation = 0, started = 0, position = 0
  async function listen() {
    const current = ++generation,
      index = picker.selectedIndex
    play.disabled = true
    try {
      ctx ??= new AudioContext()
      await ctx.resume()
      if (!source) {
        const b = await ctx.decodeAudioData(Uint8Array.from(atob(takes[index].audio), (c) => c.charCodeAt(0)).buffer)
        if (current !== generation) return
        const k = Math.round(0.1 * b.sampleRate)
        for (let ch = 0; ch < b.numberOfChannels; ch++) {
          const a = b.getChannelData(ch)
          for (let i = 0; i < k; i++) a[i] = a[i] * (i / k) + a[b.length - k + i] * (1 - i / k)
        }
        source = ctx.createBufferSource()
        source.buffer = b
        source.loop = true
        source.loopEnd = (b.length - k) / b.sampleRate
        filter = ctx.createBiquadFilter()
        filter.Q.value = -3
        pan = ctx.createStereoPanner()
        direct = ctx.createGain()
        mix = ctx.createGain()
        mix.gain.value = 0.58
        analyser = ctx.createAnalyser()
        source.connect(filter).connect(pan).connect(direct).connect(mix).connect(analyser).connect(ctx.destination)
        position %= source.loopEnd
        started = ctx.currentTime - position
        source.start(0, position)
        draw()
      }
      running = true
      play.textContent = 'Ⅱ Pause'
      cancelAnimationFrame(frame)
      meter()
    } catch (error) {
      console.error(error)
      if (current === generation) play.textContent = 'Audio unavailable'
    } finally {
      if (current === generation) play.disabled = false
    }
  }

  play.onclick = async () => {
    if (!running) return listen()
    running = false
    await ctx.suspend()
    play.textContent = '▶ Play'
  }
  picker.onchange = () => {
    const restart = running || play.disabled
    generation++
    clearTimeout(timer)
    if (source) {
      position = (ctx.currentTime - started) % source.loopEnd
      source.stop()
      if (room) {
        source.disconnect(room.c)
        room.c.disconnect()
        room.g.disconnect()
        room = null
      }
      source.disconnect(filter)
      analyser.disconnect()
      source = null
    }
    running = false
    last = ''
    draw()
    if (restart) listen()
  }
  draw()
  new ResizeObserver(draw).observe(stage)
})()
