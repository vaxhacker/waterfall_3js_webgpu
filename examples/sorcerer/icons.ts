import { LitElement, css, html, svg } from 'lit'
const colors: Record<string, string> = {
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
}
const sprites: Record<string, string> = {
  blade:
    '...........ww/. ..........wls/.........wls/........wls/.......wls/..g...wls/...ggwls/....ggs/....aggg/...da..g/..da/.gg/.aw'.replace(
      ' ',
      '',
    ),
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
export class RelicIcon extends LitElement {
  static override properties = { kind: {} }
  declare kind: string
  static override styles =
    css`:host{display:inline-block;width:var(--icon-size,30px);height:var(--icon-size,30px);flex:none}svg{width:100%;height:100%;filter:drop-shadow(1px 2px 0 #0009)}`
  protected override render() {
    const rows = (sprites[this.kind] ?? sprites.pack!).split('/')
    return html`<svg viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">${rows.map((row, y) => [...row].map((k, x) => (k === '.' ? null : svg`<rect x=${x} y=${y} width="1" height="1" fill=${colors[k]}/>`)))}</svg>`
  }
}
export function defineIcons() {
  if (!customElements.get('relic-icon')) customElements.define('relic-icon', RelicIcon)
}
