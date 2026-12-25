/** Where a shader multiplies one of its uniforms into a clock. */

const depthOf = { '(': 1, '[': 1, ')': -1, ']': -1 }
const closing = (text, open) => {
  let depth = 0, at = open
  do { depth += depthOf[text[at++]] ?? 0 } while (depth && at < text.length)
  return at
}
const opening = (text, close) => {
  let depth = 0, at = close
  do { depth -= depthOf[text[at--]] ?? 0 } while (depth && at >= 0)
  return at + 1
}
const parted = (text) => {
  const parts = ['']
  let depth = 0
  for (const c of text) {
    if (c === ',' && !depth) { parts.push(''); continue }
    depth += depthOf[c] ?? 0
    parts[parts.length - 1] += c
  }
  return parts
}
const word = /[\w.]/

/** A shader without its comments, and without spaces and line breaks around its signs. What follows reads products in this form only. */
export const packed = (text) => text.replace(/\/\/[^\n]*/g, '').replace(/\s*([-+*/=,:<>?|&(]|(?<![;{}])\))\s*/g, '$1')

/** The factor that ends right before this place, and the one that starts here. */
const factorBefore = (text, end) => {
  let at = end
  while (at > 0 && depthOf[text[at - 1]] === -1) at = opening(text, at - 1)
  while (at > 0 && word.test(text[at - 1])) at--
  return at
}
const factorAfter = (text, start) => {
  let at = start
  if (text[at] === '-') at++
  while (at < text.length) {
    if (word.test(text[at])) at++
    else if (depthOf[text[at]] === 1) at = closing(text, at)
    else break
  }
  return at
}

/** Everything a number is multiplied with, out through the brackets around it. */
const product = (text, from, to) => {
  const factors = []
  for (;;) {
    for (;;) {
      if (text[from - 1] === '*') {
        const start = factorBefore(text, from - 1)
        factors.push(text.slice(start, from - 1))
        from = start
      } else if (/[*/]/.test(text[to] ?? '')) {
        const end = factorAfter(text, to + 1)
        factors.push(text.slice(to + 1, end))
        to = end
      } else break
    }
    // Over a sum to the bracket around it, also that of a vector. Any other function
    // of the clock is another matter.
    let left = from, right = to
    while (left > 0 && !/[;{}=<>]/.test(text[left - 1]) && depthOf[text[left - 1]] !== 1) left = depthOf[text[left - 1]] === -1 ? opening(text, left - 1) : left - 1
    while (right < text.length && !/[;{}=<>]/.test(text[right]) && depthOf[text[right]] !== -1) right = depthOf[text[right]] === 1 ? closing(text, right) : right + 1
    if (text[left - 1] !== '(' || text[right] !== ')') return factors
    from = left - 1
    const [name] = text.slice(0, from).match(/[\w.]*$/)
    if (name && !/^vec[234]f$/.test(name)) return factors
    from -= name.length
    to = right + 1
  }
}

/** The argument of each function of fall-clock.wgsl that is a pace. */
const paces = { clockPaced: 1, clockCells: 1, clockAngle: 1, clockRounds: 1, clockWithin: 1, clockBetween: 2, fallScaled: 1, driftScaled: 1, drifting: 2 }

/** The clock of all that falls is the time of the scene at another pace. */
const functions = (text) => text.replaceAll('weightTime()', 'g.eye.w').split(/\n(?=(?:@\w+(?:\([^)]*\))?\s*)*fn )/)
const asNamed = (code) => Array.from(code.matchAll(/(?:let|var) (\w+)(?::f32)?=g\.eye\.w;/g), ([, name]) => name)
const parameters = (code) => /(?:^|\s)fn (\w+)\(([^)]*)\)/.exec(code.replace(/@\w+\([^)]*\)/g, ''))

/** The parameters that some caller in these shaders gives the time of the scene, by function. */
export const clocksHanded = (texts) => {
  const codes = texts.flatMap(functions), handed = {}
  const lists = new Map(codes.flatMap((code) => {
    const [, name, list] = parameters(code) ?? []
    return name ? [[name, list.split(',').map((each) => each.split(':')[0].trim())]] : []
  }))
  const calls = codes.flatMap((code) => {
    const [, own] = parameters(code) ?? [], named = asNamed(code)
    return Array.from(code.matchAll(/(?<![\w.]|fn )(\w+)\(/g)).filter(({ 1: name }) => lists.has(name)).map(({ 1: name, index }) => {
      const open = index + name.length
      return { own, named, name, parts: parted(code.slice(open + 1, closing(code, open) - 1)).map((part) => part.trim()) }
    })
  })
  for (let more = true; more;) {
    more = false
    for (const { own, named, name, parts } of calls) parts.forEach((part, i) => {
      const parameter = lists.get(name)[i]
      if (!parameter || handed[name]?.has(parameter) || !(part === 'g.eye.w' || named.includes(part) || handed[own]?.has(part))) return
      handed[name] = new Set([...handed[name] ?? [], parameter])
      more = true
    })
  }
  return handed
}

export const settingsInClocks = (text, handed = clocksHanded([text])) => functions(text).reduce(({ found, line }, code) => {
  const report = (clock, at, factor) => {
    const before = code.slice(0, at)
    const grown = (part, deep = 0) => part.replace(/(?<![.\w])([a-zA-Z_]\w*)\b(?!\()/g, (name) => {
      const given = deep < 6 && Array.from(before.matchAll(new RegExp(`(?:let|var) ${name}(?::\\w+)?=([^;]*);`, 'g'))).at(-1)
      return given ? `(${grown(given[1], deep + 1)})` : name
    })
    for (const [, setting] of grown(factor).matchAll(/\bg\.(\w+(?:\.\w+)?)/g))
      if (!setting.startsWith('eye.')) found.push({ line: line + before.split('\n').length, clock, setting })
  }
  const names = [...asNamed(code), ...handed[parameters(code)?.[1]] ?? []].map((name) => `(?<![.\\w])${name}\\b(?!:)`)
  for (const { 0: read, index } of code.matchAll(new RegExp(['\\bg\\.eye\\.w\\b', ...names].join('|'), 'g')))
    for (const factor of product(code, index, index + read.length)) report('scene', index, factor)
  for (const [name, at] of Object.entries(paces)) for (const { index } of code.matchAll(new RegExp(`(?<!fn )\\b${name}\\(`, 'g'))) {
    const open = index + name.length
    report('falls', index, parted(code.slice(open + 1, closing(code, open) - 1))[at] ?? '')
  }
  return { found, line: line + code.split('\n').length }
}, { found: [], line: 0 }).found
