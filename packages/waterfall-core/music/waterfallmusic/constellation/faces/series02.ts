import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  oxbow: p => html`
    <section class="s02-tape" style="
      --hull:#271f1d;--accent:#72ffcd;--light:#ffe7bb;--seam:#775540;
      --letter:Georgia,serif;--legend:600 12px system-ui;
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:8px min(1.6%,8px);
      color:#ffedce;background:
      repeating-linear-gradient(176deg,#18090722 0 1px,transparent 2px 6px,#e4844a13 7px,transparent 9px 11px),
      linear-gradient(112deg,#39251b,#593423 42%,#341f18 75%,#251c18)">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:3px 4px 7px;
        border-bottom:3px double #c28c59">
        ${p.power}
        <div style="flex:1 1 134px;min-width:0;overflow-wrap:anywhere;text-align:right;
          font:italic 700 clamp(20px,5.6cqi,32px)/1.1 var(--letter);letter-spacing:-.025em;
          color:var(--light);text-shadow:0 2px #170e0c">
          <svg viewBox="0 0 36 16" aria-hidden="true" style="width:1.55em;vertical-align:baseline;margin-right:.26em">
            <path fill="#72ffcd" d="M0 8 12 0v16zM12 8 24 0v16z"/>
            <path fill="#ff8b59" d="M27 2h3v12h-3zm5 0h3v12h-3z"/>
          </svg>${p.name}
        </div>
      </div>
      ${p.inlet}
      ${p.notice}
      <div role="group" aria-label="Source" style="--accent:#ffab73">
        ${p.dials('root rate')}
      </div>
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:start">
        <div role="group" aria-label="Octave range" style="flex:1 1 275px;min-width:0;--accent:#ff9c68;
          padding-top:5px;border-top:2px solid var(--accent)">
          ${p.dials('down up', 'dial')}
        </div>
        <div role="group" aria-label="Gate and chance" style="flex:1 1 275px;min-width:0;
          padding-top:5px;border-top:2px solid var(--accent)">
          ${p.dials('gate seed', 'dial')}
        </div>
      </div>
      ${p.performance}
      ${p.outlets}
      ${p.programs}
      <div style="display:flex;align-items:center;gap:9px">
        <i style="flex:1;border-top:1px solid #c28c59;border-bottom:2px solid #1c1512"></i>
        ${p.brand}
      </div>
    </section>`,

  braided: p => html`
    <section class="s02-quintet" style="
      --hull:#102337;--accent:#fdd081;--light:#fff1cf;--seam:#927046;
      --letter:system-ui;--legend:650 12px var(--letter);
      --s02-pole:repeating-linear-gradient(125deg,#bb3a3d 0 8px,#fff1cf 8px 12px,#305c87 12px 20px,#fff1cf 20px 24px);
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;color:#fff1cf;
      padding:7px min(1.5%,8px) 10px;background:radial-gradient(ellipse at top,#2b5373,#102337 55%,#0c1a29)">
      <div style="display:flex;align-items:stretch;gap:3%;padding-block:5px;border-block:3px double #dbb478">
        <i style="flex:1 1 14%;min-width:0;background:var(--s02-pole)"></i>
        <div style="align-self:center;min-width:0;overflow-wrap:anywhere;text-wrap:balance;text-align:center;
          font:900 clamp(21px,5.3cqi,31px)/1.02 Georgia,serif;letter-spacing:.01em;
          color:var(--light);text-shadow:0 2px #8e2d32,0 3px #06121c">${p.name}</div>
        <i style="flex:1 1 14%;min-width:0;background:var(--s02-pole)"></i>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px">
        ${p.brand} ${p.power}
      </div>
      ${p.programs}
      ${p.dials('scale sync')}
      ${p.art}
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
        <div style="flex:1 1 156px;min-width:0">${p.dials('out')}</div>
        <div style="flex:2 1 240px;min-width:0">${p.performance}</div>
      </div>
      ${p.inlet}
      ${p.outlets}
      ${p.notice}
    </section>`,

  mangrove: p => html`
    <section class="s02-grove" style="
      --hull:#102731;--accent:#71f3c4;--light:#c5fff1;--seam:#33666c;
      --letter:system-ui;--legend:600 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:10px min(1.6%,8px);
      background:radial-gradient(ellipse 42% 120px at 84% 0,#84496766,transparent),
        linear-gradient(#28213e,#102731 25%,#102731 64%,#143a3d);color:#e9fffc">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;padding-inline:4px">
        <div style="flex:1 1 150px;min-width:0;overflow-wrap:anywhere;text-wrap:balance;
          color:#ffddb0;font:italic 800 clamp(21px,6cqi,33px)/1.06 Georgia,serif;letter-spacing:-.025em">
          ${p.name}
        </div>
        ${p.power}
      </div>
      <svg viewBox="0 0 400 13" aria-hidden="true" style="width:100%;display:block">
        <path fill="none" stroke="#71f3c4" d="M0 7Q25 1 50 7T100 7T150 7T200 7T250 7T300 7T350 7T400 7"/>
        <circle cx="48" cy="6.5" r="4" fill="#ff8a73"/><circle cx="148" cy="6.5" r="4" fill="#c2ea69"/>
        <circle cx="248" cy="6.5" r="4" fill="#6ee4de"/><circle cx="348" cy="6.5" r="4" fill="#e398ed"/>
      </svg>
      ${p.inlet}
      ${p.notice}
      <div role="group" aria-label="Population" style="--accent:#b6e87b">
        ${p.dials('pace limit', 'dial')}
      </div>
      ${p.art}
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <div role="group" aria-label="Grains" style="flex:2 1 305px;min-width:0;--accent:#77e9e3">
          ${p.dials('memory wind')}
        </div>
        <div style="flex:1 1 155px;min-width:0;--accent:#ffa18a">${p.dials('$level', 'dial')}</div>
      </div>
      ${p.outlets}
      ${p.performance}
      ${p.programs}
      <div style="justify-self:center;width:min(92px,100%)">${p.brand}</div>
    </section>`,

  chophouse: p => html`
    <section class="s02-grill" style="
      --hull:#15383b;--accent:#ffbc77;--light:#fff2ce;--seam:#66827a;
      --letter:system-ui;--legend:700 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:0 min(1.6%,8px) 9px;
      color:var(--light);background:linear-gradient(110deg,#123034,#1d4747 36%,#102c31)">
      <div style="display:flex;align-items:center;gap:4px 8px;flex-wrap:wrap;padding:9px 6px;
        border-block:3px double #fff1cb;background:linear-gradient(110deg,#a02c29,#c23b30 66%,#8e2323)">
        <div style="min-width:0;flex:1 1 150px;overflow-wrap:anywhere;text-wrap:balance;
          color:#fff6db;text-shadow:1px 2px #6a1517;font:italic 900 clamp(22px,6.5cqi,34px)/1 Georgia,serif;
          letter-spacing:-.04em">${p.name}</div>
        ${p.power}
      </div>
      ${p.programs}
      ${p.dials('target rate')}
      ${p.art}
      <div role="group" aria-label="Response" style="--accent:#6ee2c3;--hull:#103335">
        ${p.dials('smooth depth', 'dial')}
      </div>
      <div role="group" aria-label="Target range" style="padding-block:8px;
        background:linear-gradient(#daecdc,#66827a 2px,transparent 4px,transparent calc(100% - 4px),#a8c9bb calc(100% - 2px),#34494d)">
        ${p.dials('from to')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <div style="min-width:0;flex:2 1 230px">${p.inlet}</div>
        <div style="min-width:0;flex:1 1 156px;--accent:#ff917b">${p.dials('$level')}</div>
      </div>
      ${p.outlets} ${p.performance} ${p.notice}
      <div style="display:flex;align-items:center;gap:8px">
        ${p.brand}
        <i style="flex:1;padding:4px 0;background:conic-gradient(#163b3e 25%,#fff0ca 0 50%,#163b3e 0 75%,#fff0ca 0) 0 0/8px 8px"></i>
      </div>
    </section>`,

  longrapids: p => html`
    <section class="s02-stretch" style="
      --hull:#143d40;--accent:#ffbe62;--light:#fff0bc;--seam:#5e9688;
      --letter:system-ui;--legend:700 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:7px min(1.5%,8px) 10px;
      background:linear-gradient(148deg,#34756f,#184447 45%,#132e32);color:#fff2d4">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 9px">
        ${p.power}
        <div style="flex:1 1 152px;min-width:0;overflow-wrap:anywhere;text-wrap:balance;
          font:italic 950 clamp(19px,5.4cqi,29px)/1.05 system-ui;letter-spacing:-.045em;
          color:#fff0b8;text-shadow:0 2px #142d31">${p.name}</div>
      </div>
      <div style="padding-top:14px;background:
        repeating-linear-gradient(90deg,#1e312e 0 2px,transparent 2px 12.5%) top/100% 10px no-repeat,
        repeating-linear-gradient(90deg,#1e312e 0 1px,transparent 1px 3.125%) top/100% 5px no-repeat,
        linear-gradient(#ffe7ac,#f4c27b 11px,#122f30 12px,transparent 14px)">
        ${p.inlet}
        ${p.notice}
      </div>
      <div role="group" aria-label="Step fraction" style="--accent:#ffe19a">
        ${p.dials('numerator denominator kind', 'dial')}
      </div>
      ${p.art}
      <div role="group" aria-label="Destinations" style="display:flex;flex-wrap:wrap;
        gap:8px;align-items:center;--hull:#102a2e;--accent:#80e4cb">
        <div style="flex:1 1 156px;min-width:0;--accent:#ffbe62">${p.dials('$level', 'rail')}</div>
        <div style="flex:3 1 330px;min-width:0">${p.outlets}</div>
      </div>
      ${p.performance}
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid #58988e;padding-top:8px">
        <div style="flex:1 1 360px;min-width:0">${p.programs}</div>
        ${p.brand}
      </div>
    </section>`,

  acidrain: p => html`
    <section class="s02-acid" style="
      --hull:#141b20;--light:#fff2c5;--seam:#455057;--accent:#ffbf37;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:8px min(1.5%,8px);
      background:linear-gradient(125deg,#1d242a,#0d1014 58%);color:#f3f6ef">
      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;
        background:repeating-linear-gradient(116deg,#ffbf37 0 5px,transparent 5px 10px) left bottom/56% 4px no-repeat,
        linear-gradient(to right,transparent 58%,#5de7ef 58%) left bottom/100% 4px no-repeat;padding-bottom:10px">
        <div style="flex:1 1 130px;min-width:0;color:#ffbf37;text-transform:uppercase;overflow-wrap:anywhere;
          font:italic 950 clamp(22px,7.5cqi,40px)/1 system-ui;letter-spacing:-.06em">${p.name}</div>
        ${p.power}
      </div>
      ${p.notice}
      ${p.dials('style scale')}
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:start">
        <div role="group" aria-label="Pitch" style="min-width:0;flex:1 1 276px;--accent:#5de7ef;--light:#c7fcff">
          ${p.dials('base span', 'dial')}
        </div>
        <div role="group" aria-label="Loop" style="min-width:0;flex:1 1 276px">
          ${p.dials('phrase offset', 'dial')}
        </div>
      </div>
      ${p.programs}
      <div role="group" aria-label="Pattern" style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px;
        padding-top:8px;border-top:1px dashed #9b7837">
        ${p.dials('character density')}
        <div style="--accent:#5de7ef;--light:#c7fcff;--hull:#0f2025">${p.dials('accent gate ties', 'rail')}</div>
      </div>
      ${p.performance}
      ${p.inlet}
      ${p.outlets}
      <div style="display:flex;align-items:center;gap:10px">
        <i style="flex:1;padding-block:2px;background:repeating-linear-gradient(to right,#4b5a5e 0 2px,transparent 2px 6px)"></i>
        ${p.brand}
      </div>
    </section>`,

  cascade8: p => html`
    <section class="s02-scope" style="
      --hull:#151d23;--light:#ffe7b7;--seam:#414e59;--accent:#ffc155;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:6px;color:#edf4f8;
      padding:9px min(1.5%,8px);background:#101316">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <svg viewBox="0 0 40 32" aria-hidden="true" style="width:min(9%,39px)" fill="none" stroke-width="2.5">
          <path stroke="#ffc155" d="M0 13H6L12 3 21 13 29 3 34 13H40"/>
          <path stroke="#5de7ef" d="M0 19H6L12 29 21 19 29 29 34 19H40"/>
        </svg>
        <div style="flex:1 1 117px;min-width:0;overflow-wrap:anywhere;text-wrap:balance;letter-spacing:.035em;
          font:700 clamp(17px,4.6cqi,25px)/1.08 var(--letter);text-transform:uppercase">${p.name}</div>
        ${p.power}
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.programs}
      <div role="group" aria-label="Curve grid">${p.dials('cycle points snap')}</div>
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;align-items:start;gap:6px">
        <div role="group" aria-label="Interpolation" style="min-width:0;flex:1 1 284px;
          border-inline-start:3px solid #ffc155;padding-inline-start:5px">
          ${p.dials('bend smooth', 'dial')}
        </div>
        <div role="group" aria-label="Banks" style="min-width:0;flex:1 1 284px;
          border-inline-end:3px solid #5de7ef;padding-inline-end:5px;--accent:#5de7ef;--light:#c3ffff">
          ${p.dials('mix amount', 'dial')}
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:6px">
        <div style="flex:1 1 255px;min-width:0;--accent:#f6f7f8">${p.dials('$level')}</div>
        ${p.brand}
      </div>
      ${p.outlets} ${p.performance}
    </section>`,

  fogparlor: p => html`
    <section class="s02-parlor" style="
      --hull:#202333;--accent:#8be9d8;--light:#fce2bf;--seam:#856c54;
      --letter:Georgia,serif;--legend:600 12px system-ui;
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;color:#fff3e2;
      padding:12px min(1.8%,10px) 10px;
      background:radial-gradient(ellipse at top,#4e384f,transparent 44%),
        linear-gradient(150deg,#292537,#171e29 55%,#322c36)">
      <div style="display:flex;align-items:center;justify-content:center;gap:3%">
        <svg viewBox="0 0 82 30" aria-hidden="true" style="width:14%;flex-shrink:0" stroke="#f4c386" fill="none">
          <path d="M18 8H65L73 15 65 22H18M6 11H60L64 15 60 19H6M0 15H55"/>
          <path fill="#f4c386" d="M73 15 77 11 81 15 77 19Z"/>
        </svg>
        <div style="font:500 clamp(19px,4.8cqi,30px)/1.08 var(--letter);letter-spacing:.12em;
          color:#ffdaaa;text-transform:uppercase;text-align:center;text-wrap:balance;overflow-wrap:anywhere;
          text-shadow:0 2px #151324">${p.name}</div>
        <svg viewBox="0 0 82 30" aria-hidden="true" style="width:14%;flex-shrink:0;transform:scaleX(-1)" stroke="#f4c386" fill="none">
          <path d="M18 8H65L73 15 65 22H18M6 11H60L64 15 60 19H6M0 15H55"/>
          <path fill="#f4c386" d="M73 15 77 11 81 15 77 19Z"/>
        </svg>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
        ${p.power}
        <div style="min-width:0;flex:1 1 250px">${p.inlet}</div>
      </div>
      ${p.notice}
      ${p.art}
      <div role="group" aria-label="Source and stasis">${p.dials('sample stasis')}</div>
      ${p.programs}
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <div style="min-width:0;flex:1 1 288px;--accent:#8be9d8">
          <div style="color:var(--accent);font:700 12px var(--letter);text-transform:uppercase;
            letter-spacing:.18em;border-bottom:1px solid #508c86;padding:4px 0;margin-bottom:6px">Tone</div>
          ${p.dials('filter dust shift', 'dial')}
        </div>
        <div style="min-width:0;flex:1 1 288px;--accent:#f4c386;--hull:#302a31">
          <div style="color:var(--accent);font:700 12px var(--letter);text-transform:uppercase;
            letter-spacing:.18em;border-bottom:1px solid #9f815c;padding:4px 0;margin-bottom:6px">Room</div>
          ${p.dials('space size blend', 'dial')}
        </div>
      </div>
      <div role="group" aria-label="Output" style="border-top:3px double #9f815c;padding-top:8px;--accent:#ded3ff">
        ${p.dials('gain $level')}
      </div>
      ${p.outlets} ${p.performance}
      <div style="justify-self:center;width:min(92px,100%)">${p.brand}</div>
    </section>`,
}
