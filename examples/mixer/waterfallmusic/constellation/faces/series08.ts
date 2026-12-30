import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  springheads: p => html`
    <section class="s08s">
      <style>
        .s08s {
          --accent:#84e5cf; --hull:#16343d; --seam:#437877; --light:#fff3d6;
          --letter:system-ui,sans-serif; --legend:650 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:7px; color:var(--light);
          background:linear-gradient(170deg,#16484d,#152a34 39%,#152a34 74%,#0d4040);
        }
        .s08s-sign {
          display:flex; align-items:center; flex-wrap:wrap; gap:7px; padding:7px 9px;
          border-radius:24px 24px 4px 4px; border-top:3px solid #ffeac9;
          background:linear-gradient(#cf4942,#9d1b34); box-shadow:inset 0 2px #fff4;
        }
        .s08s-sign h2 {
          margin:0; flex:1 1 140px; text-align:center; overflow-wrap:anywhere;
          font:italic 800 clamp(20px,5.2cqi,29px)/1 Georgia,serif;
          color:#fff4d8; text-shadow:0 2px #73172a;
        }
        .s08s-tile {
          padding-block:6px; background:repeating-conic-gradient(#ffedca 0 25%,#183341 0 50%) 50% / 12px 12px;
        }
        .s08s > :is(.connections,small) { margin-inline:5px }
        .s08s-mix {
          padding:6px 5px; border-block:2px solid #90b6aa; background:#12393c;
          box-shadow:inset 0 2px #09242b,inset 0 -2px #09242b;
        }
        .s08s-counter {
          display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:8px;
          padding:0 6px 6px; --accent:#ffe0a2;
        }
      </style>
      <div class="s08s-sign">
        <h2>${p.name}</h2>
        ${p.power}
      </div>
      <div class="s08s-tile" aria-hidden="true"></div>
      ${p.notice}
      ${p.inlet}
      <section aria-label="Master pulse" style="--accent:#ffe08a;padding-inline:4px">
        ${p.dials('numerator division scale')}
      </section>
      ${p.art}
      <section class="s08s-mix" aria-label="Tap timing and variation">
        ${p.dials('gate seed', 'dial')}
        ${p.performance}
      </section>
      ${p.outlets}
      <div class="s08s-counter">
        <div style="flex:1 1 285px;min-width:0">${p.programs}</div>
        ${p.brand}
      </div>
    </section>`,

  foldwater: p => html`
    <section class="s08t">
      <style>
        .s08t {
          --accent:#ff99ae; --hull:#381c30; --seam:#925369; --light:#ffeaca;
          --letter:system-ui,sans-serif; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:8px;
          background:linear-gradient(165deg,#632f46,#321b2c 52%,#311f39); color:var(--light);
        }
        .s08t-stamp {
          display:flex; flex-wrap:wrap; gap:5px 10px; align-items:center; justify-content:space-between;
          padding:6px; border-block:5px solid;
          border-image:repeating-linear-gradient(120deg,#ff93a6 0 6px,#ffe9c6 6px 12px) 5;
        }
        .s08t-stamp h2 {
          flex:1 1 180px; margin:0; font:italic 900 clamp(23px,5.8cqi,34px)/1 Georgia,serif;
          text-align:center; text-shadow:0 2px #8c3454,0 4px #30142d; letter-spacing:-.6px;
        }
        @container (max-width:370px) {
          .s08t-stamp h2 { order:-1; flex-basis:100% }
        }
        .s08t-strip {
          color:var(--accent); font:italic bold 15px Georgia,serif;
          display:flex; gap:8px; align-items:center; margin:0 5px 4px;
        }
        .s08t-strip::after { content:''; flex:1; border-block:1px solid currentColor; padding-top:2px; opacity:.55 }
        .s08t > :is(section,.connections,small,nav),.s08t-lanes { margin-inline:5px }
        .s08t-lanes { display:flex; flex-wrap:wrap; gap:9px; align-items:flex-start }
        .s08t-lanes > section { flex:1 1 234px; min-width:0 }
        .s08t-banks { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,226px),1fr)); gap:4px }
        .s08t-mint { --accent:#83e5d4; --hull:#213539; --seam:#4e7776 }
        .s08t-syrup { --accent:#ffd083; --hull:#442530; --seam:#956547 }
        .s08t-echo {
          padding:6px 5px; border-radius:15px 15px 0 0;
          --accent:#d7b4ff; --hull:#332344; --seam:#745c95; background:#2a1a33;
        }
      </style>
      <div class="s08t-stamp">
        ${p.brand}
        <h2>${p.name}</h2>
        ${p.power}
      </div>
      ${p.notice}
      ${p.programs}
      ${p.inlet}
      <section aria-label="Ribbon">${p.dials('bend fold sync', 'dial')}</section>
      ${p.art}
      <div class="s08t-lanes">
        <section>
          <h3 class="s08t-strip">Pulse</h3>
          ${p.dials('spacing gate')}
        </section>
        <section class="s08t-mint">
          <h3 class="s08t-strip">Window</h3>
          ${p.dials('window size noise')}
        </section>
      </div>
      <section class="s08t-syrup">
        <h3 class="s08t-strip">Slope</h3>
        ${p.dials('mode curve signed')}
        ${p.dials('length angle jitter', 'dial')}
      </section>
      <section aria-label="Amplitude modulation">${p.dials('am ratio feedback')}</section>
      <section class="s08t-mint">
        <h3 class="s08t-strip">Envelope</h3>
        <div class="s08t-banks">
          ${p.dials('attack decay', 'rail')}
          ${p.dials('sustain release', 'rail')}
        </div>
      </section>
      <section class="s08t-echo">
        <h3 class="s08t-strip">Diffusion</h3>
        ${p.dials('space gravity trail', 'dial')}
      </section>
      <section aria-label="Output">${p.dials('tone dirt $level')}</section>
      ${p.performance}
      ${p.outlets}
    </section>`,

  ferry: p => html`
    <section class="s08f">
      <style>
        .s08f {
          --accent:#ffce82; --hull:#14383b; --light:#ffedc2; --seam:#9b8556;
          --letter:ui-monospace,monospace; --legend:bold 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:7px; color:var(--light);
          background:radial-gradient(ellipse at top,#26565b,#113538 60%,#0d3035);
        }
        .s08f h2 {
          display:flex; align-items:center; gap:7px; justify-content:center; text-align:center;
          margin:0; padding:8px 4px; font:900 clamp(18px,4.6cqi,26px)/1.05 Georgia,serif;
          text-transform:uppercase; text-shadow:0 2px #04272a; letter-spacing:.045em;
        }
        .s08f h2::before,.s08f h2::after {
          content:''; flex:1; padding-block:3px; border-block:1px solid #e4b378;
        }
        .s08f-bridge { display:flex; flex-wrap:wrap; align-items:center; gap:5px 8px; padding-inline:4px }
        .s08f > :is(section,small,nav),.s08f-pair > section { padding-inline:5px }
        .s08f-pair { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,236px),1fr)); gap:8px }
        .s08f-pair h3 {
          margin:0; padding:5px; text-align:center; font:bold 12px var(--letter);
          letter-spacing:.16em; text-transform:uppercase; color:var(--accent);
          border-bottom:2px solid currentColor;
        }
        .s08f-tide { --accent:#ff9678; --seam:#995c4c; background:#2e3235 }
        .s08f-right { --accent:#77e2c7; --seam:#448f83; background:#0c3335 }
        .s08f-dock {
          padding:7px 4px; background:linear-gradient(#09282b,#164247);
          border-block:3px double #bc9f68;
        }
      </style>
      <h2>${p.name}</h2>
      <div class="s08f-bridge">
        ${p.power}
        <div style="flex:1 1 202px;min-width:0">${p.inlet}</div>
        <div style="flex:1 1 175px;min-width:0">${p.dials('$level')}</div>
      </div>
      ${p.notice}
      ${p.art}
      <section aria-label="Wave motion">${p.dials('scan multiply ripple')}</section>
      <section aria-label="Gain and phase">${p.dials('depth gravity offset', 'dial')}</section>
      <div class="s08f-pair">
        <section class="s08f-tide">
          <h3>Wave shape</h3>
          ${p.dials('exponent slope')}
        </section>
        <section class="s08f-right">
          <h3>Starboard</h3>
          ${p.dials('multi phase')}
        </section>
      </div>
      <section class="s08f-dock" aria-label="Dock levels">${p.dials('near far', 'rail')}</section>
      ${p.outlets}
      ${p.performance}
      ${p.programs}
      <div style="justify-self:center;color:var(--accent);padding-bottom:5px">${p.brand}</div>
    </section>`,

  headwater: p => html`
    <section class="s08h">
      <style>
        .s08h {
          --accent:#93edf3; --hull:#102328; --light:#f3ead5; --seam:#486369;
          --letter:system-ui,sans-serif; --legend:600 12px var(--letter);
          display:flex; flex-direction:column; gap:6px; color:var(--light);
          background:linear-gradient(115deg,#262427,#11191d 36%,#1c2122 70%,#171a1b);
        }
        .s08h-plate {
          display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; justify-content:space-between;
          padding:6px; background:repeating-linear-gradient(0deg,#fff1 0 1px,transparent 1px 3px),
            linear-gradient(120deg,#4a4035,#272626 39%,#403b33);
          border-block:1px solid #b9b19b;
        }
        .s08h-plate h2 {
          font:500 clamp(18px,4.8cqi,29px)/1.15 'Trebuchet MS',system-ui,sans-serif;
          letter-spacing:.02em; text-shadow:0 1px 2px #111; margin:0; flex:1 1 165px;
        }
        .s08h-vents {
          flex:1 1 24px; padding-block:7px; align-self:center;
          background:repeating-linear-gradient(100deg,#0e0e0d 0 2px,#756c5a 2px 3px,transparent 3px 6px);
        }
        .s08h-sample {
          border-top:2px solid #d99f61; background:#1a1714; padding:4px;
          --accent:#ffc077; --hull:#2d2720; --seam:#756049;
        }
        .s08h > :is(.connections,small,nav),.s08h-pots { margin-inline:6px }
        .s08h-pots { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr)); gap:4px }
        .s08h-return {
          display:flex; flex-wrap:wrap; gap:8px; align-items:center;
          padding:7px 5px; border-top:1px solid #99917e;
          background:repeating-linear-gradient(93deg,#45281955 0 3px,#79513344 3px 5px),#2b1e19;
        }
        .s08h-send { flex:1 1 162px; min-width:0 }
        .s08h-sockets { flex:2 1 296px; min-width:0 }
      </style>
      <div class="s08h-plate">
        ${p.power}
        <h2>${p.name}</h2>
        <span class="s08h-vents" aria-hidden="true"></span>
        ${p.brand}
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.art}
      <section class="s08h-sample" aria-label="Sampling">${p.dials('trigger sample levels')}</section>
      <section class="s08h-pots" aria-label="Signal shaping">
        ${p.dials('phase bias', 'dial')}
        ${p.dials('curve smooth', 'dial')}
      </section>
      ${p.performance}
      ${p.programs}
      <section class="s08h-return" aria-label="Modulation sends">
        <div class="s08h-send">${p.dials('$level', 'rail')}</div>
        <div class="s08h-sockets">${p.outlets}</div>
      </section>
    </section>`,

  fourfalls: p => html`
    <section class="s08q">
      <style>
        .s08q {
          --accent:#a4e1d9; --hull:#172126; --light:#e3f4f1; --seam:#45575d;
          --letter:ui-monospace,monospace; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:6px;
          background:#151a1f; color:var(--light);
        }
        .s08q-mark { display:flex; align-items:center; gap:9px; flex-wrap:wrap; padding:4px }
        .s08q-mark h2 {
          flex:1 1 105px; margin:0; font:900 clamp(18px,5.8cqi,36px)/.95 system-ui,sans-serif;
          letter-spacing:-.045em; text-transform:uppercase;
        }
        .s08q > :is(section,nav,small) { padding-inline:5px }
        .s08q-strip {
          background:linear-gradient(90deg,#ff8b52 0 25%,#ffca8e 25% 50%,#c3a1ee 50% 75%,#8faef1 75%) top/100% 3px no-repeat;
          padding-top:3px;
        }
        .s08q-bank {
          display:flex; flex-wrap:wrap; gap:6px; align-items:center; background:#10171a; padding:5px;
        }
        .s08q-timing { flex:1 1 184px; min-width:0 }
        .s08q-pattern { flex:2 1 310px; min-width:0 }
        .s08q-io {
          padding:5px; border-top:1px dashed #65767c; display:flex; flex-wrap:wrap;
          gap:8px; align-items:center; justify-content:space-between;
        }
      </style>
      <div class="s08q-mark">
        <svg viewBox="0 0 40 32" aria-hidden="true" style="width:2.9em;max-width:17%">
          <path stroke="#ff8b52" stroke-width="7" d="M5 1v29"/>
          <path stroke="#ffca8e" stroke-width="7" d="M15 1v21"/>
          <path stroke="#c3a1ee" stroke-width="7" d="M25 1v14"/>
          <path stroke="#8faef1" stroke-width="7" d="M35 1v7"/>
        </svg>
        <h2>${p.name}</h2>
        ${p.power}
      </div>
      ${p.notice}
      ${p.programs}
      <section aria-label="Phrase cycle" style="--accent:#ffca8e">${p.dials('size reset')}</section>
      <div class="s08q-strip">${p.art}</div>
      <section class="s08q-bank" aria-label="Generated notes">
        <div class="s08q-pattern">${p.performance}</div>
        <div class="s08q-timing">${p.dials('gate seed', 'dial')}</div>
      </section>
      <div class="s08q-io">
        <div style="min-width:0;flex:1 1 344px">${p.inlet}</div>
        ${p.brand}
      </div>
      ${p.outlets}
    </section>`,

  ripplewell: p => html`
    <section class="s08r">
      <style>
        .s08r {
          --accent:#ffbc51; --hull:#141c24; --light:#fff0c9; --seam:#59482d;
          --letter:ui-monospace,monospace; --legend:600 12px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:8px;
          color:#eaf0f6; background:linear-gradient(100deg,#25211e,#101820 45%,#13252c);
        }
        .s08r-label {
          display:flex; flex-wrap:wrap; gap:8px; padding:5px 4px; align-items:center;
        }
        .s08r-label h2 {
          margin:0; font:500 clamp(19px,4.7cqi,29px)/1.15 var(--letter); letter-spacing:.07em;
        }
        .s08r-legend {
          display:flex; align-items:center; justify-content:space-between; gap:6px; padding:0 5px 4px;
          font:bold 12px var(--letter); color:var(--accent); letter-spacing:.1em;
        }
        .s08r-legend::after { content:''; flex:1; border-bottom:1px solid currentColor }
        .s08r > :is(.connections,section,small) { margin-inline:5px }
        .s08r-wells {
          display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr)); gap:8px;
        }
        .s08r-wells > section { background:var(--hull); border-bottom:2px solid var(--accent); padding:6px 4px 3px }
        .s08r-b { --accent:#68e3d2; --hull:#10232a; --light:#cafff7; --seam:#356363 }
        .s08r-phrase { --accent:#c2d0de; --seam:#445868; --light:#e9f7ff }
        .s08r-print { display:flex; flex-wrap:wrap; gap:9px; align-items:center; padding:4px; background:#0c141b }
      </style>
      <div class="s08r-label">
        <h2>${p.name}</h2>
        <svg viewBox="0 0 180 26" aria-hidden="true"
          style="flex:1 1 25px;min-width:0;max-width:46%" fill="none">
          <path d="M0 13H180" stroke="#57717c" stroke-dasharray="1 4"/>
          <path d="M0 13C40 13 38 3 55 3S70 23 90 23 103 7 124 7 138 13 180 13" stroke="#ffbc51" stroke-width="2"/>
          <path d="M0 13C32 13 39 19 56 19S74 3 91 3 107 22 124 22 141 13 180 13" stroke="#68e3d2" stroke-width="2"/>
        </svg>
        ${p.power}
      </div>
      ${p.notice}
      ${p.inlet}
      <section aria-label="Well coupling">${p.dials('mix interval fm', 'dial')}</section>
      ${p.art}
      <div class="s08r-wells">
        <section>
          <div class="s08r-legend">A</div>
          ${p.dials('aspeed adepth acenter')}
        </section>
        <section class="s08r-b">
          <div class="s08r-legend">B</div>
          ${p.dials('bspeed bdepth bcenter')}
        </section>
      </div>
      <section class="s08r-phrase" aria-label="Articulation">
        ${p.dials('pulse span attack')}
      </section>
      <section aria-label="Amplitude">${p.dials('steps peaks $level', 'dial')}</section>
      <div class="s08r-print">
        ${p.brand}
        <div style="flex:1 1 306px;min-width:0">${p.programs}</div>
      </div>
      ${p.performance}
      ${p.outlets}
    </section>`,

  roadbook: p => html`
    <section class="s08b">
      <style>
        .s08b {
          --accent:#ffcb70; --light:#ffedc8; --seam:#50818a; --hull:#163942;
          --letter:Georgia,serif; --legend:bold 13px var(--letter);
          display:grid; grid-template-columns:minmax(0,1fr); gap:7px; color:var(--light);
          background:linear-gradient(162deg,#285663,#12343b 45%,#1b4147);
        }
        .s08b-summit {
          display:flex; flex-wrap:wrap; gap:6px; justify-content:space-between; align-items:center;
          padding:4px 6px 0; background:linear-gradient(#944634,#c06442 66%,#553e36);
          border-radius:6px 6px 0 0; border-bottom:3px solid #ffcf89;
        }
        .s08b-summit h2 {
          flex:1 1 120px; margin:0 0 5px; color:#fff2ce;
          font:900 clamp(20px,5.6cqi,32px)/1 Georgia,serif; letter-spacing:-.04em;
          text-shadow:1px 2px #6a362e;
        }
        .s08b-tickets { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding-inline:4px }
        .s08b-stop {
          display:flex; flex-wrap:wrap; align-items:center; gap:6px; background:#102c31;
          border-block:1px dashed #78b9ac; padding:5px; --accent:#a8e4cd;
        }
        .s08b > :is(section,small),.s08b-path { margin-inline:5px }
        .s08b-path {
          display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,238px),1fr)); gap:8px;
        }
        .s08b-path h3 { margin:0 0 4px; color:var(--accent); font:italic bold 16px Georgia,serif }
        .s08b-kicker { --accent:#ffa9a0; --hull:#302932; --seam:#905964 }
        .s08b-roll {
          border-block:2px solid #e9c57c; padding:6px; background:#101e27;
        }
      </style>
      <div class="s08b-summit">
        <svg viewBox="0 0 96 50" aria-hidden="true" style="width:16%;align-self:flex-end">
          <circle cx="58" cy="20" r="17" fill="#ffe6a2"/>
          <path d="M0 43L31 6 59 38 76 18 96 43V50H0Z" fill="#713d3e"/>
          <path d="M19 20L31 6 44 21 35 17 31 22 27 17Z" fill="#ffefca"/>
          <path d="M0 45Q27 27 54 39T96 30V50H0Z" fill="#1c4143"/>
        </svg>
        <h2>${p.name}</h2>
        ${p.power}
      </div>
      ${p.notice}
      <div class="s08b-tickets">
        <div style="min-width:0;flex:2 1 296px">${p.inlet}</div>
        <div style="min-width:0;flex:1 1 182px">${p.dials('output')}</div>
      </div>
      <section aria-label="Phrase memory and key">${p.dials('lock root scale')}</section>
      ${p.art}
      <div class="s08b-stop">
        <div style="flex:1 1 300px;min-width:0">${p.programs}</div>
        ${p.brand}
      </div>
      <div class="s08b-path">
        <section>
          <h3>Rhythm</h3>
          ${p.dials('density pace gate')}
        </section>
        <section class="s08b-kicker">
          <h3>Embellishment</h3>
          ${p.dials('accent ornament', 'dial')}
        </section>
      </div>
      <div class="s08b-roll">${p.performance}</div>
      ${p.outlets}
    </section>`,
}
