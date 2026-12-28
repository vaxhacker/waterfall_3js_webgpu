import { angle, length, rad, registered } from './fit.mjs'
import { layer, nearestBoundary } from './layer.mjs'

export function tables(rows) {
  const pairs = ['id,a,b,a_inferred,b_inferred,distance_px,clockwise_deg,registered_distance_px']
  const tracks = [
    'frame,phase,key,photo_x,photo_y,model_x,model_y,photo_height_over_hind_toe_px,model_height_over_hind_toe_px,error_px',
  ]
  const contours = ['id,sample,photo_x,photo_y,nearest_x,nearest_y,error_px']
  const bends = ['id,a,vertex,c,photo_deg,model_deg']
  const num = x => (Number.isFinite(x) ? +x.toFixed(4) : '')
  const arms = [
    'withers eye nose',
    'poll eye chin',
    'ear eye nose',
    'hip knee hock',
    'knee hock hindToe',
    'shoulder elbow wrist',
    'elbow wrist foreToe',
    'hip knee hindPad',
    'shoulder elbow forePad',
    'rump back withers',
    'tailRoot tailMid tailTip',
    'nose neck tailRoot',
    'farEye nose eye',
    'foreToe hip hindToe',
    'neck atlas nose',
  ]
  for (const r of rows) {
    const m = r.marks,
      keys = Object.keys(m),
      fit = r.track ?? r.fit
    const model = fit ? registered(fit) : {}
    if (r.group === 'Profiles' && m.edge001 && fit) {
      r.boundary = nearestBoundary(layer(r, fit, 'Coat'), m, fit)
      for (const [name, p] of Object.entries(r.boundary)) {
        contours.push([r.id, name, ...m[name], ...p.map(num), num(length(p, m[name]))].join(','))
        model[name] = p
      }
    }
    for (const [i, a] of keys.entries()) {
      const p = m[a]
      for (let j = i + 1; j < keys.length; j++) {
        const b = keys[j],
          q = m[b],
          d = length(p, q)
        pairs.push(
          [
            r.id,
            a,
            b,
            +r.inferred.includes(a),
            +r.inferred.includes(b),
            num(d),
            d ? num((Math.atan2(q[1] - p[1], q[0] - p[0]) / rad + 360) % 360) : '',
            model[a] && model[b] ? num(length(model[a], model[b])) : '',
          ].join(','),
        )
      }
      if (r.track && model[a])
        tracks.push(
          [
            r.id,
            num(fit.phase),
            a,
            ...p,
            ...model[a].map(num),
            num(m.hindToe[1] - p[1]),
            num(model.hindToe[1] - model[a][1]),
            num(length(p, model[a])),
          ].join(','),
        )
    }
    for (const name of arms) {
      const k = name.split(' ')
      if (!k.every(v => m[v])) continue
      bends.push(
        [r.id, ...k, num(angle(...k.map(v => m[v]))), fit ? num(angle(...k.map(v => model[v]))) : ''].join(
          ',',
        ),
      )
    }
  }
  return { pairs, tracks, contours, bends }
}
