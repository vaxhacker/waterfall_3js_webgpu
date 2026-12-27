// Keep the device fixture's event recorder. Project each edit through the
// production modulator, feeding the sidechain a deterministic input.
export async function withSoundRoute(host, key, amount, patch, check) {
  await host.evaluate((el, { key, amount, patch }) => {
    const { applyPatch, editMapping, modulate } = window.model
    const { base, settings } = el
    let written = { ...(base ?? settings), ...patch, ...editMapping(base ?? settings, { key, bit: 16, amount }) }
    let input = 1
    const show = () => {
      el.base = written
      el.settings = modulate(written, 0, input)
    }
    const tune = ({ detail }) => { written = applyPatch(written, detail); show() }
    el.addEventListener('tune', tune)
    el.testRoute = {
      sample(value) { input = value; show() },
      unlink() {
        const routes = { ...written.routes }
        if (routes[key] !== 16) throw Error('Edit lost the route to ' + key)
        delete routes[key]
        written = { ...written, routes }
        show()
      },
      close() {
        el.removeEventListener('tune', tune)
        Object.assign(el, { base, settings })
        delete el.testRoute
      },
    }
    show()
  }, { key, amount, patch })
  try {
    await check({
      read: () => host.evaluate((el, k) => [el.base[k], el.settings[k]], key),
      sample: input => host.evaluate((el, input) => el.testRoute.sample(input), input),
      unlink: () => host.evaluate(el => el.testRoute.unlink()),
    })
  } finally { await host.evaluate(el => el.testRoute.close()) }
}
