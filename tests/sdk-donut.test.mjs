import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: ['scene', 'math', 'math/deform', 'surface/deformation', 'math/measure', 'examples', 'math/fft', 'math/pins', 'gallery', 'navigation', 'morph', 'survey', 'guides', 'lessons', 'math/pull', 'math/analyse', 'math/rings', 'math/ray', 'calculator', 'calculus', 'research', 'encyclopedia', 'sources'].map(id =>
    "export * from '@waterfallsim/donut/" + id + "'").join('\n'), resolveDir: process.cwd() + '/packages/donut' },
  bundle: true, write: false, format: 'esm', platform: 'neutral', target: 'es2022',
})
const bundle = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
const {
  circlePoint, measureWalk, raysLooked, CIRCLE_RAYS_LEAST, turnAlong, takeOut, shelve, newTermId, pinName, wrapPosition,
  dropPin, surveyPatch, editPin, surveyFor, reorderPin, measurePins, surveyCSV, pinLimit,
  browsePresets, presetSections, surfaceLibrary, capture, presetScene, fft,
  DonutDocument, opening, recall, sample, position, readPoint, addNumber, encodeScene, decodeScene,
  SHAPE_IDS, SHAPES, PRESETS, GUIDES, lesson, pullOnLine, OPS, spreadNow,
  MorphGrid, shapeSlot, shapeStudies, shapeStudy, transition, sceneShape, nativeUV, morphPoint, mapUV, localMix,
  defaultMotion, easings, fronts, matches, toolExample, point3,
  startMix, mixScene, swapMix, blendRows, mixLayers, presetSlot, ruler, inspectPoint, arcReading, moveView, zoomView, homeView, CameraNavigation,
  pullIndex, compareSpectrum, calculate, integrate, differentiate, calculus, gridTrial, gridSurvey, seamSurvey, catalog, searchArticles, worked, presetTerms, studies, tableCsv, references, controlArticles,
} = await import(bundle)

test('the WaterfallScript example reads the opening field without moving the probe', async () => {
  const result = await build({
    stdin: {
      contents: "export * from '@waterfallsim/donut/automation'",
      resolveDir: process.cwd() + '/packages/donut',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
  })
  const { donutAutomation, openingScript } = await import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
  )
  const model = new DonutDocument()
  const before = model.value
  const api = donutAutomation(model)
  try {
    assert.equal(api.run(openingScript + '.length'), '1')
    assert.match(api.run('probe()'), /horn/)
    assert.throws(() => api.run('sample({u: -1, v: 0})'))
    assert.equal(model.value, before)
    assert.equal(model.canUndo, false)
  } finally { api.close() }
})

test('the opening field stores 2 cis(u) + cis(3u) and its two amounts can be recovered', () => {
  const s = opening()
  assert.equal(s.shapeId, 'horn')
  assert.deepEqual(readPoint(s, { u: 90, v: 0 }), { x: 0, y: 1 })
  assert.deepEqual(readPoint(s, { u: 0, v: 97 }), { x: 3, y: 0 })
  for (const [k, amount] of [[1, 2], [2, 0], [3, 1]]) {
    const { average } = pullOnLine(SHAPES.horn, s.terms, 'u', 40, k, 360)
    assert.ok(Math.hypot(average.x - amount, average.y) < 1e-10)
  }
})

test('a gesture is one undo, unrelated settings survive and a failed import preserves redo', () => {
  const doc = new DonutDocument()
  const original = doc.value
  doc.edit({ terms: addNumber(original.terms, 7) })
  const added = doc.value
  for (let i = 1; i < 10; i++) doc.edit({ elevation: i }, 'tilt')
  doc.commit()
  doc.undo()
  assert.equal(doc.value, added)
  for (const patch of [{ zoom: null }, { loop: 'bad' }, { pin: { u: -12, v: 0 } }, { shapeId: 'constructor' },
    { terms: [added.terms[0], added.terms[0]] }, { terms: [{ ...added.terms[0], n: 100 }] }]) {
    const bad = JSON.parse(doc.save())
    Object.assign(bad.scene, patch)
    assert.throws(() => doc.open(JSON.stringify(bad)))
    assert.equal(doc.value, added)
    assert.ok(doc.canRedo)
  }
  doc.redo()
  assert.equal(doc.value.elevation, 9)
  assert.equal(doc.value.terms, added.terms)
  doc.undo()
  doc.undo()
  assert.equal(doc.value, original)
})

test('independent spread calculations restore the caller even on an exception', () => {
  const a = opening()
  const b = { ...a, spread: 'rings' }
  assert.notDeepEqual(readPoint(a), readPoint(b))
  sample(b, () => {
    assert.throws(() => sample(a, () => { throw Error('stop') }))
    assert.equal(spreadNow(), 'rings')
  })
  assert.equal(spreadNow(), 'stripes')
})

test('all surfaces, presets and operations survive a file round trip', t => {
  const s = opening()
  for (const id of SHAPE_IDS) {
    const shape = { ...s, ...position(id) }
    for (const op of OPS) {
      const next = { ...shape, terms: op.apply(shape.terms) }
      assert.deepEqual(readPoint(decodeScene(encodeScene(next))), readPoint(next))
    }
  }
  for (const preset of PRESETS) {
    const next = recall(s, preset)
    assert.deepEqual(readPoint(decodeScene(encodeScene(next))), readPoint(next), preset.id)
  }
  t.diagnostic([SHAPE_IDS.length, PRESETS.length, OPS.length].join(' / '))
})

test('each lesson can open directly without replaying UI actions', t => {
  let steps = 0
  for (const guide of GUIDES) for (let i = 0; i < guide.steps.length; i++) {
    const { scene, text } = lesson(guide, i)
    assert.doesNotMatch(text, /undefined|NaN|[{}]/, guide.id)
    assert.doesNotThrow(() => encodeScene(scene), guide.id + ' ' + i)
    steps++
  }
  t.diagnostic(GUIDES.length + ' guides, ' + steps + ' steps')
})

test('calculator parses degrees, variables, complex powers, scientific notation and errors safely', () => {
  const scene = { ...opening(), probe: { u: 90, v: 0 } }
  const calc = text => calculate(text, scene, { x: 4, y: 0 })
  for (const [text, x, y] of [
    ['(1+i)/(1-i)',0,1], ['sqrt(-4)',0,2], ['ans*z',0,4], ['2^3^2',512,0],
    ['2*cis(u)+cis(3*u)',0,1], ['-3^2',-9,0], ['cos(60)+sin(30)',1,0],
    ['1/1e-10',1e10,0], ['ln(e)+exp(0)',2,0], ['arg(-i)',270,0],
    ['abs(z)^2-x^2-y^2',0,0], ['conj(i)*i',1,0], ['π−pi',0,0],
  ]) {
    const p = calc(text)
    assert.ok(Math.hypot(p.x-x,p.y-y) < 1e-10, text)
  }
  for (const source of ['1/0','arg(0)','ln(-1)','tan(90)','0^0','sin(i)','1e500','x.y', '2i', '(', '', '2+'.repeat(151)])
    assert.throws(() => calc(source), undefined, source)
})

test('derivatives and integrals agree with independent formulas and flag a cusp', () => {
  assert.equal(integrate(x => x ** 3, 0, 2, 2), 4)
  assert.equal(integrate(x => x ** 3, 2, 0, 2), -4)
  assert.throws(() => integrate(Math.sin, 0, 1, 3))
  assert.equal(differentiate(Math.abs, 0, -1, 1), null)
  for (const t of [0,1]) {
    const d = differentiate(x => x*x, t, 0, 1)
    assert.ok(d.oneSided && Math.abs(d.first - 2*t) < 1e-9 && Math.abs(d.second-2) < 1e-6)
  }
  const c = calculus(opening())
  assert.ok(Math.abs(c.area - 14/3*180/Math.PI) < 1e-5)
  assert.ok(Math.abs(c.derivatives.first) < 1e-10)
  assert.ok(Math.abs(c.derivatives.second - 7*(Math.PI/180)**2) < 1e-8)
})

test('every article catalog is searchable, including the live worked substitution on every surface', () => {
  const all = catalog()
  for (const [section, n] of [['Shapes',11],['Presets',108],['Codes',6],['Guides',33],['Apps',42]])
    assert.equal(searchArticles(all, '', section).length,n,section)
  assert.ok(searchArticles(all, 'geometric sum','Research').length)
  for (const id of SHAPE_IDS) {
    const live = worked({ ...opening(), ...position(id) })
    assert.equal(live.filter(a => a.section === 'Operations').length,8)
    assert.ok(live[0].paragraphs.some(p => p.includes('n = 3')))
    assert.doesNotMatch(JSON.stringify(live), /undefined|NaN/)
  }
  assert.doesNotMatch(JSON.stringify(all), /\bNaN\b/)
})

test('the half-grid survey is reproducible and includes a destructive interference counterexample', () => {
  const r = gridSurvey()
  assert.deepEqual([r.rows.length,r.better,r.worse,r.unchanged],[1584,227,2,1355])
  assert.ok(r.mismatch < 1e-10)
  assert.equal(r.worst.id,'d-smeared')
  const terms = presetTerms(PRESETS.find(p => p.id === r.worst.id))
  const t = gridTrial(terms,1,5)
  assert.ok(Math.abs(t.before - .5*Math.sin(Math.PI/24)) < 1e-10)
  assert.ok(Math.abs(t.after - .25) < 1e-10)
  assert.deepEqual(t.survivors,[1,11])
  assert.throws(() => gridTrial(terms,.5,3))
})

test('paired compass readings cancel chord error at every radius, including at both poles', () => {
  const {compass} = studies()
  assert.equal(compass.rows.length,306)
  assert.ok(compass.rawError > .0016 && compass.rawError < .00161)
  assert.ok(compass.discrepancy < 1e-12)
  for (const {radius,segments,globe,plane,paired} of compass.rows) {
    const polygon = 2*segments*Math.sin(Math.PI/segments)
    assert.ok(Math.abs(globe - polygon*Math.sin(radius)) < 1e-12)
    assert.ok(Math.abs(plane - polygon*radius) < 1e-12)
    assert.ok(paired < 1 && Math.abs(paired - Math.sin(radius)/radius) < 1e-12)
  }
  assert.equal(tableCsv(compass.rows).trim().split('\r\n').length,307)
})

test('the encyclopedia contains cited experiments with repeatable rows and settings from the registry', () => {
  const { phase, cusps, coarseMax, ratio } = studies()
  assert.deepEqual([phase.better,phase.worse,phase.unchanged],[239,119,2])
  for (const [j,t] of phase.rows.entries()) {
    const predicted = .5 * Math.abs(Math.cos((j - 165) * Math.PI / 360))
    assert.ok(Math.abs(t.before-predicted) < 1e-10)
    assert.ok(Math.abs(t.after-.25) < 1e-10)
  }
  assert.equal(cusps.rows.length,864)
  assert.ok(Math.abs(coarseMax - 6.578634e-7) < 1e-12)
  assert.ok(ratio > 1843 && ratio < 1845)
  assert.equal(cusps.underestimated,0)
  const sample = cusps.rows.find(r => r.n===16 && r.phase===125)
  assert.ok(Math.abs(sample.mean-1.2720266285071)<1e-12)
  assert.equal(tableCsv(cusps.rows).trim().split('\r\n').length,865)
  const articles = catalog()
  for (const a of articles) {
    assert.ok(references(a).length >= (a.section === 'Research' ? 2 : 1))
    assert.ok(references(a).every(r => new URL(r.url).protocol === 'https:' && r.scope.length > 20))
  }
  const [row] = controlArticles([{ key:'zoom', label:'Zoom', reading:'2×', app:'Camera', domain:'0.4× to 4×' }])
  assert.match(row.summary,/Camera · 2×/)
  assert.ok(row.paragraphs.some(p => p.includes('0.4× to 4×')))
})

test('Read Back distinguishes input from the measured line, including radial decay and phase', () => {
  const s = opening()
  const spectrum = (id, v, terms = s.terms) => compareSpectrum(SHAPES[id], terms, v)
  const full = spectrum('horn', 108)
  assert.equal(full.limit,8)
  assert.equal(full.count,1024)
  assert.ok(full.bins.every(b => b.residual < 1e-10))
  const disc = spectrum('disc', .5).bins.find(b => b.k === 3)
  assert.ok(Math.abs(disc.length - .125) < 1e-10)
  assert.ok(Math.abs(disc.residual - .875) < 1e-10)
  assert.deepEqual(disc.reasons,['fade'])
  const rotated = s.terms.map(t => ({...t,n:99,amount:{x:0,y:1}}))
  const high = spectrum('horn', 108, rotated)
  assert.equal(high.limit,99)
  assert.deepEqual(high.bins.at(-1).input,{x:0,y:2})
  assert.ok(high.bins.at(-1).residual < 1e-10)
  assert.deepEqual(spectrum('horn', 108, addNumber(s.terms, 2.5)).fractional,[2.5])
})

test('a sparse running mean adds each sample at its own position, including the last one', () => {
  assert.deepEqual([0,.23,.25,.4999,.5,.75,1].map(f => pullIndex(f,4)), [0,0,1,1,2,3,3])
  assert.equal(pullIndex(.9999,1),0)
  assert.throws(() => pullIndex(.5,0))
})

test('A/B blends coefficients, keeps unmatched rows and preserves both sides across swap and save', () => {
  const s = opening(), mix = startMix(s)
  assert.deepEqual(mixScene(s,mix).terms,s.terms)
  assert.deepEqual(mixScene(s,{...mix,position:1}).terms,mix.b.deck.terms)
  const oppose = s.terms.map(t => ({...t,amount:{x:-t.amount.x,y:-t.amount.y}}))
  for (const row of blendRows(s.terms,oppose,.5)) assert.equal(Math.hypot(row.amount.x,row.amount.y),0)
  for (const mode of ['Wave morph','Cascade morph','Soft morph']) {
    for (const position of [0,.25,.5,.75,1]) {
      const m = { ...mix,position,mode,from:235,to:777,pattern:'Restart' }
      const mixed = mixScene(s,m)
      const reversed = swapMix(m)
      assert.deepEqual([reversed.from,reversed.to,reversed.pattern],[223,765,'Reverse'])
      assert.deepEqual(mixScene(s,reversed).terms,mixed.terms)
      const restored = decodeScene(encodeScene(mixed))
      assert.deepEqual(readPoint(restored),readPoint(mixed))
      assert.deepEqual(readPoint(mixScene(restored,restored.mix)),readPoint(mixed))
      assert.equal(mixLayers(m).dual,mode==='Soft morph')
    }
  }
  const half = mixScene(s,{...mix,position:.5})
  for (let u = 0; u < 360; u+=9) {
    const at = {u,v:87}
    const a = readPoint(s,at), b = readPoint({ ...s, ...mix.b.deck },at), p = readPoint(half,at)
    assert.ok(Math.hypot(p.x-.5*(a.x+b.x),p.y-.5*(a.y+b.y)) < 1e-10)
  }
})

test('all gallery decks mix, validate and restore. A sweep is one reversible edit', () => {
  const doc = new DonutDocument()
  const s = doc.value
  const m = startMix(s)
  for (const p of PRESETS) {
    const b = presetSlot(s,p.id)
    const scene = mixScene(s,{...m,b,position:.5})
    const rebuilt = decodeScene(encodeScene(scene))
    assert.deepEqual(readPoint(rebuilt),readPoint(scene),p.id)
    assert.equal(mixScene(s,{...m,b,position:1}).shapeId,b.deck.shapeId)
  }
  for (let i=1; i<=100; i++) doc.edit(mixScene(s,{...m,position:i/100}),'ab-play')
  doc.commit()
  doc.undo()
  assert.equal(doc.value,s)
  doc.redo()
  assert.equal(doc.value.mix.position,1)
  doc.edit({probe:{u:33,v:22}})
  assert.equal(doc.value.mix,null)
  doc.undo()
  for (const bad of [{to:0},{seconds:0},{position:1.1},{pattern:'other'},{a:{...m.a,deck:{...m.a.deck,mix:null}}}]) {
    assert.throws(() => doc.edit({mix:{...m,...bad}}))
  }
  const legacy = JSON.parse(doc.save())
  for (const key of ['mix','showArc','arcSweep','arcStart']) delete legacy.scene[key]
  assert.equal(decodeScene(JSON.stringify(legacy)).arcSweep,90)
})

test('ruler, compass, arcs, angle and differential geometry agree with analytic examples', () => {
  const flat = { ...opening(), ...position('sheet'), probe:{u:.5,v:.5}, probe2:{u:.7,v:.5},pin:{u:.5,v:.7} }
  const r = ruler(flat)
  assert.ok(Math.abs(r.chord-.44)<1e-10 && Math.abs(r.length-r.chord)<1e-10)
  assert.ok(Math.abs(r.angle-45)<1e-9)
  assert.equal(ruler({...flat,pin:flat.probe}).angle,null)
  const p = inspectPoint(flat)
  assert.ok(Math.abs(p.area-4.84)<1e-9 && Math.abs(p.F)<1e-9)
  const quarter = arcReading(flat)
  assert.ok(Math.abs(quarter.length-Math.PI/10)<2e-7)
  assert.ok(Math.abs(quarter.chord-Math.SQRT2*.2)<1e-10)
  assert.ok(Math.abs(quarter.flatSector-Math.PI/100)<1e-10)
  const reversed = arcReading({...flat,arcSweep:-90})
  assert.equal(reversed.flatSector,-quarter.flatSector)
  const torus = {...opening(), ...position('donut'),probe:{u:350,v:0},probe2:{u:10,v:0}}
  assert.ok(Math.abs(ruler(torus).length - 1.42*Math.PI/9) < 1e-6)
  assert.equal(ruler(torus).du,20)
  for (const id of SHAPE_IDS) {
    const s = {...opening(), ...position(id)}
    const ring = arcReading(s,true)
    assert.ok(Number.isFinite(ring.length) && ring.chord<1e-8,id)
    assert.ok(Number.isFinite(inspectPoint(s).area),id)
  }
})

test('recalling a scene preserves a dormant pin and restores the end of a two-point measurement', () => {
  const s = { ...opening(), measure:'between', loopT:.37, pin:{u:43,v:39} }
  const p = PRESETS.find(p => p.id === 'd-spike')
  const next = recall(s,p)
  assert.notEqual(next.shapeId,s.shapeId)
  assert.equal(next.loopT,1)
  assert.deepEqual(next.pin,SHAPES[next.shapeId].start)
  const again = recall({...next, pin:s.pin, loopT:.42},p)
  assert.deepEqual(again.pin,s.pin)
  assert.equal(again.loopT,.42)
})

test('all ordered preset pairs retain the reading and visible surfaces when swapped at halfway', () => {
  const s = opening()
  const slots = PRESETS.map(p => presetSlot(s,p.id))
  const mix = startMix(s)
  for (const a of slots) for (const b of slots) {
    const at = { ...mix,a,b,position:.5 }
    const swapped = swapMix(at)
    const field = mixScene(s,at)
    const label = a.preset + ' → ' + b.preset
    const value = readPoint(field)
    assert.ok(Number.isFinite(value.x) && Number.isFinite(value.y),label)
    assert.deepEqual(readPoint(mixScene(s,swapped)),value,label)
    const layer = mixLayers(at), reverse = mixLayers(swapped)
    assert.equal(layer.a,reverse.a,label)
    assert.equal(layer.b,reverse.b,label)
    assert.equal(layer.opacity,reverse.opacity,label)
    new DonutDocument(field)
  }
})

test('camera rotates from its current view, pans, zooms around a cursor and preserves the A/B pair', () => {
  const s = opening()
  assert.deepEqual({...s,...homeView()},s)
  assert.deepEqual(moveView(s,.5,1),{azimuth:142.5,elevation:89})
  assert.deepEqual(moveView(s,-.1,.2,true),{panX:-10,panY:20})
  const zoom = zoomView(s,2,.25,-.1)
  assert.deepEqual(zoom,{zoom:2,panX:-25,panY:10})
  const doc = new DonutDocument(mixScene(s,{...startMix(s),position:.38}))
  const original = doc.value
  doc.edit(zoom,'drag')
  doc.edit(moveView(s,.125,0),'drag')
  doc.commit()
  const saved = decodeScene(doc.save())
  assert.equal(saved.mix.position,.38)
  assert.equal(saved.mix.a.deck.zoom,2)
  assert.equal(saved.mix.b.deck.azimuth,saved.azimuth)
  assert.equal(saved.panX,-25)
  assert.equal(mixScene(saved,saved.mix).panY,10)
  doc.undo()
  assert.equal(doc.value,original)
  const old = JSON.parse(doc.save())
  delete old.scene.panX
  delete old.scene.panY
  assert.equal(decodeScene(JSON.stringify(old)).panX,0)
})

test('one camera drag or pinch is one edit and a cancelled gesture restores the previous view', () => {
  const doc = new DonutDocument()
  const nav = new CameraNavigation(doc,() => {})
  const start = doc.value
  const view = () => {
    const captured = new Set()
    return { isConnected:true, focus() {}, getBoundingClientRect:() => ({left:0,top:0,width:300,height:200}),
      setPointerCapture:id => captured.add(id), hasPointerCapture:id => captured.has(id),
      releasePointerCapture:id => captured.delete(id) }
  }
  const main = view(), camera = view()
  const pointer = (pointerId,clientX,clientY,currentTarget=main) =>
    ({pointerId,clientX,clientY,currentTarget,button:0,preventDefault() {}})
  nav.down(pointer(1,100,100))
  assert.equal(doc.value,start)
  nav.move(pointer(1,120,130))
  nav.move(pointer(1,155,145))
  nav.up(pointer(1,155,145))
  assert.notEqual(doc.value.azimuth,start.azimuth)
  doc.undo()
  assert.equal(doc.value,start)
  nav.down(pointer(1,100,100))
  nav.down(pointer(2,200,100))
  nav.move(pointer(1,50,100))
  nav.move(pointer(2,250,100))
  assert.equal(doc.value.zoom,2)
  assert.ok(Math.abs(doc.value.panX)<1e-9)
  nav.up({type:'pointercancel',pointerId:2})
  assert.equal(doc.value,start)
  nav.down(pointer(1,160,100,camera))
  camera.isConnected = false
  nav.down(pointer(2,160,100))
  nav.move(pointer(2,175,100))
  assert.notEqual(doc.value.azimuth,start.azimuth)
  doc.edit({zoom:3})
  nav.move(pointer(2,210,100))
  assert.equal(doc.value.zoom,3)
  assert.throws(() => nav.zoom(-1),RangeError)
  nav.dispose()
})

test('twelve original groups expose all 108 presets on every starting surface, including the half number', () => {
  const all = browsePresets().flatMap(g => g.items)
  assert.deepEqual(presetSections.map(g => g.items.length),[13,2,13,16,13,8,9,3,6,5,15,5])
  assert.deepEqual(new Set(all),new Set(PRESETS))
  assert.equal(all.length,108)
  assert.equal(browsePresets({kind:'scenes'}).flatMap(g => g.items).length,74)
  assert.equal(browsePresets({kind:'lists'}).flatMap(g => g.items).length,34)
  assert.equal(browsePresets({query:'mobius',kind:'lists'})[0].items[0].id,'half')
  assert.equal(browsePresets({query:'#brain-teasers'})[0].items.length,9)
  assert.equal(browsePresets({group:'Tube',kind:'lists'}).length,0)
  for (const preset of all) {
    assert.deepEqual(browsePresets({query:'#'+preset.id}).flatMap(g => g.items).filter(p => p.id===preset.id),[preset])
  }
  for (const id of SHAPE_IDS) {
    const original = {...opening(),...position(id)}
    const before = structuredClone(original)
    for (const p of all) {
      const next = presetScene(original,p)
      const side = presetSlot(original,p.id)
      assert.equal(next.shapeId,p.scene?.shape ?? (p.id==='half'?'mobius':id))
      assert.deepEqual(readPoint(next),readPoint({...original,...side.deck}),p.id)
      assert.deepEqual(readPoint(decodeScene(encodeScene(next))),readPoint(next))
    }
    assert.deepEqual(original,before)
  }
})

test('personal surfaces have a validated scope, independent row identities and no reference to storage in a mix', () => {
  let raw = null
  const storage = () => ({getItem:() => raw,setItem:(_,value) => { raw = value }})
  const bank = surfaceLibrary(storage)
  const s = opening(), deck = capture(s)
  bank.save('Example',deck)
  assert.throws(() => bank.save(' SPIKE ',deck),/already taken/)
  assert.throws(() => bank.save('Extra',{...deck,dark:false}))
  assert.throws(() => bank.save('Bad',{...deck,zoom:0}))
  const copy = surfaceLibrary(storage).list()[0]
  assert.notEqual(copy.data.terms[0].id,s.terms[0].id)
  const mix = {...startMix(s),b:{title:copy.name,preset:'',deck:copy.data},position:1}
  const encoded = encodeScene(mixScene(s,mix))
  bank.remove('Example')
  assert.deepEqual(bank.list(),[])
  assert.equal(decodeScene(encoded).mix.b.title,'Example')
  assert.deepEqual(readPoint(decodeScene(encoded)),readPoint(s))
})

test('both signs of the public Donut FFT preserve unscaled complex coefficients', () => {
  for (const n of [2,8,64,512]) {
    const x = Float64Array.from({length:n},(_,i) => Math.cos(2*Math.PI*3*i/n))
    const y = Float64Array.from({length:n},(_,i) => Math.sin(2*Math.PI*3*i/n))
    const re = x.slice(), im = y.slice()
    fft(re,im,-1)
    assert.ok(Math.abs(re[3%n]-n)<1e-9)
    fft(re,im,1)
    for (let i=0;i<n;i++) assert.ok(Math.hypot(re[i]/n-x[i],im[i]/n-y[i])<1e-10)
  }
})

test('colored surface surveys keep independent coordinates, route order, labels and undo history', () => {
  const doc = new DonutDocument({...opening(),...position('sheet')})
  const initial = doc.value
  for (const [u,v] of [[.1,.2],[.4,.2],[.4,.6]]) doc.edit(dropPin(doc.value,{u,v},'#ef1234'))
  doc.edit(editPin(doc.value,1,{color:'#abcdef',name:'=ABC,"sample"'}))
  assert.equal(doc.value.pin,initial.pin)
  assert.equal(doc.value.probe,initial.probe)
  const path = measurePins(doc.value)
  assert.equal(path.legs.length,2)
  assert.ok(Math.abs(path.length-1.54)<1e-10)
  assert.equal(path.polygon,null)
  assert.match(surveyCSV(doc.value),/"'=ABC,""sample"""/)
  doc.edit(surveyPatch(doc.value,{closed:true}))
  const loop = measurePins(doc.value)
  assert.ok(Math.abs(loop.polygon.projectedArea-.2904)<1e-10)
  assert.ok(Math.abs(loop.length-2.64)<1e-10)
  assert.equal(loop.legs.at(-1).b.id,1)
  const saved = doc.save()
  doc.edit(reorderPin(doc.value,1,2))
  assert.deepEqual(surveyFor(doc.value).pins.map(p => p.id),[2,3,1])
  doc.edit(editPin(doc.value,3,null))
  assert.equal(surveyFor(doc.value).closed,false)
  doc.undo()
  doc.undo()
  assert.equal(doc.save(),saved)
  doc.edit(position('donut'))
  assert.equal(surveyFor(doc.value).pins.length,0)
  doc.edit(dropPin(doc.value,{u:240,v:105},'#112233'))
  doc.edit(position('sheet'))
  assert.deepEqual(surveyFor(doc.value),surveyFor(decodeScene(saved)))
  doc.edit(mixScene(doc.value,startMix(doc.value)))
  const mix = doc.value.mix
  doc.edit(dropPin(doc.value,{u:.2,v:.3}))
  assert.equal(doc.value.mix,mix)
  assert.deepEqual(decodeScene(doc.save()).surveys,doc.value.surveys)
})

test('scene reader accepts older files and rejects invalid pin data even on inactive surfaces', () => {
  const doc = new DonutDocument()
  const old = JSON.parse(doc.save())
  delete old.scene.surveys
  assert.deepEqual(decodeScene(JSON.stringify(old)).surveys,{})
  for (let i=0; i<pinLimit; i++) doc.edit(dropPin(doc.value,{u:i,v:i}))
  assert.throws(() => dropPin(doc.value,{u:0,v:0}),RangeError)
  doc.edit(position('sphere'))
  const saved = doc.save()
  for (const bad of [{color:'red'},{name:'x'.repeat(41)},{id:2},{v:361},{u:'0'},{name:null}]) {
    const failed = JSON.parse(saved)
    Object.assign(failed.scene.surveys.horn.pins[0],bad)
    assert.throws(() => doc.open(JSON.stringify(failed)),TypeError)
    assert.equal(doc.save(),saved)
  }
  assert.throws(() => doc.edit({surveys:{constructor:{}}}),TypeError)
})

test('Möbius ruler retraces a seam crossing, a half-turn and both endpoint representations', () => {
  const s = {...opening(),...position('mobius')}
  for (const [u,v] of [[356.4,3.6],[0,360],[360,360],[0,180],[360,180],[20,360]]) {
    const a = {u,v:.01}, b = {u:v,v:.99}
    const forward = ruler({...s,probe:a,probe2:b}), back = ruler({...s,probe:b,probe2:a})
    assert.ok(Math.abs(forward.length-back.length)<1e-10)
    if (u===356.4) assert.ok(Math.abs(back.length-.1831801099)<1e-8)
    if (u===0 && v===360) assert.ok(forward.length<1e-10)
  }
  const flat = {...s,...position('sheet'),loopSize:.4}
  assert.equal(arcReading({...flat,probe:{u:0,v:.5}},true).touchesBoundary,true)
  assert.equal(arcReading({...flat,probe:{u:.5,v:.5}},true).touchesBoundary,false)
})

test('reversible seam study reproduces the 899-pin-pair experiment', () => {
  const {rows,max} = seamSurvey()
  assert.equal(rows.length,899)
  assert.ok(max<1e-10)
  assert.equal(rows[35].u1,3.6)
  assert.ok(Math.abs(rows[35].forward-.1831801099)<1e-8)
  assert.equal(tableCsv(rows).trim().split('\r\n').length,900)
})

test('all 121 surface pairs and five correspondences move one mesh, with the same readings as the inspector', () => {
  const s=opening(), initial=startMix(s)
  const NU=8,NV=6,n=(NU+1)*(NV+1), grid=new MorphGrid()
  const buffers={NU,NV,base:new Float32Array(3*n),pos:new Float32Array(3*n),
    sx:new Float32Array(n),sy:new Float32Array(n)}
  const rgba=new Uint8Array(4*n)
  for (const source of SHAPE_IDS) for (const target of SHAPE_IDS) for (const match of matches) {
    const mix={...initial,a:shapeSlot(initial.a,source),b:shapeSlot(initial.b,target),
      motion:{...defaultMotion,match},position:.375}
    const moving=transition(mix), mid=mixScene(s,mix)
    assert.equal(mixLayers(mix).dual,false)
    assert.equal(mid.shapeId,source)
    const swapped = mixScene(s,swapMix(mix))
    grid.write(moving,buffers,rgba)
    for(const [i,j] of [[0,0],[1,4],[6,2],[8,6]]) {
      const k=j*(NU+1)+i,p={u:i/NU,v:j/NV}
      const a=nativeUV(source,p),b=nativeUV(target,mapUV(p,match))
      const left=SHAPES[source].point(a.u,a.v),right=SHAPES[target].point(b.u,b.v)
      const actual=inspectPoint(mid,a),other=inspectPoint(swapped,a)
      assert.deepEqual(actual.xyz,other.xyz)
      for (let d=0;d<3;d++) {
        const want=left[d]*.625+right[d]*.375
        assert.ok(Math.abs(actual.xyz[d]-want)<1e-12)
        assert.ok(Math.abs(buffers.pos[3*k+d]-want)<2e-7,source+' '+target+' '+match)
      }
      assert.equal(rgba[4*k+3],255)
      assert.ok(Math.abs(buffers.sx[k]-actual.value.x)<2e-6)
      assert.ok(Math.abs(buffers.sy[k]-actual.value.y)<2e-6)
      assert.deepEqual(morphPoint({...moving,t:0},a),left)
      assert.deepEqual(morphPoint({...moving,t:1},a),right)
    }
  }
})

test('all easing and stagger combinations preserve endpoints, including a nonlinear motion and a portable scene', () => {
  const s=opening()
  for(const ease of easings) for(const front of fronts) {
    const style={...defaultMotion,ease,front,delay:85,twist:60,spin:-30,lift:.3,inflate:22,ripple:.2}
    const m={source:'donut',target:'tube',style}
    const p={u:90,v:180}
    for(const t of [0,.25,.5,.75,1]) {
      const f=localMix(style,t,.25,.5)
      assert.ok(f>=0 && f<=1)
      assert.ok(morphPoint({...m,t},p).every(Number.isFinite))
    }
    assert.deepEqual(morphPoint({...m,t:0},p),SHAPES.donut.point(90,180))
    assert.deepEqual(morphPoint({...m,t:1},p),SHAPES.tube.point(90,.5))
  }
  assert.equal(localMix({...defaultMotion,front:'Along U',delay:50},.5,.25,.9),.75)
  for(let i=0;i<shapeStudies.length;i++) {
    const mid=mixScene(s,shapeStudy(startMix(s),i))
    const doc=new DonutDocument(mid)
    const p=mid.probe2
    doc.edit({probe:p})
    assert.equal(doc.value.mix.position,.5)
    assert.deepEqual(point3(doc.value,p),point3(mid,p))
    doc.edit(dropPin(doc.value,p))
    assert.deepEqual(measurePins(doc.value).points[0].xyz,inspectPoint(mid,p).xyz)
    const again=decodeScene(doc.save())
    assert.deepEqual(again.mix.motion,mid.mix.motion)
    assert.deepEqual(inspectPoint(again),inspectPoint(doc.value))
    assert.ok(Number.isFinite(ruler(again).length))
    assert.ok(Number.isFinite(arcReading(again).length))
    assert.equal(sceneShape(again).fieldAt(p.u,p.v).x,readPoint(again,p).x)
    const c=calculus(again)
    assert.ok(Math.abs(c.value-readPoint(again,{...p,u:c.t}).y)<1e-8)
    assert.throws(()=>doc.edit({mix:{...again.mix,motion:{...again.mix.motion,delay:101}}}))
    const legacy=JSON.parse(doc.save())
    delete legacy.scene.mix.motion
    assert.deepEqual(decodeScene(JSON.stringify(legacy)).mix.motion,defaultMotion)
  }
})

test('the pinch example closes the inner radius continuously and the guided examples are reversible', () => {
  const s=opening(), m=shapeStudy(startMix(s),0)
  const mid=mixScene(s,m)
  assert.ok(Math.abs(point3(mid,{u:0,v:180})[0]-.29)<1e-12)
  const doc=new DonutDocument(s)
  for (const [group,id] of [['wave-lab','numbers'],['surface','shape'],['inspection','probe'],['measurement','arc'],
    ['measurement','pins'],['measurement','ruler'],['graphs','scope'],['analysis','calculus']]) {
    const example=toolExample(group,id,s)
    doc.edit(example.apply(s))
    if (id==='pins') assert.equal(measurePins(doc.value).legs.length,3)
    if (id==='calculus') assert.ok(Math.abs(calculus(doc.value).area-360/Math.PI)<1e-6)
    doc.undo()
    assert.deepEqual(doc.value,s)
  }
})

const morphing = (source, target, at, motion = {}) => {
  const s = { ...opening(), ...position(source) }
  const mix = startMix(s)
  return mixScene(s, { ...mix, a: shapeSlot(mix.a, source), b: shapeSlot(mix.a, target), position: at, motion: { ...mix.motion, ...motion } })
}

test('the small circle keeps its size on every morphing surface', () => {
  for (const source of SHAPE_IDS) for (const target of SHAPE_IDS) {
    if (source === target) continue
    const s = morphing(source, target, .5)
    const shape = sceneShape(s), at = s.probe, centre = shape.point(at.u, at.v)
    for (let i = 0; i < 16; i++) {
      const p = wrapPosition(shape, circlePoint(shape, at, .05, i / 16))
      for (const axis of ['u', 'v']) assert.ok(p[axis] >= shape[axis].min && p[axis] <= shape[axis].max, source + ' to ' + target)
      const end = shape.point(p.u, p.v)
      assert.ok(Math.hypot(...end.map((x, k) => x - centre[k])) <= .05 + 1e-9, source + ' to ' + target)
    }
  }
  // These read 14.70 and 20.96 when the first shape's own size was used.
  for (const [source, target, at] of [['horn', 'sphere', .5], ['donut', 'sphere', .75], ['donut', 'horn', .5]]) {
    const ring = arcReading({ ...morphing(source, target, at), loopSize: .2 }, true)
    assert.ok(Math.abs(ring.length / ring.flatLength - 1) < .05, source + ' to ' + target + ' ' + ring.length)
  }
  // The lift once brought two points of the chart to one height, and the circle divided by zero.
  assert.ok(Number.isFinite(arcReading(morphing('donut', 'sheet', .5, { lift: -.21 }), true).length))
})

const between = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
const onEdge = (shape, p) => ['u', 'v'].some(k => !shape[k].wraps && (p[k] <= shape[k].min || p[k] >= shape[k].max))
/** The length of a ray on the surface, added up from many small circles along the same angle. */
function rayLength(s, shape, turn, steps = 200) {
  let from = point3(s, s.probe), length = 0
  for (let i = 1; i <= steps; i++) {
    const to = point3(s, circlePoint(shape, s.probe, s.loopSize * i / steps, turn))
    length += between(from, to)
    from = to
  }
  return length
}
/** The length of a straight line in the two coordinates, added up without the solver. */
function lineLength(s, a, b, steps = 4096) {
  let from = point3(s, a), length = 0
  for (let i = 1; i <= steps; i++) {
    const to = point3(s, { u: a.u + (b.u - a.u) * i / steps, v: a.v + (b.v - a.v) * i / steps })
    length += between(from, to)
    from = to
  }
  return length
}
function checkCircle(s, name, turns, tolerance) {
  const shape = sceneShape(s), here = point3(s, s.probe)
  for (const turn of turns) {
    const p = circlePoint(shape, s.probe, s.loopSize, turn), at = name + ' at ' + turn * 360
    assert.ok(between(here, point3(s, p)) <= s.loopSize * (1 + 1e-6), at + ' is too far')
    const straight = !['disc', 'sphere'].includes(shape.family)
    if (onEdge(shape, p)) continue
    const length = straight ? lineLength(s, s.probe, p) : rayLength(s, shape, turn)
    assert.ok(Math.abs(length / s.loopSize - 1) < tolerance, at + ' has length ' + length)
  }
}

test('every ray of the small circle has the circle\'s length on all 550 morphs', () => {
  for (const source of SHAPE_IDS) for (const target of SHAPE_IDS) {
    if (source === target) continue
    for (const at of [.02, .25, .5, .75, .98]) {
      checkCircle({ ...morphing(source, target, at), loopSize: .2 }, source + ' to ' + target + ' ' + at, [.04, .54], .01)
    }
  }
})

test('the small circle holds on random morphs, with every front, match, twist and ripple', () => {
  let seed = 892
  const random = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
  const pick = list => list[Math.floor(random() * list.length)]
  const straight = SHAPE_IDS.filter(id => !['disc', 'sphere'].includes(SHAPES[id].family))
  for (let i = 0; i < 240; i++) {
    const source = pick(straight), target = pick(SHAPE_IDS), { u, v } = SHAPES[source]
    const motion = { ease: pick(easings), front: pick(fronts), match: pick(matches), delay: Math.floor(random() * 86),
      spin: Math.round(random() * 720 - 360), twist: Math.round(random() * 720 - 360), lift: random() * 2 - 1,
      inflate: Math.round(random() * 160 - 80), ripple: random() < .5 ? 0 : random() * .5, waves: 1 + Math.floor(random() * 12) }
    const s = { ...morphing(source, target, .01 + .98 * random(), motion), loopSize: .1 + .5 * random(),
      probe: { u: u.min + (u.max - u.min) * random(), v: v.min + (v.max - v.min) * random() } }
    checkCircle(s, JSON.stringify([source, target, s.mix.position, s.loopSize, s.probe, motion]), [.04, .37, .71], .04)
  }
})

test('rays leave at their true angle where the coordinates have different units', () => {
  // Degrees against a share from 0 to 1. Half a degree of bearing once turned a ray by 40.
  for (const [source, target, at] of [['tube', 'horn', .98], ['tube', 'sheet', .5], ['mobius', 'horn', .98], ['horn', 'sphere', .5]]) {
    const s = { ...morphing(source, target, at), loopSize: 1e-4 }, shape = sceneShape(s), here = point3(s, s.probe)
    const tangent = k => {
      const h = 1e-6 * (shape[k].max - shape[k].min)
      const side = sign => point3(s, { ...s.probe, [k]: s.probe[k] + sign * h })
      return side(1).map((x, i) => x - side(-1)[i])
    }
    const dot = (p, q) => p.reduce((sum, x, i) => sum + x * q[i], 0)
    const unit = p => p.map(x => x / Math.sqrt(dot(p, p)))
    const east = unit(tangent('u')), up = tangent('v'), north = unit(up.map((x, i) => x - dot(up, east) * east[i]))
    for (const degrees of [.5, 30, 100, 179.5, 180.5, 290]) {
      const way = point3(s, circlePoint(shape, s.probe, s.loopSize, degrees / 360)).map((x, i) => x - here[i])
      const found = Math.atan2(dot(way, north), dot(way, east)) * 180 / Math.PI
      assert.ok(Math.abs((found - degrees + 540) % 360 - 180) < .1, source + ' to ' + target + ' ' + degrees + ' left at ' + found)
    }
  }
})

test('a small circle stays inside its radius next to an opening edge', () => {
  for (const [source, target, at, probe] of [['sheet', 'mobius', .25, { u: .3, v: .6 }], ['sphere', 'mobius', .75, { u: 232, v: 60 }]]) {
    const s = { ...morphing(source, target, at), loopSize: .2, probe }, here = point3(s, probe)
    const ring = arcReading(s, true)
    // These read 6.77 and 4.77, with points 1.1 and 1.9 away.
    assert.ok(ring.length < 1.2 * ring.flatLength, source + ' ' + ring.length)
    assert.ok(ring.route.points.every(p => between(here, point3(s, wrapPosition(sceneShape(s), p))) <= .2 + 1e-6), source)
  }
})

test('a ray that starts on an opened seam keeps its direction', () => {
  const s = { ...morphing('horn', 'sheet', .15), loopSize: .2, probe: { u: 30, v: 180 } }
  const p = circlePoint(sceneShape(s), s.probe, .2, 0)
  // More than half a turn away, which was once taken the short way round to the wrong edge.
  assert.ok(p.u > 230 && p.u < 260, String(p.u))
  assert.ok(Math.abs(lineLength(s, s.probe, p) - .2) < .001)
})

test('a small circle follows every ripple', () => {
  const s = { ...morphing('sheet', 'sheet', .5, { ripple: .5, waves: 11, inflate: -80 }), loopSize: .2, probe: { u: .25, v: .5 } }
  const ring = arcReading(s, true)
  assert.ok(ring.length < 1.1 * ring.flatLength, String(ring.length)) // It read 28.6.
  checkCircle(s, 'ripples', Array.from({ length: 24 }, (_, i) => i / 24), .005)
})

test('a ray passes the crease where a staggered morph sets off', () => {
  const s = { ...morphing('sphere', 'sphere', .026, { ease: 'Linear', front: 'Wave', match: 'Reverse U', delay: 57, spin: -310,
    twist: -238, lift: .16, inflate: 61, ripple: .44, waves: 3 }), loopSize: .4543, probe: { u: 144.0488, v: 0 } }
  const length = rayLength(s, sceneShape(s), 195 / 360, 800)
  assert.ok(Math.abs(length / s.loopSize - 1) < .02, String(length)) // It once stopped there and read 18.4.
})

test('no step of a ray jumps over a steep wave', () => {
  const s = { ...morphing('disc', 'sheet', .503156303530559, { ease: 'Ease in', front: 'Wave', match: 'Reverse V', delay: 84, spin: -285,
    twist: 80, lift: -.4, inflate: -73, ripple: .08, waves: 11 }), loopSize: .5015926596475765, probe: { u: 339.05758132226765, v: .6421981840394437 } }
  const length = rayLength(s, sceneShape(s), 285 / 360, 800)
  assert.ok(Math.abs(length / s.loopSize - 1) < .03, String(length)) // With steps of one size it read twice this.
})

test('a ray sets out from a pole whatever angle the position has', () => {
  const s = { ...morphing('sphere', 'saddle', .33339, { ease: 'Smoother', front: 'From center', match: 'Reverse V', delay: 49, spin: 275,
    twist: 111, lift: -.59, inflate: 72, ripple: .34, waves: 11 }), loopSize: .14, probe: { u: 347.5, v: 0 } }
  for (const turn of [0, 195 / 360, 285 / 360]) assert.ok(Math.abs(rayLength(s, sceneShape(s), turn) / .14 - 1) < .02, String(turn))
})

test('the opened centre of a disc is an edge', () => {
  const s = { ...morphing('disc', 'donut', .5), loopSize: .2, probe: { u: 0, v: 0 } }, here = point3(s, s.probe)
  const ring = arcReading(s, true)
  assert.equal(ring.touchesBoundary, true)
  assert.ok(ring.route.points.every(p => between(here, point3(s, wrapPosition(sceneShape(s), p))) <= .2 + 1e-6))
  // A whole centre is an ordinary position.
  assert.equal(arcReading({ ...opening(), ...position('disc'), loopSize: .2, probe: { u: 0, v: .4 } }, true).touchesBoundary, false)
})

/** Morphs of every kind, and more of the hard ones: next to either end, and from an edge, a pole or a pinch. */
function* morphs(count, seed, shapes = SHAPE_IDS) {
  const random = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
  const pick = list => list[Math.floor(random() * list.length)]
  for (let i = 0; i < count; i++) {
    const source = pick(shapes), target = pick(SHAPE_IDS), { u, v } = SHAPES[source]
    const share = () => pick([random(), random(), random(), 0, 1, .5, .003])
    const motion = i % 4 ? { ease: pick(easings), front: pick(fronts), match: pick(matches), delay: Math.floor(random() * 86),
      spin: Math.round(random() * 720 - 360), twist: Math.round(random() * 720 - 360), lift: random() * 2 - 1,
      inflate: Math.round(random() * 160 - 80), ripple: random() < .5 ? 0 : random() * .5, waves: 1 + Math.floor(random() * 12) } : {}
    const at = pick([random(), random(), .001, .01, .99, .999])
    yield { random, name: JSON.stringify([source, target, at, motion]), s: { ...morphing(source, target, at, motion), loopSize: .1 + .5 * random(),
      probe: { u: u.min + (u.max - u.min) * share(), v: v.min + (v.max - v.min) * share() } } }
  }
}
/** The scene with one wave of n turns and nothing else on both sides. */
function oneWave(s, n) {
  const terms = [{ ...s.terms[0], n, m: 0, amount: { x: 1, y: 0 } }]
  const side = x => ({ ...x, deck: { ...x.deck, terms } })
  return { ...s, terms, mix: { ...s.mix, a: side(s.mix.a), b: side(s.mix.b) } }
}
const circleWalk = s => sample(s, () => measureWalk(sceneShape(s), s.terms, 'loop', s.probe, s.probe2, 'circle', s.loopSize))

test('a larger radius never ends a ray earlier', () => {
  const lines = SHAPE_IDS.filter(id => !['disc', 'sphere'].includes(SHAPES[id].family))
  for (const { s, name, random } of morphs(300, 5, lines)) {
    const shape = sceneShape(s), turn = random()
    const far = circlePoint(shape, s.probe, .7, turn), du = far.u - s.probe.u, dv = far.v - s.probe.v
    const wide = Math.abs(du) / (shape.u.max - shape.u.min) > Math.abs(dv) / (shape.v.max - shape.v.min)
    let last = 0
    for (let size = .02; size < .7; size += .02) {
      const p = circlePoint(shape, s.probe, size, turn)
      const along = wide ? (p.u - s.probe.u) / du : dv ? (p.v - s.probe.v) / dv : 0
      assert.ok(along >= last - 1e-9, name + ' radius ' + size + ' at ' + turn)
      last = along
    }
  }
  // Codex's two cases: a ring that is nearly a point, and a sheet that folds back just after the start.
  const ring = { ...morphing('donut', 'horn', .998), probe: { u: 0, v: 180 } }
  const fold = { ...morphing('sheet', 'sheet', .072, { front: 'Along U', delay: 80, inflate: -80, lift: .01 }), probe: { u: .073, v: .5 } }
  for (const s of [ring, fold]) for (const size of [.14, .15, .2, .21]) {
    const length = lineLength(s, s.probe, circlePoint(sceneShape(s), s.probe, size, 0), 65536)
    assert.ok(Math.abs(length / size - 1) < .001, size + ' has length ' + length)
  }
})

test('a ray sees a fold that lies just past the end of a piece', () => {
  // The three places of a piece can lie on one line although the sheet has turned back between them.
  for (const [u, size] of [[.089, .05], [.0855, .05], [.073, .2]]) {
    const s = { ...morphing('sheet', 'sheet', .072, { ease: 'Linear', front: 'Along U', delay: 80, inflate: -80, lift: .01 }), probe: { u, v: .5 } }
    const length = lineLength(s, s.probe, circlePoint(sceneShape(s), s.probe, size, 0), 16384)
    assert.ok(Math.abs(length / size - 1) < .003, u + ' has length ' + length)
  }
})

test('a full circle has one length and one edge flag, whatever bearing it is drawn from', () => {
  for (const { s, name, random } of morphs(120, 6)) {
    const read = arcStart => {
      const { length, touchesBoundary, short, route } = arcReading({ ...s, arcStart }, true)
      assert.ok(Number.isFinite(length), name)
      assert.ok(between(point3(s, route.points[0]), point3(s, route.points.at(-1))) < 1e-12, name)
      return { length, touchesBoundary, short }
    }
    assert.deepEqual(read(1 + Math.floor(random() * 358)), read(0), name)
  }
})

test('rays next to each other go round an opened centre together', () => {
  for (const [source, target, probe, size, rim] of [['disc', 'donut', { u: 0, v: .05 }, .2, .1], ['sphere', 'horn', { u: 232, v: 4 }, .3, .1]]) {
    const s = { ...morphing(source, target, .01), loopSize: size, probe }, shape = sceneShape(s)
    // All the way round. No two neighbours part by more than the width of the hole.
    let last = point3(s, circlePoint(shape, probe, size, 0))
    for (let i = 1; i <= 3600; i++) {
      const next = point3(s, circlePoint(shape, probe, size, i / 3600))
      assert.ok(between(last, next) < rim * size, source + ' at ' + i / 10 + ' ' + between(last, next))
      last = next
    }
  }
  const s = { ...morphing('disc', 'donut', .01), loopSize: .2, probe: { u: 0, v: .05 } }
  assert.ok(arcReading({ ...s, arcStart: 179, arcSweep: 2 }).length < .02) // It read 0.2587.
})

test('one wave has no net turn on a circle that does not go round the surface', () => {
  // Rays that part at a pinch or a cut leave two samples far apart, with whole turns between them.
  const quoted = oneWave({ ...morphing('sheet', 'mobius', .25), loopSize: .2 }, 10)
  assert.ok(Math.abs(circleWalk(quoted).walk.total) < 1e-6) // It read 360.
  const lines = SHAPE_IDS.filter(id => !['disc', 'sphere'].includes(SHAPES[id].family))
  let read = 0
  for (const { s, name, random } of morphs(250, 7, lines)) {
    if (transition(s.mix).source !== transition(s.mix).target) continue // Two shapes can have two fields.
    const { walk } = circleWalk(oneWave({ ...s, mix: { ...s.mix, motion: { ...s.mix.motion, match: 'Direct' } } }, 1 + Math.floor(random() * 12)))
    if (walk.noJoin || walk.throughPit) continue
    read++
    assert.ok(Math.abs(walk.total) < 1e-6, name + ' turned ' + walk.total)
  }
  assert.ok(read > 20, String(read))
})

test('a circle on a morph keeps within its work budget', () => {
  // Counted in looks at the surface, so the machine does not matter. The number is written out here, so
  // that a larger budget in the code does not raise it.
  const most = 125000
  const work = s => {
    const before = raysLooked(), out = circleWalk(s)
    assert.ok(out.route.points.every(p => Number.isFinite(p.u) && Number.isFinite(p.v)) && Number.isFinite(out.walk.total))
    assert.ok(out.steps >= CIRCLE_RAYS_LEAST && out.steps === out.route.points.length - 1)
    return { looks: raysLooked() - before, out }
  }
  for (const n of [1, 99]) for (const { s, name } of morphs(60, 8)) {
    const { looks } = work(oneWave(s, n))
    assert.ok(looks <= most, name + ' took ' + looks)
  }
  // One walk here took two seconds. Its rays run out, say so, and stop inside the radius.
  const s = { ...morphing('donut', 'horn', .999, { front: 'Wave', ease: 'Smoother', delay: 85, waves: 12 }), loopSize: .2, probe: { u: 0, v: 177 } }
  const { looks, out } = work(s), here = point3(s, s.probe)
  assert.ok(looks <= most, String(looks))
  assert.equal(out.short, true)
  assert.equal(arcReading(s, true).short, true)
  for (const p of out.route.points) assert.ok(between(here, point3(s, p)) <= .2 + 1e-9)
  assert.equal(circleWalk({ ...morphing('horn', 'sphere', .5), loopSize: .2 }).short, false)
})

test('a ray finds the narrow band where a front has not quite arrived', () => {
  const s = { ...morphing('conoid', 'disc', .999, { ease: 'Ease in', front: 'Wave', match: 'Reverse both', delay: 78, spin: 179, twist: -206,
    lift: -.538, inflate: 12.86, ripple: .1866, waves: 11 }), loopSize: .35275, probe: { u: 278.6575, v: 0 } }
  const length = rayLength(s, sceneShape(s), .5, 1500)
  assert.ok(Math.abs(length / s.loopSize - 1) < .01, String(length)) // It read 2.16 times the radius.
})

test('a circle of no size is its own position', () => {
  for (const source of ['tube', 'disc', 'sphere', 'donut']) {
    const s = morphing(source, 'sheet', .5)
    assert.deepEqual(circlePoint(sceneShape(s), s.probe, 0, .3), s.probe)
  }
})

test('reading a morph first leaves the scale of the shape itself alone', async () => {
  const fresh = await import(bundle + '#scale')
  const s = morphing('donut', 'sheet', .5)
  const moving = fresh.ringK(fresh.sceneShape(s))
  assert.ok(Math.abs(fresh.ringK(fresh.SHAPES.donut) - .42) < 1e-12)
  assert.equal(moving, fresh.ringK(fresh.SHAPES.donut))
})

test('a circle on a morph into a surface with edges finishes, and a missing field ends the turn', () => {
  for (const n of [2.5, 1.5]) for (const target of ['disc', 'sheet', 'saddle']) {
    const s = morphing('horn', target, .5)
    s.terms = addNumber(s.terms, n)
    s.mix.a.deck.terms = s.mix.b.deck.terms = s.terms
    const { route, walk } = sample(s, () => measureWalk(sceneShape(s), s.terms, 'loop', { u: 64, v: 0 }, s.probe2, 'circle', .2))
    assert.ok(route.points.every(p => p.v >= 0 && p.v <= 360) && Number.isFinite(walk.total), target)
  }
  let reads = 0
  const missing = () => {
    if (++reads > 1000) throw Error('still halving')
    return { x: NaN, y: NaN }
  }
  assert.equal(turnAlong(missing, 0, 1, { x: 1, y: 0 }, { x: NaN, y: NaN }), null)
})

test('the same saved surface can be applied and taken out twice', () => {
  const s = opening()
  const n = s.terms.find(t => t.m === 0).n
  const take = value => {
    const { left, taken } = takeOut(value.terms, n)
    assert.ok(taken.length)
    return { ...value, terms: left, shelf: shelve(value.shelf, taken, newTermId) }
  }
  const once = take(s)
  const twice = take({ ...once, terms: structuredClone(s.terms) })
  assert.equal(decodeScene(encodeScene(twice)).shelf.length, twice.shelf.length)
})

test('a pasted pin name keeps its words', () => {
  assert.equal(pinName('  inner\tring\r\n2 '), 'inner ring 2')
  const s = { ...opening(), ...dropPin(opening(), { u: 10, v: 20 }) }
  const id = surveyFor(s).pins[0].id
  const named = { ...s, ...editPin(s, id, { name: pinName('inner\tring') }) }
  assert.equal(surveyFor(decodeScene(encodeScene(named))).pins[0].name, 'inner ring')
})
