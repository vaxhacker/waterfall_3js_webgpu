export const inks: Readonly<Record<string, string>> = Object.freeze({
  k: '#100f1e',
  b: '#414369',
  s: '#828bad',
  w: '#faf9da',
  g: '#f5bf52',
  a: '#af5830',
  d: '#77313a',
  r: '#ef444b',
  t: '#54e5cf',
  l: '#82c7ff',
  p: '#a66ce4',
  c: '#4167c2',
})
const sprites: Record<string, string> = {
  blade:
    '...........ww/...........wls/.........wls/........wls/.......wls/..g...wls/...ggwls/....ggs/....aggg/...da..g/..da/.gg/.aw',
  armor:
    '...gg...gg/.ssabw.wasbs/swslbggblswsb/slbwwllwwlbbs/bbblwwwwllbbb/...lwggwlb/...slgglsb/...slwwlsb/...bsllsbb/...aggggga/...wsbbbsb/..wsbbdbbsb/..bbb...bbb',
  tonic:
    '....aaaaa/....aggga/...wwssslb/....wlblb/....wl.bl/...wl...sl/..wlrrrrrdb/.wlrrwwrrrdb/.wlrrwrrrrdb/.wrrrrrrrddb/.srrrrrdddb/..sddddddb/...bbbbbb',
  gold: '.....aggg/..gggwwwwgga/.gwggggggggga/aggggaaagggga/awwgggwggggga/agwgggwggggga/agggggwggggga/aaggggwggggga/.agggwwwggga/.aaggggggga/..aaaggggaa/....aaaaaa',
  pack: '....aaaaa/...aggggga/..ga.....ag/.gggggggggga/.gagggggggaa/.gaaaaaaaaga/agdgggwgggdaa/agaaddgddaaga/agadgagagdaga/agadgggggdaga/agdagaaagdaaa/.gggggggggga/..aaaaaaaaa',
  book: '..wwww.wwww/.wggggwggggw/apppppgpppppb/apwwppgpwwwpb/apppppgpppppb/apwwwpgppwwpb/apppppgpppppb/apwwppgpwwwpb/apppppgpppppb/abbbbbgbbbbbb/awwwwwgwwwwwb/.aaaaagaaaaa',
  map: '....ag....ag/.gggaaggggag/.gwgagwwwgag/.grgagwwrgag/.gwgagwrwgag/.gwgarwwwgag/.gwgrgwwlgag/.grgagwllgag/.gwgagllwgag/.gwgagwwwgag/.gggaaggggag/.a...agaaaag',
  party:
    '.....ggg/....gwggb/.ss.agwwb.ss/swlbdwwwa.swlb/blsb.daa..blsb/.bb..aaa...bb/..b.ggggg..b/.sslwwgllbsss/swllwwgllblws/bllbwwgllbbbs/bsbbslgssbbbb/..b.bbbbb..b',
  blast:
    '.......w/......wg/.....wgg/....wggr..g/...wgggr.wa/..gwgggawa/.rgwwggggar/.rggwwggaar/.arwwwwgarr/.arwwwggard/..arrggrrd/...ardddd',
  mend: '.....twt/.....twt/.....twt/.....twt/.ttttwwwtttt/.wwwwwwwwwww/.ttttwwwtttt/.....twt/.....twt/.....twt/.....ttt',
  drain:
    '....ppppp/..ppwwppppp/.ppwpppppppb/.ppppppppppb/.pwwppppwwpb/.pbbbpwbbbpb/.pbbbpwbbbpb/..pppwbpppb/...pppbppb/....pwpwp/...bpwpwpb/....b.b.b',
}
sprites.ether = sprites.tonic!.replaceAll('r', 'l').replaceAll('d', 'c')

export const iconKinds = Object.freeze(Object.keys(sprites))
export function validPixels(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length === 196 &&
    [...value].every(c => c === '.' || Object.hasOwn(inks, c))
  )
}
export function iconPixels(kind: string, pixels?: string) {
  if (validPixels(pixels)) return pixels
  const image = Object.hasOwn(sprites, kind) ? sprites[kind]! : sprites.pack!
  return image
    .split('/')
    .map(row => row.padEnd(14, '.'))
    .join('')
    .padEnd(196, '.')
}
/** Only emit fixed size, numeric coordinates and colors from the palette. */
export function iconSvg(kind: string, pixels?: string) {
  const path = [...iconPixels(kind, pixels)]
    .map((c, i) =>
      c === '.'
        ? ''
        : `<rect x="${i % 14}" y="${Math.floor(i / 14)}" width="1" height="1" fill="${inks[c]}"/>`,
    )
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 14 14" width="140" height="140" shape-rendering="crispEdges">${path}</svg>`
}
