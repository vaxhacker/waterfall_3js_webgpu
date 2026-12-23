import assert from 'node:assert/strict'

export async function checkLisp(page) {
  const result = await page.evaluate(async () => {
    const key = 'waterfallsim.lisp.v1'
    const original = localStorage.getItem(key)
    localStorage.removeItem(key)
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;left:2px;top:2px;width:320px;height:560px'
    document.body.append(host)
    let scene = { ...window.model.defaults }
    const events = []
    const open = () => {
      const element = document.createElement('lisp-listener')
      element.settings = scene
      element.scene = 'One'
      host.append(element)
      return element
    }
    let lisp
    host.addEventListener('tune', ({ detail }) => { events.push(detail); scene = { ...scene, ...detail }; lisp.settings = scene })
    host.addEventListener('visit-scene', ({ detail }) => events.push(detail))
    host.addEventListener('dismiss', () => events.push('bye'))
    let leaked = 0
    const count = () => leaked++
    document.addEventListener('keydown', count)
    const input = () => lisp.shadowRoot.querySelector('input')
    const press = (name, more = {}) => input().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true, ...more }))
    const type = async (text) => {
      input().value = text
      input().dispatchEvent(new InputEvent('input'))
      await lisp.updateComplete
    }
    const say = async (text) => { await type(text); press('Enter'); await lisp.updateComplete }
    try {
      lisp = open()
      await lisp.updateComplete
      const art = lisp.shadowRoot.querySelector('ascii-falls')
      await art.updateComplete
      const pre = art.shadowRoot.querySelector('pre')
      const fits = pre.scrollWidth <= pre.clientWidth + 1 && lisp.scrollWidth <= lisp.clientWidth
      const whole = pre.textContent
      let moved = false
      for (let i = 0; i < 30 && !moved; i++) { await new Promise((resolve) => setTimeout(resolve, 20)); moved = pre.textContent !== whole }
      await say('(defun storm () (rain 90) (wind 3))')
      await say('storm')
      const changed = events.length === 1 && events[0].rain === 90 && events[0].wind === 3
      await say('(undo)')
      const undone = events.length === 2 && events[1].rain !== 90
      events.length = 0
      await say('(flow 20 :over 0.2)')
      await new Promise((resolve) => setTimeout(resolve, 600))
      const glided = events.length > 1 && events.at(-1).flow === 20 && events.every(({ flow }, i) => !i || flow >= events[i - 1].flow)
      events.length = 0
      await say('(flow 2 :over 60)')
      await new Promise((resolve) => setTimeout(resolve, 100))
      press('c', { ctrlKey: true })
      const count = events.length
      await new Promise((resolve) => setTimeout(resolve, 150))
      const stopped = events.length === count && scene.flow > 2
      press('ArrowUp')
      await lisp.updateComplete
      const recalled = input().value === '(flow 2 :over 60)'
      await type('(visc')
      press('Tab')
      await lisp.updateComplete
      const completed = input().value === '(viscosity '
      const plainTab = await type('').then(() => press('Tab'))
      await say('(find "<b>")')
      const escaped = !lisp.shadowRoot.querySelector('[role=log] .line b')
      events.length = 0
      await say('(bye)')
      const left = events[0] === 'bye'
      lisp.remove()
      lisp = open()
      await lisp.updateComplete
      await say('(storm)')
      const kept = events.at(-1).rain === 90
      const last = lisp.shadowRoot.querySelector('ascii-falls')
      let still = false
      for (let i = 0; i < 60 && !still; i++) { await new Promise((resolve) => setTimeout(resolve, 100)); still = !last.timer || last.step === 0 }
      still &&= last.shadowRoot.querySelector('pre').textContent === whole
      return { moved, fits, changed, undone, glided, stopped, recalled, completed, plainTab, escaped, left, kept, still, private: leaked === 0 }
    } finally {
      document.removeEventListener('keydown', count)
      host.remove()
      if (original === null) localStorage.removeItem(key)
      else localStorage.setItem(key, original)
    }
  })
  for (const [feature, ok] of Object.entries(result)) assert.ok(ok, `WaterfallLISP · ${feature}`)
  console.log('WaterfallLISP · commands, undo, moves, completion, recall, saved functions and 320 px width passed')
}
