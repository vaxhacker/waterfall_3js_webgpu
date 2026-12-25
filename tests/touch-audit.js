// What a finger meets in one window: how large each target is, where a swipe
// cannot scroll, and which sliders there are. It runs in the page and changes
// no setting. touch-check.mjs loads it.
window.touchAudit = (() => {
  const deep = (x, y) => {
    let el = document.elementFromPoint(x, y)
    while (el?.shadowRoot) {
      const inner = el.shadowRoot.elementFromPoint(x, y)
      if (!inner || inner === el) break
      el = inner
    }
    return el
  }
  const up = el => el.assignedSlot ?? el.parentElement ?? (el.getRootNode() instanceof ShadowRoot ? el.getRootNode().host : null)
  const chain = el => { const out = []; for (let a = el; a; a = up(a)) out.push(a); return out }
  const all = (root, out = []) => {
    for (const el of root.children ?? []) {
      out.push(el)
      if (el.shadowRoot) all(el.shadowRoot, out)
      all(el, out)
    }
    return out
  }
  const everything = root => [root, ...(root.shadowRoot ? all(root.shadowRoot) : []), ...all(root)]
  const roles = new Set(['button', 'slider', 'tab', 'option', 'switch', 'menuitem', 'menuitemradio', 'treeitem', 'link', 'checkbox', 'radio', 'spinbutton', 'combobox', 'gridcell'])
  const interactive = el => {
    const n = el.localName
    if (n === 'button' || n === 'select' || n === 'textarea' || n === 'summary' || (n === 'a' && el.hasAttribute('href'))) return true
    if (n === 'input') return el.type !== 'hidden'
    if (roles.has(el.getAttribute('role'))) return true
    return el.hasAttribute('tabindex') && el.tabIndex >= 0 && !el.shadowRoot
  }
  const shown = el => {
    if (!el.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) return false
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }
  const label = el => (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent || el.id || el.localName).trim().replace(/\s+/g, ' ').slice(0, 46)
  const host = el => { const r = el.getRootNode(); return r instanceof ShadowRoot ? r.host.localName : '' }
  const belongs = (hit, el) => {
    if (!hit) return false
    if (chain(hit).includes(el)) return true
    // Since finger-drag.ts, a finger beside a slider takes it too, in its row.
    const row = customElements.get('finger-reading') && chain(hit).find(a => a.matches('flow-slider, audio-fader, designer-dial, step-slider'))
    if (row && row === el.getRootNode().host && el === row.shadowRoot.querySelector('input[type=range]') && !interactive(hit) && !hit.closest('button, [popover]')) return true
    const l = hit.closest?.('label')
    return !!l && l.control === el
  }
  const reach = (el, x, y, dx, dy) => {
    let d = 0
    for (; d < 60; d++) {
      const px = x + dx * (d + 1), py = y + dy * (d + 1)
      if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight || !belongs(deep(px, py), el)) break
    }
    return d
  }
  function targets(root) {
    const out = []
    for (const el of everything(root).filter(interactive).filter(shown)) {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue
      const before = chain(el).map(a => [a, a.scrollTop, a.scrollLeft])
      let r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || !belongs(deep(x, y), el)) {
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
        r = el.getBoundingClientRect()
        x = r.left + r.width / 2
        y = r.top + r.height / 2
      }
      let hit = deep(x, y), ok = belongs(hit, el)
      // A large control can be partly behind something at its centre.
      if (!ok) for (const [fx, fy] of [[.2, .5], [.8, .5], [.5, .2], [.5, .8]]) {
        const px = r.left + r.width * fx, py = r.top + r.height * fy
        if (belongs(deep(px, py), el)) { ok = true; x = px; y = py; break }
      }
      for (const [a, t, l] of before) {
        const s = getComputedStyle(a)
        if ((a.scrollTop !== t && /hidden|clip/.test(s.overflowY)) || (a.scrollLeft !== l && /hidden|clip/.test(s.overflowX))) { a.scrollTop = t; a.scrollLeft = l }
      }
      let w = Math.round(r.width), h = Math.round(r.height)
      if (ok) {
        w = 1 + reach(el, x, y, -1, 0) + reach(el, x, y, 1, 0)
        h = 1 + reach(el, x, y, 0, -1) + reach(el, x, y, 0, 1)
      }
      const row = { kind: el.localName + (el.localName === 'input' ? ':' + el.type : ''), role: el.getAttribute('role') ?? undefined, name: label(el), host: host(el), w, h }
      if (!ok) row.covered = hit ? hit.localName + ' in ' + host(hit) : 'outside'
      if (/^(input|select|textarea)$/.test(el.localName) && el.type !== 'range') row.font = parseFloat(getComputedStyle(el).fontSize)
      out.push(row)
    }
    return out
  }
  const scroller = el => chain(el).find(a => /auto|scroll/.test(getComputedStyle(a).overflowY) && a.scrollHeight > a.clientHeight + 1)
  /** Share of the window where an upward swipe cannot scroll it. */
  function blocked(root, step = 8) {
    const r = root.getBoundingClientRect()
    let n = 0, stop = 0
    for (let y = Math.max(0, r.top) + step / 2; y < Math.min(innerHeight, r.bottom); y += step)
      for (let x = Math.max(0, r.left) + step / 2; x < Math.min(innerWidth, r.right); x += step) {
        const el = deep(x, y)
        if (!el || !chain(el).includes(root)) continue
        const to = scroller(el)
        if (!to) continue
        n++
        for (const a of chain(el)) {
          const t = getComputedStyle(a).touchAction
          if (t !== 'auto' && t !== 'manipulation' && !/pan-y|pan-up|pan-down/.test(t)) { stop++; break }
          if (a === to) break
        }
      }
    return n ? Math.round(1000 * stop / n) / 10 : 0
  }
  function small(root) {
    let n = 0, tiny = 0
    for (const el of everything(root)) if (shown(el)) for (const t of el.childNodes) if (t.nodeType === 3 && t.data.trim()) {
      n++
      if (parseFloat(getComputedStyle(el).fontSize) < 11) tiny++
    }
    return { n, tiny }
  }
  /** The part of the window that scrolls the most. */
  function long(root) {
    let best
    for (const el of everything(root)) if (shown(el) && /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1
      && (!best || el.clientHeight * el.clientWidth > best.clientHeight * best.clientWidth)) best = el
    return best
  }
  const wide = root => everything(root).filter(el => shown(el) && /auto|scroll/.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > innerWidth * .8).length
  const ranges = root => everything(root).filter(el => el.localName === 'input' && el.type === 'range' && !el.disabled && shown(el))
  // What a window does under a finger, for touch-check.mjs --hands. It counts
  // the events and messages that a press sends out.
  let sent = 0
  const listen = () => {
    const wrap = (proto, name, count) => {
      const real = proto[name]
      proto[name] = function (...given) { if (count(...given)) sent++; return real.apply(this, given) }
    }
    wrap(EventTarget.prototype, 'dispatchEvent', event => event instanceof CustomEvent && !/^(hint|get-|setting-facts|prepare-|focus-)/.test(event.type))
    wrap(MessagePort.prototype, 'postMessage', () => true)
    wrap(AudioScheduledSourceNode.prototype, 'start', () => true)
    wrap(Element.prototype, 'setPointerCapture', () => true)
  }
  const heard = () => { const n = sent; sent = 0; return n }
  /** Drawings and pads that keep a finger, each with two places on it. */
  function surfaces(root) {
    const found = new Map(), r = root.getBoundingClientRect()
    for (let y = Math.max(0, r.top) + 8; y < Math.min(innerHeight, r.bottom); y += 12)
      for (let x = Math.max(0, r.left) + 8; x < Math.min(innerWidth, r.right); x += 12) {
        const el = deep(x, y)
        if (!el || !chain(el).includes(root) || (el.localName === 'input' && el.type === 'range' && getComputedStyle(el).touchAction !== 'none')) continue
        const none = chain(el).find(a => getComputedStyle(a).touchAction === 'none')
        if (!none || none === root || /^(studio-window|window-)/.test(host(el))) continue
        const list = found.get(none) ?? []
        list.push([x, y])
        found.set(none, list)
      }
    return [...found].filter(([, points]) => points.length > 1).map(([el, points]) => ({
      name: `${label(el)} in ${host(el)}`, a: points[Math.floor(points.length * .3)], b: points[Math.floor(points.length * .72)],
    }))
  }
  return { listen, heard, surfaces, deep, chain, everything, targets, blocked, small, long, wide, ranges, label, host, shown }
})()
