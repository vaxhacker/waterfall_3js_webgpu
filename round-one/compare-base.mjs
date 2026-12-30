// Requires installed dependencies, local Chrome and both commits in git.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../../build/styles.mjs'

const refs = { main: '2bafb6303e7ec6ed87443d690590a2c0ddee62c2', pr: '2bafb6303e7ec6ed87443d690590a2c0ddee62c2' }
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const changed = new Set(git('diff', '--name-only', refs.main, refs.pr, '--', 'src').trim().split('\n'))

async function code(ref) {
  const delta=new Set(git('diff','--name-only',refs.pr,'--','src').trim().split('\n'))
  const dir=process.cwd()+'/.cache/recheck-125/'
  if(ref)for(const f of delta)if(f.endsWith('.css'))await (await import('node:fs/promises')).writeFile(dir+'old-'+f.split('/').pop(),git('show',ref+':'+f))
  const source = { name: 'version', setup(b) {
    b.onLoad({ filter: /\.ts$/ }, ({ path }) => {
      const file = relative(process.cwd(), path)
      if (ref && (delta.has(file) || changed.has(file) || file.endsWith('window-motion.ts') || file==='src/ui/window-size.ts')) return { loader: 'ts', contents: git('show', ref + ':' + file) }
    })
    if(ref)b.onResolve({filter:/\.css$/},({path,resolveDir})=>{
      const f=relative(process.cwd(),resolveDir+'/'+path)
      if(delta.has(f))return {path:dir+'old-'+f.split('/').pop()}
    })
    b.onResolve({ filter: /\.(webp|bin)$/ }, ({ path }) => ({ path, namespace: 'unused' }))
    b.onLoad({ filter: /.*/, namespace: 'unused' }, () => ({ contents: 'export default ""' }))
  } }
  const result = await build({
    plugins: [source, litStyles], bundle: true, minify: true, write: false, loader: { '.wgsl': 'text' },
    stdin: { resolveDir: process.cwd(), contents: `
      import './src/ui/studio-window'
      import './src/ui/size-grip'
      import './src/ui/mixer'
      import {defaults} from './src/sim/settings'
      import {watchGlass} from './src/ui/window-stack'
      window.modules = {defaults, watchGlass}
    ` },
  })
  return result.outputFiles[0].text
}

function instrument() {
  window.counts = { rectangles: 0, observers: 0, registrations: 0, resizes: 0 }
  window.IntersectionObserver = class extends IntersectionObserver {
    constructor(...args) { super(...args); counts.observers++ }
    observe(el) { counts.registrations++; super.observe(el) }
  }
  const rect = Element.prototype.getBoundingClientRect
  Element.prototype.getBoundingClientRect = function () {
    if (this.localName === 'studio-window') counts.rectangles++
    return rect.call(this)
  }
  window.waitFrames = async n => { while (n-- > 0) await new Promise(requestAnimationFrame) }
}
async function setup() {
  const root = window.root = document.querySelector('main').attachShadow({ mode: 'open' })
  root.host.style.cssText = '--opacity:.78;--radius:12px;--blur:21px;--window-filter:none'
  root.innerHTML = '<studio-glass active></studio-glass><studio-window id="mixer" heading="Mixer"></studio-window><studio-window front heading="Tool" style="left:180px;top:140px;width:375px"><div style="height:345px">Moving</div></studio-window>'
  const board = document.createElement('sound-mixer')
  const { defaults, watchGlass } = modules
  Object.assign(board, { base: defaults, settings: defaults, showAll: true, paused: true, sampleRate: 48000 })
  root.querySelector('#mixer').append(board)
  window.unwatch = watchGlass(root, boxes => boxes)
  await waitFrames(8)
  window.panel = root.lastElementChild
  window.grab = (el, x, y) => {
    el.setPointerCapture = () => {}
    window.move = (type, dx, dy) => el.dispatchEvent(new PointerEvent(type, {
      pointerId: 7, isPrimary: true, buttons: 1, bubbles: true, composed: true,
      clientX: x + dx, clientY: y + dy,
    }))
    move('pointerdown', 0, 0)
  }
  return board.shadowRoot.querySelectorAll('mix-strip').length
}
async function prepare(work) {
  if (work === 'mixer') {
    const rect = panel.getBoundingClientRect()
    grab(panel.shadowRoot.querySelector('.handle'), rect.left + 25, rect.top + 22)
  } else if (work === 'stack') {
    unwatch()
    root.replaceChildren()
    root.host.style.cssText = '--opacity:1;--blur:0;--radius:6px'
    for (let i = 0; i < 24; i++) {
      const el = document.createElement('studio-window')
      el.style.cssText = 'left:' + (50 + i % 6 * 180) + 'px;top:' + (45 + Math.floor(i / 6) * 160) + 'px;width:174px'
      el.innerHTML = '<div style="height:80px"></div>'
      root.append(el)
    }
    window.panel = root.lastElementChild
  } else {
    root.innerHTML = '<studio-window id="history" class="instrument" style="left:100px;top:100px"><size-grip style="position:absolute;right:10px;bottom:10px"></size-grip></studio-window>'
    window.panel = root.firstElementChild
    await waitFrames(5)
    const grip = panel.firstElementChild
    const r = grip.getBoundingClientRect()
    grip.addEventListener('size-window', () => counts.resizes++)
    grab(grip, r.left + 6, r.top + 6)
  }
  await waitFrames(5)
  for (const key in counts) counts[key] = 0
}
async function run(work) {
  const start = performance.now()
  const marks = []
  for (let i = 0; i < 36; i++) {
    await waitFrames(1)
    marks.push(performance.now())
    if (work === 'still') continue
    if(work === 'translate') panel.style.translate = (9*i+4)+'px '+(3*i-1)+'px'
    else if(work === 'style') {panel.style.left = (180+9*i+4)+'px';panel.style.top=(140+3*i-1)+'px'}
    else if (work === 'stack') panel.style.left = (75 + 17 * i) + 'px'
    else for (let j = 0; j < 5; j++) {
      if (work === 'mixer') move('pointermove', 9 * i + j, 3 * i + j - 5)
      else move('pointermove', i * 5 + j + 1, i * 5 + j + 1)
    }
  }
  if (work !== 'stack') move('pointerup', 0, 0)
  await waitFrames(5)
  const elapsed = performance.now() - start
  const gaps = marks.slice(1).map((v, i) => v - marks[i]).sort((a,b) => a - b)
  const readings = { ...counts, elapsed, p95gap: gaps[Math.ceil(.95 * gaps.length) - 1] }
  const rect = panel.getBoundingClientRect()
  return { ...readings, endpoint: [rect.x, rect.y, rect.width, rect.height] }
}
export {instrument,setup,run,prepare,code,refs}
