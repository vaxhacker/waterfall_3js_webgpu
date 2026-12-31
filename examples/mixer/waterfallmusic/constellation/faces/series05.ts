import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  splitcurrent: p => html`
    <style>
      .s05-club {
        --hull:#291a32; --light:#f2ff9c; --seam:#80607e; --letter:system-ui,sans-serif;
        --legend:700 12px var(--letter);
        display:grid; grid-template-columns:minmax(0,1fr); gap:8px; padding:9px;
        background:repeating-linear-gradient(115deg,#ffffff03 0 2px,transparent 2px 19px),
          linear-gradient(145deg,#492841,var(--hull) 38%,#1d142b);
      }
      .s05-club-logo,.s05-club-pit {display:flex; flex-wrap:wrap; gap:6px 12px; align-items:center}
      .s05-club-logo span {
        font:italic 950 clamp(19px,5.7cqi,32px)/1 system-ui,sans-serif;
        letter-spacing:-.045em; text-transform:uppercase; color:var(--accent);
        text-shadow:1px 2px #200e23,2px 3px #d64356; padding-block:4px; text-wrap:balance
      }
      .s05-club-logo::after {
        content:""; flex:1 0 12%; padding-block:6px; transform:skewX(-21deg);
        background:repeating-conic-gradient(#fff1d7 0 25%,transparent 0 50%) 0 0/12px 12px;
      }
      .s05-club-pit > div {flex:1 1 222px; min-width:0}
      .s05-club-lane {padding-inline-start:7px; border-inline-start:4px solid var(--accent)}
      .s05-club-beat {
        --accent:#ff827d; --light:#ffc6af; --hull:#362035;
        border-inline-end:4px solid var(--accent); padding-inline-end:7px
      }
    </style>
    <section class="s05-club">
      <div class="s05-club-logo"><span>${p.name}</span></div>
      <div class="s05-club-pit">${p.power}<div>${p.programs}</div></div>
      ${p.inlet}${p.notice}
      <div class="s05-club-lane" role="group" aria-label="Pitch and rhythm">
        ${p.dials('transpose rate')}
      </div>
      ${p.art}
      <div class="s05-club-beat" role="group" aria-label="Articulation">
        ${p.dials('gate trim', 'dial')}
      </div>
      ${p.performance}
      ${p.outlets}
      <div style="display:flex;justify-content:end">${p.brand}</div>
    </section>`,

  glasslake: p => html`
    <style>
      .s05-lake {
        --hull:#103037; --seam:#517670; --light:#b9fff2; --letter:Georgia,serif;
        --legend:600 13px var(--letter);
        display:grid; grid-template-columns:minmax(0,1fr); gap:7px; padding:10px 7px;
        background:radial-gradient(ellipse at 50% 0,#365655,transparent 55%),
          linear-gradient(170deg,var(--hull),#081f2b);
      }
      .s05-lake-engraving {
        display:flex; gap:10px; align-items:center; color:#ffe4a5; text-align:center;
        font:italic 700 clamp(23px,6cqi,35px)/1.2 var(--letter); text-shadow:0 2px #001c21
      }
      .s05-lake-engraving svg {flex:1 1 0; width:0; color:var(--accent)}
      .s05-lake-register {display:flex; align-items:center; flex-wrap:wrap; gap:5px 12px}
      .s05-lake-register > div {flex:1 1 156px; min-width:0}
      .s05-lake-gain {
        --hull:#182f37; --accent:#ffcf83; --light:#ffe4a5;
        border-block-start:3px double #a98c5f; padding-block-start:7px
      }
    </style>
    <section class="s05-lake">
      <div class="s05-lake-engraving">
        <svg aria-hidden="true" viewBox="0 0 112 32" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M0 16Q8 10 16 16T32 16Q42 -9 52 16T72 16Q82 2 92 16T112 16"/>
        </svg>
        <span>${p.name}</span>
        <svg aria-hidden="true" viewBox="0 0 112 32" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M0 16Q10 30 20 16T40 16Q50 41 60 16T80 16Q88 22 96 16T112 16"/>
        </svg>
      </div>
      ${p.inlet}${p.notice}
      <div class="s05-lake-register">${p.power}<div>${p.dials('count normalize')}</div></div>
      ${p.art}
      ${p.dials('spread transpose glide', 'dial')}
      <div class="s05-lake-register">${p.brand}<div>${p.programs}</div></div>
      <div class="s05-lake-gain" role="group" aria-label="Bank and output">
        ${p.dials('volume $level', 'rail')}
      </div>
      ${p.outlets}${p.performance}
    </section>`,

  opalfall: p => html`
    <style>
      .s05-opal {
        --hull:#1d1831; --seam:#685582; --light:#befff1; --letter:system-ui,sans-serif;
        --legend:650 12px var(--letter);
        display:grid; grid-template-columns:minmax(0,1fr); gap:9px; padding:7px;
        background:radial-gradient(ellipse at 50% 11%,#4c2958,transparent 41%),
          linear-gradient(115deg,#241939,#111328 62%,#321b40)
      }
      .s05-opal-sign {
        text-align:center; text-transform:uppercase; letter-spacing:.04em; text-wrap:balance;
        padding:10px 3px; color:#fff4c5; font:950 clamp(19px,5.5cqi,30px)/1.14 var(--letter);
        text-shadow:0 2px #a02c7e,0 4px #462053,0 0 12px #ff65bf80;
        background:radial-gradient(circle,#ffda9c 13%,transparent 25%) center top / 13px 7px repeat-x,
          radial-gradient(circle,#85ffde 13%,transparent 25%) center bottom / 13px 7px repeat-x;
      }
      .s05-opal-entry,.s05-opal-return {display:flex; flex-wrap:wrap; gap:7px; align-items:center}
      .s05-opal-entry > div {flex:1 1 158px; min-width:0}
      .s05-opal-return > div {flex:1 1 184px; min-width:0}
      .s05-opal-group:has(> *)::before {
        content:attr(aria-label); display:block; padding:4px 8px; margin-block-end:4px;
        border-radius:13px 3px 3px 13px; color:var(--accent);
        font:700 11px/1.15 monospace; letter-spacing:.14em; text-transform:uppercase;
        background:linear-gradient(90deg,color-mix(in srgb,var(--accent) 17%,#171326),transparent);
        border-inline-start:4px solid currentColor
      }
      .s05-opal-group:not(:has(> *)) {display:contents}
      .s05-opal-pink {--accent:#ffa0cc; --light:#ffdcf3; --hull:#331b37}
      .s05-opal-blue {--accent:#8de5ff; --light:#d5f5ff; --hull:#171e36}
      .s05-opal-gold {--accent:#ffd18b; --light:#ffecca; --hull:#301f36}
    </style>
    <section class="s05-opal">
      <div class="s05-opal-sign">${p.name}</div>
      <div class="s05-opal-entry">${p.power}<div>${p.inlet}</div></div>
      ${p.notice}
      ${p.programs}
      <div class="s05-opal-group s05-opal-gold" role="group" aria-label="Tap spacing">
        ${p.dials('notes division millis')}
      </div>
      ${p.art}
      <div class="s05-opal-group s05-opal-pink" role="group" aria-label="Chord walk">
        ${p.dials('chords bias seed', 'dial')}
      </div>
      <div class="s05-opal-group" role="group" aria-label="Latch">
        ${p.dials('trigger threshold')}
      </div>
      <div class="s05-opal-group s05-opal-blue" role="group" aria-label="Pitch">
        ${p.dials('algorithm correct glide')}
      </div>
      <div class="s05-opal-group s05-opal-pink" role="group" aria-label="Echo loop">
        ${p.dials('shift increment feedback', 'dial')}
      </div>
      <div class="s05-opal-group" role="group" aria-label="Stereo">
        ${p.dials('pan width')}
      </div>
      <div class="s05-opal-return s05-opal-gold"><div>${p.dials('$level')}</div>${p.brand}</div>
      ${p.outlets}${p.performance}
    </section>`,

  eddyfield: p => html`
    <style>
      .s05-eddy {
        --hull:#3a201e; --accent:#ffc47b; --seam:#966957; --light:#ffe5b7; --letter:Georgia,serif;
        --legend:700 13px var(--letter); padding:9px;
        display:grid; grid-template-columns:minmax(0,1fr); gap:8px;
        background:linear-gradient(165deg,#662c22 0%,#3d1e19 24%,#271917 70%,#133631);
      }
      .s05-eddy-house {
        display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; justify-content:space-between;
        border-block-end:1px dashed #ffdb9a8a; padding:1px 2px 8px
      }
      .s05-eddy-house em {
        flex:1 1 140px; color:#fff0cc; letter-spacing:-.04em; text-wrap:balance;
        font:italic 700 clamp(24px,6.2cqi,36px)/1 var(--letter); text-shadow:1px 2px #8f2e1d
      }
      .s05-eddy-flow {display:flex; flex-wrap:wrap; gap:8px; align-items:center}
      .s05-eddy-flow > div {flex:1 1 160px; min-width:0}
      .s05-eddy-flow > .s05-eddy-motion {
        flex:2 1 330px;
        --hull:#55291f; --accent:#ffbb7a; background:#301715; padding:6px;
        border-radius:16px 16px 5px 5px; box-shadow:inset 0 2px 4px #1d0d0b
      }
      .s05-eddy:has([data-key=engine] option[value="1"]:checked) .channel:has([data-key=coupling],[data-key=viscosity]),
      .s05-eddy:has([data-key=engine] option[value="0"]:checked) .channel:has([data-key=force]) {display:none}
      .s05-eddy-routes {
        --hull:#153732; --accent:#85e5c7; --seam:#69978b; --light:#d3fff2;
        display:grid; grid-template-columns:minmax(0,1fr); gap:7px;
      }
      .s05-eddy-end {
        display:flex; align-items:center; gap:10px; justify-content:center;
        color:#ffdf9c; padding-block:4px;
      }
      .s05-eddy-end::before,.s05-eddy-end::after {
        content:""; flex:1; padding-block:3px; border-block:1px solid #b78d63;
        background:repeating-conic-gradient(#b78d6355 0 25%,transparent 0 50%) 0 0/6px 6px
      }
    </style>
    <section class="s05-eddy">
      <div class="s05-eddy-house"><em>${p.name}</em>${p.power}</div>
      ${p.inlet}${p.notice}
      ${p.programs}
      <div class="s05-eddy-flow" role="group" aria-label="Flow">
        <div class="s05-eddy-motion">${p.dials('engine force coupling viscosity', 'dial')}</div>
        ${p.dials('seed')}
      </div>
      ${p.art}
      <div class="s05-eddy-routes" role="group" aria-label="Destinations and depth">
        ${p.outlets}
        ${p.dials('$level')}
      </div>
      ${p.performance}
      <div class="s05-eddy-end">${p.brand}</div>
    </section>`,

  prismist: p => html`
    <style>
      .s05-prism {
        --hull:#0e1822; --seam:#375371; --light:#b5f2ff; --letter:ui-monospace,monospace;
        --legend:600 12px var(--letter); font-variant-numeric:tabular-nums;
        display:grid; grid-template-columns:minmax(0,1fr); gap:7px; padding:8px;
        background:linear-gradient(121deg,#19314a57,transparent 44%,#4e28603b),
          repeating-linear-gradient(90deg,#baf4ff08 0 1px,transparent 1px 18px),#090f19;
      }
      .s05-prism-ray,.s05-prism-loop {display:flex; align-items:center; flex-wrap:wrap; gap:6px 11px}
      .s05-prism-ray {
        text-transform:uppercase; color:#f1f7ff; letter-spacing:.09em;
        font:700 clamp(17px,5.2cqi,29px)/1.15 var(--letter)
      }
      .s05-prism-ray > svg {flex:1 1 9%; width:9%; max-width:150px}
      .s05-prism-motion {
        --accent:#e79aff; --light:#f2d3ff; --hull:#1c182c;
        padding-block-start:7px; border-top:1px solid var(--accent);
      }
      .s05-prism-loop > div {flex:1 1 155px; min-width:0}
      .s05-prism-tail {display:flex; align-items:center; gap:8px; flex-wrap:wrap}
      .s05-prism-tail > div {flex:1 1 185px; min-width:0}
    </style>
    <section class="s05-prism">
      <div class="s05-prism-ray">
        ${p.name}
        <svg aria-hidden="true" viewBox="0 0 120 32" fill="none" stroke-width="1.5">
          <path d="M0 16H49" stroke="#d6fcff"/>
          <path d="M70 11L120 3" stroke="#61dafa"/>
          <path d="M72 16H120" stroke="#adadff"/>
          <path d="M75 21L120 29" stroke="#e486ff"/>
          <path d="M46 28L62 3L78 28Z" stroke="#d6eff9" fill="#697bff35"/>
        </svg>
        ${p.brand}
      </div>
      <div class="s05-prism-loop">${p.power}<div>${p.inlet}</div></div>
      ${p.notice}
      ${p.dials('size snap')}
      ${p.art}
      <div class="s05-prism-motion" role="group" aria-label="Ramp movement">
        ${p.dials('sections phase travel')}
      </div>
      ${p.dials('pre depth feedback', 'rail')}
      <div class="s05-prism-tail">
        <div>${p.dials('$level', 'dial')}</div>
        <div>${p.programs}</div>
      </div>
      ${p.outlets}${p.performance}
    </section>`,

  meander: p => html`
    <style>
      .s05-meander {
        --hull:#121b20; --seam:#655b40; --light:#ffe2a1; --letter:ui-monospace,monospace;
        --legend:700 12px var(--letter); padding:8px;
        display:grid; grid-template-columns:minmax(0,1fr); gap:6px;
        background:linear-gradient(180deg,#1f2b30,#0a1217 44%,#192529);
      }
      .s05-meander-logo,.s05-meander-rate {
        display:flex; align-items:center; flex-wrap:wrap; gap:6px 10px
      }
      .s05-meander-logo {
        color:var(--accent); font:900 clamp(23px,5.5cqi,34px)/1 var(--letter);
        letter-spacing:-.05em; padding-block:3px
      }
      .s05-meander-logo > svg {width:min(13%,42px)}
      .s05-meander-logo > div {flex:1 1 80px; min-width:0}
      .s05-meander-rate {
        border-inline-start:3px solid #ffbd45; padding-inline-start:8px; border-radius:0 0 0 10px
      }
      .s05-meander-rate > div {flex:1 1 150px; min-width:0}
      .s05-meander-notes {
        border-inline-end:3px solid #43e3f6; border-radius:0 10px 0 0; padding-inline-end:8px;
        --accent:#43e3f6; --light:#b6ffff;
      }
      .s05-meander-end {padding-block-start:4px; border-top:1px solid #5eed9b99}
    </style>
    <section class="s05-meander">
      <div class="s05-meander-logo">
        <svg viewBox="0 0 36 30" fill="none" aria-hidden="true">
          <path d="M4 4H28a5.5 5.5 0 0 1 0 11H8a5.5 5.5 0 0 0 0 11H32"
            stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="4" cy="4" r="3.5" fill="#43e3f6"/><circle cx="32" cy="26" r="3.5" fill="#5eed9b"/>
        </svg>
        <div>${p.name}</div>${p.brand}
      </div>
      <div class="s05-meander-rate"><div>${p.dials('rate')}</div>${p.power}</div>
      ${p.notice}
      ${p.art}
      <div class="s05-meander-notes" role="group" aria-label="Note shape">
        ${p.dials('length transpose')}
      </div>
      ${p.programs}
      <div class="s05-meander-end">${p.inlet}</div>
      ${p.performance}
      ${p.outlets}
    </section>`,

  trailglass: p => html`
    <style>
      .s05-trail {
        --hull:#163936; --light:#adffdb; --seam:#558579; --letter:system-ui,sans-serif;
        --legend:650 12px var(--letter);
        display:grid; grid-template-columns:minmax(0,1fr); gap:8px; padding:8px;
        background:radial-gradient(ellipse at 0 0,#335648,transparent 44%),
          linear-gradient(110deg,#0f2c2a,#183e38 52%,#102724)
      }
      .s05-trail-crest {
        display:flex; align-items:center; flex-wrap:wrap; gap:7px 12px; justify-content:space-between;
        border-bottom:2px solid #c48f58;
        background:repeating-linear-gradient(90deg,#ffdd965e 0 1px,transparent 1px 7px) left bottom/100% 4px no-repeat;
        padding-block:2px 11px;
      }
      .s05-trail-crest div {
        display:grid; justify-items:start; gap:4px; color:#ffda99;
        text-transform:uppercase; letter-spacing:.11em;
        font:800 clamp(18px,5cqi,26px)/1.12 var(--letter);
      }
      .s05-trail-entry {display:flex; flex-wrap:wrap; align-items:center; gap:7px 12px}
      .s05-trail-entry > div {flex:1 1 213px; min-width:0}
      .s05-trail-balance {--hull:#113234; --accent:#90ffba; --light:#cdffe1}
      .s05-trail-master {
        --hull:#263c33; --accent:#ffca81; --light:#ffedbd;
        padding-block-start:7px; border-block-start:1px solid #c6945b
      }
    </style>
    <section class="s05-trail">
      <div class="s05-trail-crest"><div>${p.name}${p.brand}</div>${p.power}</div>
      <div class="s05-trail-entry"><div>${p.inlet}</div><div>${p.programs}</div></div>
      ${p.notice}
      <div class="s05-trail-balance" role="group" aria-label="Pitch and filter offsets">
        ${p.dials('transpose focus')}
      </div>
      ${p.art}
      <div class="s05-trail-master" role="group" aria-label="Envelope and stereo output">
        ${p.dials('attack space $level', 'dial')}
      </div>
      ${p.performance}${p.outlets}
    </section>`,
}
