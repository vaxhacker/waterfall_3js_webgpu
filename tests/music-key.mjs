/** For tests that walk the templates of a panel without a browser: `html` there
 * returns { strings, values }. */

/** A Lit binding by name, so adding an attribute or a listener cannot move it. */
export function binding({ strings, values }, name) {
  return values[strings.findIndex(s => s.endsWith(` ${name}=`))]
}

/** The push buttons that keyButton drew in a template and all templates inside it.
 * `mark` holds the attributes by name. `press` is what a click does. */
export function drawnKeys(view) {
  const found = []
  const words = part =>
    Array.isArray(part) ? part.map(words).join('')
      : part?.strings ? part.strings.map((s, i) => s + words(part.values[i])).join('')
        : typeof part === 'function' || typeof part === 'symbol' ? '' : String(part ?? '')
  const walk = part => {
    if (Array.isArray(part)) return part.forEach(walk)
    if (!part?.strings) return
    const { strings, values } = part
    if (/^<(?:button|music-key)\b/.test(strings[0]) && strings.at(-1).startsWith('</')) {
      const names = strings.slice(0, -2).map(s => s.match(/([^\s=]+)=$/)[1])
      const mark = {}
      // A symbol is Lit's `nothing`, which leaves the attribute out.
      names.forEach((name, i) => { if (typeof values[i] !== 'symbol') mark[name] = values[i] })
      found.push({ mark, name: mark['aria-label'] ?? mark.label, press: mark['@click'], text: words(values.at(-1)) })
    }
    values.forEach(walk)
  }
  walk(view)
  return found
}
