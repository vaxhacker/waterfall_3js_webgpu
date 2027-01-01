import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  pebblegrid: p => html`
    <section class="s12pop">
      <style>
        .s12pop {
          --accent:#ff92aa; --hull:#341e3a; --light:#ffd8cb; --seam:#925672;
          --letter:ui-rounded,'Trebuchet MS',system-ui,sans-serif; --legend:700 12px var(--letter);
          color:#fff3e6; background:radial-gradient(ellipse at 0 0,#723655,transparent 45%),var(--hull);
          padding:8px; border-radius:24px 24px 12px 12px
        }
        .s12pop-mold {display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:4px 3px 7px}
        .s12pop-name {
          flex:1 1 128px;min-width:0;overflow-wrap:anywhere;padding:2px 2px 5px;
          color:#fff0c9;font:italic 1000 clamp(24px,7cqi,39px)/1 var(--letter);letter-spacing:-.045em;
          text-shadow:0 2px #fa728e,0 4px #922c61,1px 6px #1f112a
        }
        .s12pop>nav {--corner:18px}
        .s12pop-route {margin-top:7px}
        .s12pop-name strong {font:inherit}
        .s12pop-mold::after {
          content:'';flex:1 1 100%;padding-block:3px;border-radius:6px;
          background:repeating-linear-gradient(125deg,#ff94aa 0 11px,#ffdeb8 11px 17px,#68ddc5 17px 22px,#ffd4cb 22px 28px)
        }
        .s12pop-map {margin:4px 0}
        .s12pop-touch {
          display:flex;flex-wrap:wrap;gap:6px;margin:5px 0 8px;
          background:linear-gradient(99deg,#663459,#3d2346);padding:5px;border-radius:8px 8px 18px 18px
        }
        .s12pop-touch>div {min-width:0;flex:1 1 155px;--accent:#ffcf69;--light:#fff1bc}
        .s12pop-touch>div+div {--accent:#67ddc0;--light:#affce1}
        .s12pop-stamp {
          display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:8px 4px 1px;color:var(--light)
        }
        .s12pop-stamp::before {content:'';flex:1;padding-block:4px;
          background:radial-gradient(circle at center,#fa859c 2px,transparent 2.5px) left center/11px 8px}
      </style>
      <div class="s12pop-mold">
        <div class="s12pop-name">${p.name}</div>
        ${p.power}
      </div>
      ${p.programs}
      <div class="s12pop-route">${p.inlet}${p.notice}</div>
      <div class="s12pop-map">${p.dials('map')}</div>
      ${p.art}
      <div class="s12pop-touch" role="group" aria-label="Pad stroke">
        <div>${p.dials('brush', 'dial')}</div>
        <div>${p.dials('gate', 'slide')}</div>
      </div>
      ${p.performance}
      ${p.outlets}
      <div class="s12pop-stamp">${p.brand}</div>
    </section>`,

  windover: p => html`
    <section class="s12pier">
      <style>
        .s12pier {
          --accent:#ffc678;--hull:#12384a;--light:#ffe8b6;--seam:#537e87;
          --letter:'Trebuchet MS',system-ui,sans-serif;--legend:bold 12px var(--letter);
          color:#fff4d2;padding:6px;background:linear-gradient(#23596a,#113548 52%,#0b2939)
        }
        .s12pier-wind {display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:6px}
        .s12pier-sail {
          display:flex;align-items:center;gap:8px;padding:10px 3px 12px;
          font:bold italic clamp(21px,6.2cqi,36px)/1 Georgia,serif;color:#fff1ce;
          text-shadow:1px 2px #963e2c;overflow-wrap:anywhere
        }
        .s12pier-sail svg {flex:0 1 19%;width:19%;min-width:0}
        .s12pier-chart:has(*) {
          margin-top:6px;
          padding:5px 0;background:linear-gradient(#ffffff0d,#ffffff04);border-top:1px solid #82c4c3
        }
        .s12pier-axes:has(>div>*) {
          display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding:5px 0;
          background:linear-gradient(110deg,#08283d,#124258)
        }
        .s12pier-axes>div:not(:empty) {flex:1 1 155px;min-width:0}
        .s12pier-axes>div+div {--accent:#9ce3d7;--light:#d4fff9}
        .s12pier-landing {padding:6px 0;border-block:3px double #8fc1b5;margin:4px 0 7px}
      </style>
      <div class="s12pier-wind">${p.power}${p.brand}</div>
      <div class="s12pier-sail">
        <svg aria-hidden="true" viewBox="0 0 60 39" fill="none">
          <path d="M1 36Q14 40 19 27T31 15" stroke="#fbd99b" stroke-width="1.6" stroke-dasharray="4 2"/>
          <path d="M22 11 49 2 57 17 33 31Z" fill="#fff3cd" stroke="#fff3cd" stroke-width="2"/>
          <path d="M22 11 49 2 40 14ZM33 31 40 14 57 17Z" fill="#c24b35"/>
          <path d="M12 29 20 31 18 24 26 25" stroke="#ffb64f" stroke-width="3"/>
        </svg>
        <span>${p.name}</span>
      </div>
      ${p.inlet}${p.notice}
      ${p.programs}
      <div class="s12pier-chart" role="group" aria-label="Flight range">${p.dials('scale quantize length')}</div>
      ${p.art}
      <div class="s12pier-axes" role="group" aria-label="Pitch and swell">
        <div>${p.dials('cc6', 'rail')}</div>
        <div>${p.dials('cc1 glide', 'slide')}</div>
      </div>
      ${p.dials('wave')}
      <div class="s12pier-landing">${p.dials('volume $level', 'dial')}</div>
      ${p.performance}${p.outlets}
    </section>`,

  bentreed: p => html`
    <section class="s12reed">
      <style>
        .s12reed {
          --accent:#ffbd71;--light:#ffe0aa;--seam:#956645;--hull:#30201b;
          --letter:Georgia,'Times New Roman',serif;--legend:bold 13px var(--letter);
          padding:8px 5px;color:#ffecd0;
          background:repeating-linear-gradient(178deg,#240c060d 0 2px,#ffc78d0a 3px 4px),
            linear-gradient(90deg,#31170f,#653124 42%,#36170e)
        }
        .s12reed-bell {
          padding:7px 6px;margin:0 5px 9px;overflow-wrap:anywhere;text-align:center;
          font:900 clamp(18px,5.8cqi,31px)/1.1 var(--letter);letter-spacing:.045em;text-transform:uppercase;
          background:linear-gradient(#32170f,#522517);color:#ffd895;text-shadow:0 2px #0a0605;
          border-block:4px double #e1a964;border-radius:40% 40% 8% 8% / 10px 10px 5px 5px
        }
        .s12reed-bell strong {font:inherit}
        .s12reed-source {display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:6px}
        .s12reed-source>div {flex:1 1 163px;min-width:0}
        .s12reed-stops {
          display:flex;flex-wrap:wrap;gap:6px;padding:5px 0;background:#191612;
          border-block:2px solid #c28a51;box-shadow:0 2px 3px #180703
        }
        .s12reed-stops>div {flex:1 1 100px;min-width:0}
        .s12reed-stops>div+div {--accent:#80e4c7;--light:#b8ffed;--hull:#0c2c29}
        .s12reed-program {padding:7px 0 4px}
        .s12reed-maker {display:flex;align-items:center;gap:9px;padding:6px;color:#ffd793}
        .s12reed-maker::before,.s12reed-maker::after {content:'';flex:1;border-top:3px double #d69550}
      </style>
      <div class="s12reed-bell">${p.name}</div>
      <div class="s12reed-source"><div>${p.inlet}</div>${p.power}</div>
      ${p.dials('stereo')}
      <div class="s12reed-stops" role="group" aria-label="Drive, output and return">
      ${p.notice}
        <div>${p.dials('drive', 'dial')}</div>
        <div>${p.dials('output', 'dial')}</div>
        <div>${p.dials('$level', 'dial')}</div>
      </div>
      ${p.art}
      <div class="s12reed-program">${p.programs}</div>
      ${p.outlets}${p.performance}
      <div class="s12reed-maker">${p.brand}</div>
    </section>`,

  tracefossil: p => html`
    <section class="s12groove">
      <style>
        .s12groove {
          --accent:#fbd18c;--light:#ffedc2;--hull:#152d29;--seam:#846c46;
          --letter:Georgia,serif;--legend:bold 13px var(--letter);
          color:#f8e8c4;padding:6px;
          background:repeating-linear-gradient(27deg,#95ac9c08 0 1px,transparent 1px 4px),
            repeating-linear-gradient(-27deg,#c4a7710a 0 1px,transparent 1px 4px),#10221f
        }
        .s12groove-press {
          display:flex;align-items:center;gap:9px;flex-wrap:wrap;border-bottom:1px solid var(--seam);
          padding:4px 0 9px;margin-bottom:8px
        }
        .s12groove-name {
          flex:1 1 143px;min-width:0;overflow-wrap:anywhere;
          font:italic bold clamp(19px,5.6cqi,34px)/1.06 var(--letter);
          letter-spacing:-.025em;text-shadow:0 1px #000
        }
        .s12groove-name::before {
          display:block;content:'';float:left;width:1.8em;aspect-ratio:1;margin:0 .4em .1em 0;
          box-shadow:0 0 0 1px #ba985e,0 2px 4px #0008;border-radius:50%;
          background:radial-gradient(circle,#1d1513 4%,#f5bd6a 5% 16%,#c66e43 17% 30%,transparent 31%),
            conic-gradient(#0000,#c0ecda4f 14%,transparent 24% 57%,#c0ecda38 68%,transparent 78%),
            repeating-radial-gradient(circle,#142323 0 1px,#090e0e 2px 3px)
        }
        .s12groove-source {margin-inline:2px}
        .s12groove-cut {padding:4px 0;margin-top:5px}
        .s12groove-band {
          display:flex;align-items:center;gap:8px;letter-spacing:.18em;font:700 11px/1.4 monospace;
          text-transform:uppercase;color:var(--accent);padding:8px 0 4px
        }
        .s12groove-band::after {content:'';flex:1;border-top:1px dotted var(--accent)}
        .s12groove-needle {--accent:#8addc4;--light:#c3ffeb;--hull:#123a32}
        .s12groove-jacks {margin-top:6px;border-top:2px solid #936640;background:#0d201d}
        .s12groove-mark {display:flex;align-items:center;justify-content:space-between;gap:6px;
          padding:4px 5px;color:var(--accent)}
      </style>
      <div class="s12groove-press">
        <div class="s12groove-name">${p.name}</div>
        ${p.power}
      </div>
      <div class="s12groove-source">${p.inlet}${p.notice}</div>
      <div class="s12groove-band">Groove</div>
      ${p.dials('steps phase skew', 'dial')}
      ${p.art}
      <div class="s12groove-cut">${p.programs}</div>
      <div class="s12groove-needle">
        <div class="s12groove-band">Contour</div>
        ${p.dials('smooth scale offset', 'slide')}
      </div>
      <div class="s12groove-jacks">
        <div class="s12groove-mark"><span class="s12groove-band">Outputs</span>${p.brand}</div>
        ${p.dials('spread $level', 'dial')}
        ${p.outlets}
      </div>
      ${p.performance}
    </section>`,

  gyre: p => html`
    <section class="s12gyre">
      <style>
        .s12gyre {
          --accent:#76e0c8;--light:#bcffef;--hull:#0d232b;--seam:#345456;
          --letter:ui-monospace,'DejaVu Sans Mono',monospace;--legend:600 12px var(--letter);
          color:#d2f6ed;padding:7px 5px;
          background:radial-gradient(ellipse at 12% 0,#143c42,transparent 44%),#09161b
        }
        .s12gyre-hub {display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:3px 3px 9px}
        .s12gyre-type {
          letter-spacing:.22em;font:300 clamp(24px,7cqi,42px)/1 system-ui,sans-serif;
          color:#cbffed;text-transform:uppercase;flex:1 1 108px;min-width:0;overflow-wrap:anywhere
        }
        .s12gyre-type strong {font:inherit}
        .s12gyre-hub>svg {display:block;width:clamp(30px,10cqi,54px)}
        .s12gyre-motion {
          --accent:#cce687;--light:#eef8be;margin:7px 0;padding-inline-start:4px;
          border-inline-start:2px solid #bbdb80
        }
        .s12gyre-gates {
          --accent:#a8bfff;--light:#d4e2ff;margin:7px 0;padding-inline-end:4px;
          border-inline-end:2px solid #8aa9eb
        }
        .s12gyre-port {
          display:flex;flex-wrap:wrap;align-items:center;gap:10px;
          border-top:1px dashed #478078;padding:6px 0;color:var(--accent)
        }
        .s12gyre-level {flex:3 1 155px;min-width:0}
        .s12gyre-port>.imprint {flex:0 1 24%}
      </style>
      <div class="s12gyre-hub">
        ${p.power}
        <div class="s12gyre-type">${p.name}</div>
        <svg viewBox="0 0 52 52" aria-hidden="true" fill="none" stroke="currentColor">
          <circle cx="26" cy="26" r="24" stroke-dasharray="1 4"/>
          <path d="M14 13 42 24 21 41Z" stroke="#76e0c8"/>
          <circle cx="14" cy="13" r="4" fill="#cce687" stroke="none"/>
          <circle cx="42" cy="24" r="4" fill="#76e0c8" stroke="none"/>
          <circle cx="21" cy="41" r="4" fill="#a8bfff" stroke="none"/>
        </svg>
      </div>
      ${p.inlet}${p.notice}
      ${p.programs}
      <div class="s12gyre-motion" role="group" aria-label="Motion">${p.dials('bias jitter', 'dial')}</div>
      ${p.art}
      <div class="s12gyre-gates" role="group" aria-label="Hold and gate">
        ${p.dials('interval threshold', 'slide')}
      </div>
      <div class="s12gyre-port">
        <div class="s12gyre-level">${p.dials('$level')}</div>
        ${p.brand}
      </div>
      ${p.outlets}
      ${p.performance}
    </section>`,

  undertide: p => html`
    <section class="s12tide">
      <style>
        .s12tide {
          --accent:#dc9af8;--hull:#1a142b;--light:#efd2ff;--seam:#644881;
          --letter:system-ui,sans-serif;--legend:600 12px var(--letter);
          padding:7px 5px 9px;color:#f6edfd;border-radius:18px 18px 4px 4px;
          background:radial-gradient(ellipse at 50% -4%,#60386d,transparent 26%),
            linear-gradient(#20182f,#100e1c 48%,#181d32)
        }
        .s12tide-horizon {display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;
          color:#e7cbfc;padding-inline:5px}
        .s12tide-name {text-align:center;font:300 clamp(24px,7cqi,40px)/1.1 var(--letter);letter-spacing:.11em;
          color:#fff4fc;text-shadow:0 0 13px #f6b1ff77;overflow-wrap:anywhere;padding:3px 0}
        .s12tide-name strong {font:inherit}
        .s12tide-swell {width:100%;display:block;color:#f2abeb;margin-bottom:6px}
        .s12tide-path:has(*) {margin-block:6px;background:#180f29;border-radius:12px;border-bottom:1px solid #a67ac4}
        .s12tide-tail {display:flex;flex-wrap:wrap;align-items:stretch;gap:8px;margin-top:8px}
        .s12tide-tail>div {display:grid;grid-template-columns:minmax(0,1fr);min-width:0;flex:1 1 163px}
        .s12tide-tail>div+div {--hull:#102b36;--accent:#84e5e5;--light:#c4ffff;--seam:#467482}
      </style>
      <div class="s12tide-horizon">${p.brand}${p.power}</div>
      <div class="s12tide-name">${p.name}</div>
      <svg class="s12tide-swell" aria-hidden="true" viewBox="0 0 400 22" fill="none">
        <path d="M0 10Q50 29 100 10T200 10T300 10T400 10" stroke="#8adada"/>
        <path d="M0 10Q50-8 100 10T200 10T300 10T400 10" stroke="currentColor"/>
        <circle cx="200" cy="10" r="5" fill="#eab4e5" stroke="#37203e" stroke-width="2"/>
      </svg>
      ${p.programs}
      ${p.inlet}${p.notice}
      <div class="s12tide-path" role="group" aria-label="State transitions">
        ${p.dials('trigger count seed', 'slide')}
      </div>
      ${p.art}
      <div class="s12tide-tail">
        <div role="group" aria-label="Grain envelope">${p.dials('grain fade', 'slide')}</div>
        <div role="group" aria-label="Echo and output">${p.dials('echo $level', 'dial')}</div>
      </div>
      ${p.outlets}${p.performance}
    </section>`,

  looptavern: p => html`
    <section class="s12tape">
      <style>
        .s12tape {
          --accent:#ffbf71;--light:#ffe2ac;--hull:#1e292c;--seam:#725949;
          --letter:'Trebuchet MS',system-ui,sans-serif;--legend:600 12px var(--letter);
          padding:7px 6px;color:#f6e6cf;
          background:linear-gradient(90deg,#71381e,#271410 1%,transparent 1.1% 98.9%,#271410 99%,#804429),
            repeating-linear-gradient(0deg,#f7f6f204 0 1px,transparent 1px 3px),#172124
        }
        .s12tape-logo {display:flex;flex-wrap:wrap;align-items:center;gap:9px;padding:2px 5px 7px}
        .s12tape-name {
          order:-2;flex:0 1 auto;min-width:0;font:bold italic clamp(21px,5.8cqi,32px)/1.05 Georgia,serif;
          letter-spacing:-.045em;overflow-wrap:anywhere;color:#fff2d8
        }
        .s12tape-logo::after {
          content:'';order:-1;flex:1 1 16px;padding-block:5px;transform:skewX(-24deg);
          background:linear-gradient(#7fdfc3 0 20%,transparent 20% 40%,#ffbf71 40% 60%,transparent 60% 80%,#ff835f 80%)
        }
        .s12tape-bank {margin-block:3px 7px;--corner:2px}
        .s12tape-card {display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:7px}
        .s12tape-card>div {flex:1 1 155px;min-width:0}
        .s12tape-head:has(*) {
          padding:5px 0;margin-bottom:6px;background:linear-gradient(#292019,#14181b);
          box-shadow:inset 0 2px #080b0d,inset 0 -1px #996644
        }
        .s12tape-print {display:flex;align-items:center;gap:7px;padding:4px;
          color:var(--accent);font:700 11px/1.4 monospace;letter-spacing:.14em;text-transform:uppercase}
        .s12tape-print::before {content:'';width:.6em;aspect-ratio:1;transform:skewX(-24deg);background:currentColor}
        .s12tape-print::after {content:'';flex:1;border-top:1px solid var(--seam)}
        .s12tape-rec {--accent:#ff967b;--hull:#372420;--light:#ffd4c1}
        .s12tape-dub {--accent:#88e4c5;--hull:#142c2c;--light:#c9ffef}
        .s12tape-monitor {display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding:8px 4px 0;color:#f6cf9a}
        .s12tape-monitor>div {flex:1 1 155px;min-width:0}
        .s12tape-monitor>.imprint {flex:0 1 24%}
      </style>
      <div class="s12tape-logo"><div class="s12tape-name">${p.name}</div>${p.power}</div>
      <div class="s12tape-bank">${p.programs}</div>
      <div class="s12tape-card" role="group" aria-label="Tape transport">
        <div>${p.inlet}</div>
        <div>${p.dials('speed', 'slide')}</div>
      </div>
      ${p.notice}
      ${p.art}
      <div class="s12tape-head">${p.dials('cue span', 'slide')}</div>
      <div class="s12tape-rec">
        <div class="s12tape-print">Tape color</div>
        ${p.dials('drive wear wow', 'dial')}
      </div>
      <div class="s12tape-dub">
        <div class="s12tape-print">Playback head</div>
        ${p.dials('head feedback blend', 'slide')}
      </div>
      <div class="s12tape-monitor">${p.brand}<div>${p.dials('$level', 'slide')}</div></div>
      ${p.performance}${p.outlets}
    </section>`,
}
