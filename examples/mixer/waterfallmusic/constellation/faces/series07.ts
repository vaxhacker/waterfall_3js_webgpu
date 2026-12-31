import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  floodgate: p => html`
    <section class="s07-lock" style="
      --hull:#102827;--seam:#766849;--accent:#80e7c7;--light:#fae8ba;
      --letter:Georgia,serif;--legend:700 13px/1.2 var(--letter);
      background:linear-gradient(135deg,#1e4941,#0b211f 45%,#142c28);color:#fff0ce;
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:7px;min-width:0">
      <style>
        .s07-lock .s07-fan {display:flex;gap:8px;align-items:center;text-align:center;
          color:#ffdda0;font:700 clamp(17px,4.6cqi,25px)/1.12 var(--letter);
          text-transform:uppercase;letter-spacing:.065em;text-shadow:0 2px #05150f;padding:4px 0}
        .s07-fan::before,.s07-fan::after {content:"";flex:1 0 7%;padding-block:5px;
          background:repeating-linear-gradient(#d5a96b 0 1px,transparent 1px 4px);
          clip-path:polygon(0 0,100% 0,100% 100%,14% 100%)}
        .s07-fan::after {transform:scaleX(-1)}
        .s07-lock .s07-bank {display:flex;flex-wrap:wrap;align-items:center;gap:7px;
          padding-block:6px;border-block:1px solid #c8a46270}
        .s07-lock .s07-odds {flex:1 1 157px;min-width:0;--accent:#f2c474;--hull:#332c20;
          border-top:3px double #c9a46580;border-bottom:3px double #c9a46580;padding-block:4px}
      </style>
      <div class="s07-fan">${p.name}</div>
      <div class="s07-bank">
        ${p.power}
        <div style="flex:1 1 248px;min-width:0;--accent:#ebc27d">${p.programs}</div>
      </div>
      ${p.inlet}${p.notice}
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        <section aria-label="Loop timing" style="flex:2 1 318px;min-width:0">
          ${p.dials('cycles gate', 'dial')}
        </section>
        <section class="s07-odds" aria-label="Probability">
          ${p.dials('seed')}
        </section>
      </div>
      ${p.performance}${p.outlets}
      <div style="display:flex;justify-content:center;border-top:3px double var(--seam);padding-top:4px;color:#e6be83">
        ${p.brand}
      </div>
    </section>`,

  eightings: p => html`
    <section class="s07-resort" style="
      --hull:#221f36;--light:#ffe0b9;--accent:#ffb378;--seam:#745068;
      --letter:system-ui,sans-serif;--legend:600 12px/1.2 var(--letter);
      color:#fff1cd;background:linear-gradient(158deg,#51293d 0%,#18192c 21%,#211c34 80%,#3c253b);
      padding:7px;display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px 12px">
        <div style="flex:1 1 146px;min-width:0;padding:3px 5px 5px;
          font:italic 700 clamp(21px,5cqi,30px)/1.08 Georgia,serif;letter-spacing:-.045em;
          color:#fff2ce;text-shadow:0 1px #d96975,0 0 9px #ff79595c;text-wrap:balance">
          ${p.name}
        </div>
        ${p.power}
      </div>
      ${p.inlet}${p.notice}
      ${p.art}
      <style>
        .s07-resort > [data-style="dial"] {--accent:#c5acff;--light:#ebdafa;--hull:#29253d}
        [data-instrument] .s07-resort [data-style="dial"],[data-instrument] .s07-resort [data-style="rail"] {
          grid-template-columns:repeat(auto-fit,minmax(min(100%,max(160px,34%)),1fr));gap:7px}
        @container (width >= 639px) {
          [data-instrument] .s07-resort [data-style="dial"],[data-instrument] .s07-resort [data-style="rail"] {
            grid-template-columns:repeat(auto-fit,minmax(min(100%,151px),1fr))}
        }
      </style>
      ${p.dials('bend range wheel depth', 'dial')}
      ${p.programs}
      ${p.dials('pulse gate velocity')}
      ${p.dials('touch poly')}
      <section aria-label="Amplitude envelope" style="--hull:#2a2033">
        <div style="display:flex;gap:10px;align-items:center;color:#ffcfa8;
          font:700 11px/1.3 var(--letter);letter-spacing:.16em;margin:0 3px 6px">
          ENVELOPE
          <svg aria-hidden="true" viewBox="0 0 116 18" style="width:28%;max-width:116px" fill="none">
            <path d="M1 16 23 2 48 9H86L115 16" stroke="#ffb378" stroke-width="1.6"/>
            <path d="M23 4V17M48 11V17M86 11V17" stroke="#ffb37899" stroke-dasharray="2 2"/>
          </svg>
        </div>
        ${p.dials('attack decay sustain release curve', 'rail')}
      </section>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;--accent:#83e7dc;--light:#cefff5;
        padding-top:6px;border-top:2px solid #fd9a83;box-shadow:0 -3px #ba75bd,0 -5px #805da2">
        <div style="flex:1 1 170px;min-width:0">${p.dials('$level')}</div>
        ${p.brand}
      </div>
      ${p.performance}${p.outlets}
    </section>`,

  shoal: p => html`
    <section class="s07-sonar" style="
      --accent:#74edd9;--seam:#527674;--hull:#142f37;--light:#cefff0;
      --letter:ui-monospace,monospace;--legend:600 12px/1.25 var(--letter);
      color:#dcf8eb;background:linear-gradient(128deg,#365656,#182e32 36%,#10242a);
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:8px;min-width:0">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <svg aria-hidden="true" viewBox="0 0 48 48" style="width:11%;max-width:44px"
          stroke="#a7d9cb" fill="none" stroke-width="1.5">
          <circle cx="24" cy="24" r="20"/><circle cx="24" cy="24" r="12"/>
          <path d="M24 1V47M1 24H47" opacity=".58"/>
          <path d="M24 24 35 7A20 20 0 0 1 44 24Z" fill="#79debb44" stroke="none"/>
          <path d="M24 24 35 7" stroke="#80f5d2" stroke-width="2"/>
          <circle cx="37" cy="19" r="2.5" fill="#ffc280" stroke="none"/>
        </svg>
        <div style="flex:1 1 120px;min-width:0;font:900 clamp(17px,4.6cqi,25px)/1 system-ui;
          text-transform:uppercase;letter-spacing:.04em;color:#f5f2d6;text-wrap:balance">${p.name}</div>
        ${p.power}
      </div>
      ${p.inlet}${p.notice}
      ${p.art}
      <section aria-label="Travelling wave" style="--light:#d1ffef">
        ${p.dials('multiply ripple scan', 'dial')}
      </section>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:start">
        <section aria-label="Wave polarity" style="flex:2 1 225px;min-width:0;--hull:#1d3f43">
          ${p.dials('invert gravity')}
        </section>
        <section aria-label="Band response" style="flex:3 1 330px;min-width:0;--accent:#fac389;--light:#ffdcaf">
          ${p.dials('agility release slope', 'dial')}
        </section>
      </div>
      <div style="padding-block:7px;border-block:1px solid #547574;background:#0d242980">
        ${p.programs}
      </div>
      <section aria-label="Stereo return">
        <div style="display:flex;gap:10px;align-items:center;margin-bottom:5px;
          color:#d5f6e9;font:700 11px var(--letter);letter-spacing:.12em">
          <span>STEREO</span>
          <span style="flex:1;padding:3px 0;
            background:repeating-linear-gradient(90deg,#91c4ba 0 1px,transparent 1px 4%)"></span>
          ${p.brand}
        </div>
        ${p.dials('spread width bass')}
        <div style="--accent:#ffbe78;--hull:#273331;--light:#ffe3aa;margin-top:4px">
          ${p.dials('$level')}
        </div>
      </section>
      ${p.outlets}${p.performance}
    </section>`,

  wavebuoys: p => html`
    <section class="s07-tide" style="
      --hull:#102f42;--seam:#3d697d;--accent:#ffc571;--light:#ffdfac;
      --letter:system-ui,sans-serif;--legend:600 12px/1.24 var(--letter);
      color:#fff2d6;background:linear-gradient(#254a5f,#0b2738 34%,#0e3040);
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;min-width:0;padding:6px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${p.power}
        <div style="flex:1 1 88px;min-width:0;color:#ffdda0;
          font:800 clamp(20px,5.3cqi,30px)/1.05 Georgia,serif;letter-spacing:-.025em">${p.name}</div>
        <svg viewBox="0 0 100 32" aria-hidden="true" style="width:21%;max-width:94px">
          <path d="M1 1Q50 13 99 1" fill="none" stroke="#c4e6eb" stroke-width="1.6"/>
          <path d="M5 2 23 5 11 24Z" fill="#ffc975"/>
          <path d="M29 6 48 7 37 29Z" fill="#ff8e74"/>
          <path d="M53 7 72 6 65 29Z" fill="#96ece3"/>
          <path d="M77 5 95 2 89 24Z" fill="#fff2cd"/>
        </svg>
      </div>
      ${p.inlet}${p.notice}
      ${p.dials('position spread')}
      ${p.art}
      <section aria-label="Buoy routing" style="--accent:#91eee5;--light:#acfff2">
        ${p.outlets}
        <div style="margin-top:6px">${p.dials('slew $level')}</div>
      </section>
      ${p.programs}
      <section aria-label="Wave contour" style="--hull:#13394a">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;
          font:800 11px var(--letter);letter-spacing:.13em;color:#ffdfa4;padding:3px 2px 7px">
          WAVE
          <svg aria-hidden="true" viewBox="0 0 140 14" style="flex:1;min-width:0;max-width:160px" fill="none">
            <path d="M0 7Q10 -4 20 7T40 7T60 7T80 7T100 7T120 7T140 7" stroke="#8ce5e2" stroke-width="2"/>
          </svg>
          <span style="margin-left:auto;min-width:0">${p.brand}</span>
        </div>
        ${p.dials('ripple swell', 'dial')}
      </section>
      ${p.dials('shape scan amount')}
      ${p.performance}
    </section>`,

  bendbank: p => html`
    <section class="s07-cross" style="
      --hull:#1c2029;--light:#ffebac;--accent:#ffe69e;--seam:#4b4d5d;
      --letter:ui-monospace,monospace;--legend:600 12px/1.2 var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:6px;min-width:0;color:#f1f2fb;
      background:linear-gradient(110deg,#361d34,#171822 40%,#12292f)">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px;flex:1 1 134px;min-width:0">
          <svg aria-hidden="true" viewBox="0 0 42 36" style="width:20%;max-width:42px"
            fill="none" stroke-width="3.5" stroke-linecap="round">
            <path d="M3 5C28 5 14 31 39 31" stroke="#ff8fbd"/>
            <path d="M3 31C28 31 14 5 39 5" stroke="#62e7e1"/>
            <circle cx="21" cy="18" r="4" fill="#ffedaa" stroke="#111722" stroke-width="2"/>
          </svg>
          <span style="min-width:0;font:italic 900 clamp(19px,5.7cqi,32px)/1.1 system-ui;
            letter-spacing:-.055em;color:#fbf5ff">${p.name}</span>
        </div>
        ${p.brand}
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px">
        ${p.power}
        <div style="flex:1 1 220px;min-width:0">${p.programs}</div>
      </div>
      ${p.inlet}${p.notice}
      ${p.dials('travel cycle', 'dial')}
      ${p.art}
      <div style="background:linear-gradient(90deg,#ff8fbd,#fff1a0,#62e7e1) top / 100% 2px no-repeat,
        linear-gradient(90deg,#331f33,#20212e,#132f34);padding:5px 7px">
        ${p.dials('sweep')}
      </div>
      <style>
        .s07-cross .s07-limits > section {background:var(--hull);padding-block:5px;border-top:2px solid var(--seam)}
      </style>
      <div class="s07-limits" style="display:flex;gap:8px;flex-wrap:wrap">
        <section aria-label="Reverse curve limits" style="flex:1 1 224px;min-width:0;
          --hull:#2c1d2c;--accent:#ff8fbd;--light:#ffbdd8;--seam:#754060">
          <div style="font:700 12px var(--letter);color:var(--accent);padding:3px 4px 7px">
            ← A · OUT 1 + 3
          </div>
          ${p.dials('alow ahigh', 'rail')}
        </section>
        <section aria-label="Forward curve limits" style="flex:1 1 224px;min-width:0;
          --hull:#142c33;--accent:#62e7e1;--light:#aafff1;--seam:#296164">
          <div style="font:700 12px var(--letter);color:var(--accent);padding:3px 4px 7px;text-align:right">
            OUT 2 + 4 · B →
          </div>
          ${p.dials('blow bhigh', 'rail')}
        </section>
      </div>
      ${p.dials('$level')}
      ${p.outlets}${p.performance}
    </section>`,

  confluence: p => html`
    <section class="s07-cells" style="
      --hull:#172228;--seam:#39474b;--accent:#ffbb5c;--light:#ffdfa2;
      --letter:ui-monospace,monospace;--legend:600 12px/1.3 var(--letter);
      color:#e2e5dc;background:radial-gradient(#71b7b724 .8px,transparent 1px) 0 0/10px 10px,#10191d;
      padding:8px;display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:9px">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px">
        <div style="flex:1 1 169px;min-width:0;font:500 clamp(18px,4.4cqi,27px)/1.2 var(--letter);
          color:#99ece4;letter-spacing:.06em;text-transform:uppercase">${p.name}</div>
        <svg aria-hidden="true" viewBox="0 0 126 32" style="width:23%;max-width:112px;flex:1 1 38px">
          <path d="M5 18 41 5 81 26 121 10M5 18 81 26" fill="none" stroke="#92d7cb" stroke-width="1.4"/>
          <circle cx="5" cy="18" r="4" fill="#77ffdb"/><circle cx="41" cy="5" r="4" fill="#90df8d"/>
          <circle cx="81" cy="26" r="4" fill="#b8cc65"/><circle cx="121" cy="10" r="4" fill="#ffc56a"/>
        </svg>
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;--accent:#85e0d4;--light:#bcfff7">
        ${p.power}
        <div style="flex:1 1 160px;min-width:0">${p.dials('$level')}</div>
      </div>
      ${p.inlet}${p.notice}
      ${p.dials('map mode speed')}
      ${p.art}
      ${p.dials('radius leg seed', 'dial')}
      <section aria-label="Slice playback" style="--hull:#241f25;--seam:#735539">
        <div style="display:flex;align-items:center;gap:8px;color:#ffc56a;
          font:700 12px var(--letter);letter-spacing:.1em;margin-bottom:6px">
          SLICE <span style="flex:1;border-top:1px dashed #b88047"></span>${p.brand}
        </div>
        ${p.dials('motion span attack')}
      </section>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">
        <div style="flex:1 1 167px;min-width:0;--accent:#89e3da;--light:#d4ffef">
          ${p.dials('width')}
        </div>
        <div style="flex:2 1 302px;min-width:0">${p.programs}</div>
      </div>
      ${p.performance}${p.outlets}
    </section>`,

  sluicebox: p => html`
    <section class="s07-gear" style="
      --hull:#103638;--accent:#82f4c5;--light:#c3ffe1;--seam:#487774;
      --letter:ui-monospace,monospace;--legend:600 12px/1.3 var(--letter);
      color:#ffedce;background:linear-gradient(157deg,#285550,#153438 24%,#10282c 65%,#203d3d);
      padding:7px;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:7px">
      <style>
        .s07-gear .s07-stamp {display:flex;align-items:center;gap:8px;
          font:700 11px/1.35 var(--letter);letter-spacing:.15em;margin-bottom:6px;color:var(--light)}
        .s07-gear .s07-stamp::after {content:"";flex:1;border-block:1px solid currentColor;
          padding-block:1px;opacity:.55}
        .s07-gear .s07-spindles {display:flex;flex-wrap:wrap;gap:8px}
        .s07-gear .s07-spindles > section {flex:1 1 260px;min-width:0;
          background:linear-gradient(var(--hull),transparent);border-top:1px solid var(--seam);padding:6px}
        .s07-gear .s07-loop [data-style="slide"] {
          grid-template-columns:repeat(auto-fit,minmax(min(100%,max(160px,34%)),1fr))}
      </style>
      <div style="display:flex;align-items:center;gap:8px;padding:5px 4px;
        border-block:3px double #b88960;background:linear-gradient(90deg,#0b2627,#194341)">
        <svg aria-hidden="true" viewBox="0 0 44 44" style="width:13%;max-width:45px">
          <circle cx="22" cy="22" r="15" stroke="#f1b46d" fill="none" stroke-width="10" stroke-dasharray="4.2 3.65"/>
          <circle cx="22" cy="22" r="12" stroke="#f9cd8f" fill="#193937" stroke-width="3"/>
          <path d="M15 22H29M22 15V29" stroke="#9af5c8" stroke-width="3.5"/>
        </svg>
        <div style="flex:1;min-width:0;font:700 clamp(17px,4.3cqi,24px)/1.06 var(--letter);
          color:#ffdfa9;letter-spacing:-.02em;text-wrap:balance;overflow-wrap:anywhere;text-shadow:0 2px #02181b">
          ${p.name}
        </div>
        ${p.power}
      </div>
      ${p.inlet}${p.notice}
      ${p.art}
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
        <div style="flex:1 1 183px;min-width:0;--accent:#ffc987;--light:#ffe8b3">
          ${p.dials('motion', 'dial')}
        </div>
        <div style="flex:2 1 253px;min-width:0">${p.programs}</div>
      </div>
      <section aria-label="Sample loop" class="s07-loop">
        <div class="s07-stamp">01 · LOOP</div>
        ${p.dials('start size pitch fade')}
      </section>
      <div class="s07-spindles">
        <section aria-label="Drive and filter" style="--hull:#13373d;--accent:#87e5fa;--light:#b7ecfa">
          <div class="s07-stamp">02 · TONE</div>
          ${p.dials('drive cut res', 'dial')}
        </section>
        <section aria-label="Delay line" style="--hull:#352e24;--accent:#ffc478;--light:#ffe7b5;--seam:#816345">
          <div class="s07-stamp">03 · ECHO</div>
          ${p.dials('delay glide echo', 'dial')}
        </section>
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;border-top:1px solid #b88960;padding-top:7px">
        ${p.brand}
        <div style="flex:1 1 322px;min-width:0">${p.dials('pan $level')}</div>
      </div>
      ${p.outlets}${p.performance}
    </section>`,
}
