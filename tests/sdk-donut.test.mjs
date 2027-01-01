import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: ['scene', 'math', 'math/deform', 'surface/deformation', 'math/measure', 'examples', 'math/fft', 'math/pins', 'gallery', 'navigation', 'morph', 'survey', 'guides', 'lessons', 'math/pull', 'math/analyse', 'math/rings', 'calculator', 'calculus', 'research', 'encyclopedia', 'sources'].map(id =>
    "export * from '@waterfallsim/donut/" + id + "'").join('\n'), resolveDir: process.cwd() + '/packages/waterfall-core/extensions/donut' },
  bundle: true, write: false, format: 'esm', platform: 'neutral', target: 'es2022',
})
const bundle = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
const {
  measureWalk, measurePath, walkTurn, turnAlong, unwrapAlong, directionAlong, readBetween, storedPair,
  readBackCount, readBackPlain, findZeros, nextPow2,
  pathBetween, pathBetweenOn, positionsAlong, loopRound, smallCircle, takeOut, shelve, newTermId, pinName,
  dropPin, surveyPatch, editPin, surveyFor, reorderPin, measurePins, surveyCSV, pinLimit,
  browsePresets, presetSections, surfaceLibrary, capture, presetScene, fft,
  DonutDocument, opening, recall, sample, position, readPoint, addNumber, encodeScene, decodeScene,
  SHAPE_IDS, SHAPES, PRESETS, GUIDES, lesson, pullOnLine, OPS, spreadNow,
  MorphGrid, shapeSlot, shapeStudies, shapeStudy, transition, sceneShape, nativeUV, morphPoint, mapUV, localMix,
  defaultMotion, easings, fronts, matches, motionDials, blends, loops, toolExample, point3,
  startMix, mixScene, swapMix, blendRows, mixLayers, presetSlot, ruler, inspectPoint, arcReading, moveView, zoomView, homeView, CameraNavigation,
  pullIndex, compareSpectrum, calculate, integrate, differentiate, calculus, gridTrial, gridSurvey, seamSurvey, catalog, searchArticles, worked, presetTerms, studies, tableCsv, references, controlArticles,
} = await import(bundle)

test('the WaterfallScript example reads the opening field without moving the probe', async () => {
  const result = await build({
    stdin: {
      contents: "export * from '@waterfallsim/donut/automation'",
      resolveDir: process.cwd() + '/packages/waterfall-core/extensions/donut',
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

test('reading a morph first leaves the scale of the shape itself alone', async () => {
  const fresh = await import(bundle + '#scale')
  const s = morphing('donut', 'sheet', .5)
  const moving = fresh.ringK(fresh.sceneShape(s))
  assert.ok(Math.abs(fresh.ringK(fresh.SHAPES.donut) - .42) < 1e-12)
  assert.equal(moving, fresh.ringK(fresh.SHAPES.donut))
})

test('a circle that leaves a morphing surface finishes and has no turn', () => {
  // Off the edge of a disc or a sheet a number that is not whole has no field. The walk halved for ever there.
  let reads = 0
  const missing = () => {
    if (++reads > 1000) throw Error('still halving')
    return { x: NaN, y: NaN }
  }
  assert.equal(turnAlong(missing, 0, 1, { x: 1, y: 0 }, { x: NaN, y: NaN }), null)
  assert.equal(turnAlong(missing, 0, 1, { x: NaN, y: NaN }, { x: 1, y: 0 }), null)
  assert.equal(turnAlong(missing, 0, 1, { x: 1, y: 0 }, { x: Infinity, y: 0 }), null)
  for (const n of [2.5, 1.5]) {
    const s = morphing('horn', 'disc', .5)
    s.terms = s.mix.a.deck.terms = s.mix.b.deck.terms = addNumber(s.terms, n)
    const { walk } = sample(s, () => measureWalk(sceneShape(s), s.terms, 'loop', { u: 64, v: 0 }, s.probe2, 'circle', .2))
    // The panel prints the turn unless one of these is set.
    assert.ok(walk.noJoin && !walk.throughPit)
    assert.ok(walk.cum.every(Number.isFinite) && Number.isFinite(walk.total))
  }
})

test('a circle reads when a morph brings the measured tube or its distance from the axis to nothing', () => {
  // The circle divides by the tube, read as the height at (0, 90), and by the distance from the axis at the probe.
  const tube = morphing('donut', 'sheet', .5, { lift: -.21 })
  const axis = { ...morphing('horn', 'disc', .5, { front: 'Along V', delay: 50, lift: -.5 }), probe: { u: 30, v: 0 } }
  assert.equal(sceneShape(tube).point(0, 90)[2], 0)
  assert.equal(sceneShape(axis).point(0, 0)[0], 0)
  for (const s of [tube, axis]) {
    assert.ok(Number.isFinite(arcReading(s, true).length))
    const { route } = sample(s, () => measureWalk(sceneShape(s), s.terms, 'loop', s.probe, s.probe2, 'circle', .2))
    assert.ok(route.points.every(p => Number.isFinite(p.u) && Number.isFinite(p.v)))
  }
})

/** Count real field evaluations. A bad subdivision must fail even on a fast machine. */
const counted = (s, kind = 'loop', loop = 'circle') => {
  const shape = sceneShape(s)
  let reads = 0
  const fieldAt = (u, v) => {
    // At most 4,801 samples, six seam/jump checks per step and 20,000
    // refinements (two reads each plus a midpoint per 50 for pit searches).
    if (++reads > 75000) throw Error('unbounded walk')
    return storedPair(shape, s.terms, u, v)
  }
  const measured = sample(s, () => measureWalk({ ...shape, fieldAt }, s.terms, kind, s.probe, s.probe2, loop, s.loopSize))
  return { ...measured, reads }
}

test('an almost axial circle with twenty stripes on just the first deck finishes', () => {
  const s = morphing('donut', 'mobius', .5, { spin: 90, lift: -.22 })
  s.mix.a.deck.terms = [{ ...s.terms[0], n: 20, amount: { x: 1, y: 0 } }]
  s.mix.b.deck.terms = []
  const probe = { u: 64, v: .01 }
  const { route, walk, reads } = counted({ ...mixScene(s, s.mix), probe, loopSize: .6 })
  assert.ok(reads < 25000)
  assert.ok(route.points.every(p => Math.abs(p.u - probe.u) <= 180 && Math.abs(p.v - probe.v) <= 180))
  assert.ok(Number.isFinite(walk.total) && Math.abs(walk.total) < 1e-6)
})

test('a joined loop still reads every turn on the thin morph in either fader direction', () => {
  const s = morphing('donut', 'tube', .5, { lift: .09 })
  s.mix.a.deck.terms = [{ ...s.terms[0], n: 20, amount: { x: 1, y: 0 } }]
  s.mix.b.deck.terms = []
  for (const m of [s.mix, swapMix(s.mix)]) {
    const { walk } = counted({ ...mixScene(s, m), probe: { u: 64, v: 108 } }, 'loop', 'u')
    assert.ok(!walk.noJoin && !walk.throughPit)
    assert.ok(Math.abs(walk.total - 20 * 360) < 1e-6)
  }
})

test('a direction that turns at every scale ends the walk instead of freezing the page', () => {
  // Halving 2^17 / 3 turns leaves ±120° modulo 360° through depth 17.
  // A depth limit alone would visit over half a million leaves.
  let reads = 0
  const wild = t => {
    if (++reads > 25000) throw Error('still halving')
    const a = 2 * Math.PI * (2 ** 17 / 3) * t
    return { x: Math.cos(a), y: Math.sin(a) }
  }
  assert.equal(turnAlong(wild, 0, 1, wild(0), wild(1)), null)
  // Each of these 64 steps fits separately, but together they exhaust one walk.
  reads = 0
  const samples = Array.from({ length: 65 }, (_, i) => ({ t: i / 64, pair: wild(i / 64) }))
  assert.ok(unwrapAlong(wild, samples).every(value => value === null))
  reads = 0
  const path = samples.map(({ t }) => ({ u: t, v: 0 }))
  const unresolved = walkTurn({ ...SHAPES.sheet, fieldAt: wild }, [], path)
  assert.ok(unresolved.noJoin && unresolved.cum.every(value => value === 0))
  assert.equal(readBetween(SHAPES.sheet, [], path[0], path.at(-1), unresolved).rate, null)
  // A jump survives all thirty halvings. The last half is still unresolved.
  const jump = t => t < .5 ? { x: 1, y: 0 } : { x: 0, y: 1 }
  assert.equal(turnAlong(jump, 0, 1, jump(0), jump(1)), null)
  const walk = walkTurn({ ...SHAPES.sheet, fieldAt: jump }, [], [{ u: 0, v: 0 }, { u: 1, v: 0 }])
  assert.ok(walk.noJoin && !walk.throughPit)
  assert.equal(unwrapAlong(jump, [0, 1].map(t => ({ t, pair: jump(t) })))[1], null)
})

test('surface paths reject an invalid resolution before allocating points', () => {
  const s = opening(), sh = sceneShape(s)
  for (const n of [0, 1.5, 65538, Infinity]) {
    assert.throws(() => pathBetween(s.probe, s.probe2, n), RangeError)
    assert.throws(() => pathBetweenOn(sh, s.probe, s.probe2, n), RangeError)
    assert.throws(() => smallCircle(sh, s.probe, .2, n), RangeError)
    assert.throws(() => loopRound(sh, s.probe, 'u', n), RangeError)
    assert.throws(() => directionAlong(sh, s.terms, s.probe.v, n), RangeError)
    if (n > 0) assert.throws(() => positionsAlong(sh.u, n, true), RangeError)
  }
  // 65,536 segments use 65,537 samples including both endpoints.
  const long = Array(65538).fill({ ...s.probe, pair: { x: 1, y: 0 } })
  assert.throws(() => walkTurn(sh, [], long), RangeError)
  assert.throws(() => unwrapAlong(() => long[0].pair, long), RangeError)
})

test('Donut rejects oversized spectra and pit searches before sampling', () => {
  const s = opening(), sh = sceneShape(s)
  const never = () => assert.fail('read the field before checking the grid')
  for (const n of [0, 1.5, 65537, Infinity]) {
    assert.throws(() => readBackCount(sh, s.terms, -8, 8, n), RangeError)
    assert.throws(() => readBackPlain({ ...sh, fieldAt: never }, s.terms, 0, -8, 8, n), RangeError)
    assert.throws(() => findZeros(never, 0, 1, n), RangeError)
  }
  // A modest sample request can also expand past the limit to fit the bars.
  assert.throws(() => readBackCount(sh, s.terms, -16384, 8), RangeError)
  assert.throws(() => readBackPlain(sh, s.terms, 0, -8, 16384), RangeError)
  assert.equal(readBackCount(sh, s.terms, -8, 8, 65536), 65536)
  assert.equal(nextPow2(2 ** 30 + 1), 2 ** 31)
  assert.throws(() => nextPow2(Infinity), RangeError)
})

test('refining many shallow dips cannot consume unlimited field reads', () => {
  // The maximum resolution, with a local minimum every other step.
  let reads = 0
  const fieldAt = u => {
    if (++reads > 100000) throw Error('unbounded pit search')
    return { x: .55 + .45 * Math.cos(4800 * Math.PI * u), y: 0 }
  }
  const { points } = measurePath(SHAPES.sheet, 'between', { u: 0, v: 0 }, { u: 1, v: 0 }, 'circle', .2, 4800)
  const walk = walkTurn({ ...SHAPES.sheet, fieldAt }, [], points)
  assert.ok(walk.noJoin, 'an incomplete pit search cannot certify a turn')
})

test('a ring walk that runs out of refinements leaves no partial turn', () => {
  // Two large opposite waves can make the derivative bound much larger than
  // the observed field. Every segment then needs further subdivision.
  const s = { ...opening(), spread: 'rings', pin: { u: 0, v: 0 } }
  const terms = [1e6, -1e6].map(x => ({ n: 99, amount: { x, y: 0 } }))
  let reads = 0
  const fieldAt = u => {
    if (++reads > 20100) throw Error('unbounded ring walk')
    return { x: Math.cos(u), y: Math.sin(u) }
  }
  const path = pathBetween(s.pin, { u: .25, v: .1 }, 8)
  const walk = sample(s, () => walkTurn({ ...SHAPES.sheet, fieldAt }, terms, path))
  assert.ok(walk.noJoin && !walk.throughPit && walk.cum.every(n => n === 0))
})

test('a morph that opens a seam keeps every sampled pair inside both decks', () => {
  const s = { ...morphing('horn', 'disc', .5), probe: { u: 0, v: 360 }, loopSize: .6 }
  s.mix.b.deck.terms = [{ ...s.terms[0], n: 99, amount: { x: 1, y: 0 } }]
  const { route } = counted(s)
  for (let i = 0; i <= 720; i++) {
    const p = route.pointAt(i / 720), z = readPoint(s, p)
    assert.ok(p.v >= 0 && p.v <= 360 && Math.hypot(z.x, z.y) <= 3, JSON.stringify({ p, z }))
  }
  const open = counted(s, 'loop', 'v')
  assert.ok(!open.route.closed && open.walk.noJoin, 'an opened coordinate is no longer a loop')
})

test('a circle beside an opened angular seam stays on the near edge', () => {
  for (const [id,v] of [['disc', .75], ['sphere', 90]]) for (const u of [0, 360]) {
    const s = { ...morphing(id, 'sheet', .5), probe: { u, v }, loopSize: .2 }
    const arc = arcReading(s, true)
    for (let i = 0; i <= 64; i++) {
      const p = arc.route.pointAt(i / 64)
      assert.ok(Math.abs(p.u - u) < 20, JSON.stringify({ id, u, p }))
    }
    assert.ok(arc.touchesBoundary && counted(s).walk.noJoin)
  }
})

test('an opened centre or pole cannot add a chord across the entire sheet', () => {
  for (const [id,v] of [['disc', 0], ['saddle', .05], ['sphere', 0], ['sphere', 179]]) {
    const s = { ...morphing(id, 'sheet', .99), probe: { u: 180, v }, loopSize: .1 }
    const arc = arcReading(s, true)
    assert.ok(arc.length < 4 * arc.flatLength, id + ' path ' + arc.length)
    assert.ok(arc.touchesBoundary && counted(s).walk.noJoin)
  }
})

test('an edited file cannot give one surface a probe in the units of another', () => {
  const s = morphing('disc', 'sheet', .5)
  s.mix.a.deck.terms = [{ ...s.terms[0], n: 99, amount: { x: 1, y: 0 } }]
  const file = JSON.parse(encodeScene(s))
  // A donut angle of 108° would become a disc radius of 108 in the field.
  Object.assign(file.scene, position('donut', { u: 64, v: 108 }))
  assert.throws(() => decodeScene(JSON.stringify(file)), TypeError)
})

test('a circle on a morph has a believable length when a measured size is near nothing or below it', () => {
  const at = (s, u, v, loopSize) => ({ ...s, probe: { u, v }, loopSize })
  const scenes = {
    // a tube of -0.00000000000000003, which gave a path of 5,500,000,000,000,000
    rounding: at(morphing('donut', 'tube', .5, { lift: .09 }), 64, 108, .2),
    // 0.00000000015 from the axis, which froze the page with one wave of 20
    axis: at(morphing('donut', 'mobius', .5, { spin: 90, lift: -.22 }), 64, .01, .6),
    // A small positive divisor is equally unsafe, even well above rounding noise.
    narrow: at(morphing('donut', 'sheet', .999), 64, 108, .2),
    // a tube of -0.58 turns the circle round and puts its middle too far out
    below: at(morphing('donut', 'tube', .98), 64, 108, .2),
    inside: at(morphing('donut', 'saddleinv', .98), 64, 108, .2),
  }
  for (const [name, s] of Object.entries(scenes)) {
    const { length, flatLength } = arcReading(s, true)
    assert.ok(length > flatLength / 4 && length < flatLength * 4, `${name}: ${length} for a flat circle of ${flatLength}`)
    const { route, walk } = counted(s)
    assert.ok(!walk.throughPit && Math.abs(walk.total) < 1e-6, `${name}: turned ${walk.total}`)
    // Anticlockwise: a quarter of the way round, the circle is further round the tube.
    assert.ok(route.points[180].v > s.probe.v, name)
  }
  // A size that can be used is used. The flat ends of the scale are the donut's own 0.42 and the morph's 0.105.
  const thin = at(morphing('donut', 'sheet', .75), 64, 90, .2)
  const { route } = sample(thin, () => measureWalk(sceneShape(thin), thin.terms, 'loop', thin.probe, thin.probe2, 'circle', .2))
  assert.ok(Math.abs((route.points[180].v - 90) * Math.PI / 180 - .2 / .105) < 1e-9)
})

test('seeded walks stay bounded across every surface pair, blend and fader direction', t => {
  let seed = 0xd0a017
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  const pick = list => list[Math.floor(random() * list.length)]
  const spreads = ['stripes', 'rings', 'diamonds', 'cross', 'fan', 'swirl']
  const unit = () => pick([0, .00001, .5, .99999, 1, random(), random()])
  const probe = id => nativeUV(id, { u: unit(), v: unit() })
  const deck = id => {
    const s = { ...opening(), ...position(id, probe(id)), probe2: probe(id), pin: probe(id), spread: pick(spreads) }
    const n = pick([-99, -.5, 0, 1, 2.5, 7, 20, 99])
    return { ...capture(s), terms: [{ ...s.terms[0], n, amount: { x: 1, y: 0 } }] }
  }
  let cases = 0, maxReads = 0, longest = 0
  for (const a of SHAPE_IDS) for (const b of SHAPE_IDS) for (const mode of blends) {
    const motion = { ease: pick(easings), front: pick(fronts), match: pick(matches) }
    for (const [key, [, lo, hi, step]] of Object.entries(motionDials))
      motion[key] = lo + Math.round(unit() * (hi - lo) / step) * step
    const base = { ...opening(), loopSize: pick([.1, .2, .6]), arcStart: Math.floor(360 * random()), arcSweep: pick([-360, -45, 90, 360]) }
    const mix = { ...startMix(base), position: pick([.001, .25, .5, .75, .999, random()]), mode, motion }
    mix.a = { ...mix.a, deck: deck(a) }
    mix.b = { ...mix.b, deck: deck(b) }
    for (const m of [mix, swapMix(mix)]) {
      const s = mixScene(base, m), sh = sceneShape(s)
      const label = [a, b, mode, m.flipped, seed].join(' ')
      assert.doesNotThrow(() => encodeScene(s), label)
      const arc = arcReading(s, !m.flipped, 64)
      const line = ruler(s, 64)
      const board = { ...s, ...dropPin(s, s.probe) }
      const pins = measurePins({ ...board, ...dropPin(board, s.probe2) }, 64)
      assert.ok(Math.abs(pins.length - line.length) < 1e-9, label)
      for (const r of [arc, line]) {
        longest = Math.max(longest, r.length)
        assert.ok(r.length >= 0 && r.length < 256 && r.chord <= r.length + 1e-9, label)
        for (const pair of [r.first, r.last]) assert.ok(Math.hypot(pair.x, pair.y) <= 1 + 1e-9, label)
      }
      for (const loop of loops(s.shapeId)) {
        const route = measurePath(sh, 'loop', s.probe, s.probe2, loop, s.loopSize, 32)
        for (let i = 0; i <= 32; i++) {
          const p = route.pointAt(i / 32)
          const z = readPoint(s, p)
          assert.ok(Math.hypot(z.x, z.y) <= 1 + 1e-9, label)
          for (const k of ['u', 'v']) {
            assert.ok(p[k] >= sh[k].min && p[k] <= sh[k].max, label)
            // Continuous coordinates may pass a seam. Even the native horn at its
            // pinch travels less than three full turns from the probe.
            assert.ok(Math.abs(route.points[i][k] - s.probe[k]) <= 3 * (sh[k].max - sh[k].min), label)
          }
        }
      }
      // Run full resolution on every ordered pair. Alternate circles, coordinate
      // loops and probe-to-probe paths, and exercise the separate line reader.
      const kind = m.flipped && random() < .5 ? 'between' : 'loop'
      const loop = m.flipped ? pick(loops(s.shapeId)) : 'circle'
      const { walk, steps, reads } = counted(s, kind, loop)
      maxReads = Math.max(maxReads, reads)
      assert.ok(steps <= 4800 && walk.cum.length === steps + 1, label)
      assert.equal(walk.cum.at(-1), walk.total, label)
      assert.ok(walk.cum.every(n => Math.abs(n) <= (steps + 20000) * 180), label)
      const trace = sample(s, () => m.flipped
        ? directionAlong(sh, s.terms, s.probe.u, 65, 'v')
        : directionAlong(sh, s.terms, s.probe.v, 65, 'u'))
      assert.ok(Math.abs(trace.total) <= (64 + 20000) * 45, label)
      cases++
    }
  }
  t.diagnostic(`${cases} scenes, at most ${maxReads} field reads and ${longest.toFixed(2)} surface units`)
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
