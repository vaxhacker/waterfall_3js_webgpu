import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

// A 318px cluster fits two controls. Keep the face slightly narrower up to
// the host's 340px breakpoint where sockets sit beside the dial.

export const series: Record<string, Surface> = {
  // The existing marquee carries the name above the steps. Use the title
  // as the signature on the bank of programs below the roll.
  onedrop: p => html`
    <section class="s09soda" style="
      --accent:#ffc15a;--light:#ffefbf;--hull:#112636;--seam:#8a4944;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:clamp(4px,calc(10cqw - 20px),12px);
      color:#fff1c6;border-radius:17px 17px 8px 8px;
      background:linear-gradient(123deg,#263f4b,transparent 32%),linear-gradient(#112636 54%,#34192a);
      box-shadow:inset 0 2px #ffbd91,inset 0 -3px #94203c">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${p.brand}
        <i aria-hidden="true" style="flex:1;padding-block:4px;border-radius:8px;
          background:repeating-linear-gradient(115deg,#fd6e56 0 9px,#ffe8b4 9px 15px,#cf344e 15px 24px,#ffe8b4 24px 30px)"></i>
        ${p.power}
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.art}
      <div role="group" aria-label="Step division" style="--seam:#496370">
        ${p.dials('numerator denominator kind')}
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:start">
        <div role="group" aria-label="Phrase" style="flex:1 1 200px;min-width:0;--accent:#60e1cf;--seam:#45747b;
          padding-top:5px;border-top:3px solid var(--accent)">
          ${p.dials('direction scale')}
        </div>
        <div role="group" aria-label="Timing" style="flex:1 1 200px;min-width:0;--accent:#ff8591;
          padding-top:5px;border-top:3px solid var(--accent)">
          ${p.dials('shift bend', 'dial')}
        </div>
      </div>
      ${p.performance}
      <div style="background:linear-gradient(110deg,#7a1d39,#491729);--hull:#491729;
        padding:6px 7px 8px;border-radius:8px 8px 14px 14px;box-shadow:inset 0 2px #fa8b73">
        ${p.dials('seed')}
        <div style="display:flex;align-items:center;gap:7px;margin:5px 0 7px">
          <i aria-hidden="true" style="flex:1;border-bottom:3px double #ffcf86"></i>
          <span style="font:italic 900 17px/1.1 Georgia,serif;color:#ffedbc;overflow-wrap:anywhere">${p.name}</span>
          <i aria-hidden="true" style="flex:1;border-bottom:3px double #ffcf86"></i>
        </div>
        ${p.programs}
      </div>
      ${p.outlets}
    </section>`,

  beaconrock: p => html`
    <section class="s09beacon" style="
      --accent:#ffd188;--light:#ffebc1;--seam:#806c4c;--hull:#122f33;--letter:ui-monospace,monospace;--legend:600 12px var(--letter);
      color:#f4ebd6;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:clamp(4px,calc(10cqw - 20px),12px);
      background:linear-gradient(160deg,#264749,#10272c 52%,#0a2127);border-radius:24px 24px 5px 5px">
      <div style="display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:6px;
        padding:4px 5px 7px;border-bottom:3px double #ba9860">
        <span style="flex:1 1 155px;min-width:0;font:700 clamp(18px,4.6cqw,26px)/1.1 Georgia,serif;
          letter-spacing:.045em;color:var(--light);text-shadow:0 2px 1px #001519;text-wrap:balance">
          ${p.name}
        </span>
        ${p.power}
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.dials('seed generation')}
      ${p.art}
      <div role="group" aria-label="Receivers" style="display:flex;flex-wrap:wrap;gap:8px">
        <div style="flex:1 1 222px;min-width:0;--accent:#8de2cf;--light:#c1f2e7;--seam:#497f79">
          <div style="font:700 11px var(--letter);letter-spacing:.14em;color:var(--accent);
            padding:4px 0 4px 7px;border-left:3px solid currentColor;background:linear-gradient(90deg,#255452,transparent)">RX A</div>
          ${p.dials('aScan aTune', 'dial')}
          ${p.dials('aColor aMod')}
          ${p.dials('aDecay aGain', 'dial')}
        </div>
        <div style="flex:1 1 222px;min-width:0;--accent:#ffb294;--light:#ffddbf;--seam:#986f54">
          <div style="font:700 11px var(--letter);letter-spacing:.14em;color:var(--accent);
            padding:4px 0 4px 7px;border-left:3px solid currentColor;background:linear-gradient(90deg,#5d3b32,transparent)">RX B</div>
          ${p.dials('bScan bTune', 'dial')}
          ${p.dials('bColor bMod')}
          ${p.dials('bDecay bGain', 'dial')}
        </div>
      </div>
      <div role="group" aria-label="Velocity response" style="border-block:1px solid #998154;padding-block:5px">
        ${p.dials('fade tone drive', 'dial')}
      </div>
      ${p.programs}
      ${p.dials('structure density lock', 'dial')}
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;
        background:repeating-linear-gradient(0deg,#04181b 0 2px,#213c3e 2px 5px);padding:6px">
        <div style="flex:2 1 228px;min-width:0;background:#112d31">${p.dials('$level')}</div>
        ${p.brand}
      </div>
      ${p.performance}${p.outlets}
    </section>`,

  fourotters: p => html`
    <section class="s09orbit" style="
      --accent:#8afae1;--light:#c2fff2;--seam:#576291;--hull:#201c3c;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:clamp(4px,calc(10cqw - 20px),12px);
      border-radius:10px 30px 10px 24px;color:#ede7fc;
      background:radial-gradient(ellipse at 100% 0,#593765,transparent 38%),linear-gradient(155deg,#211e48,#0d1129 70%)">
      <style>
        .s09orbit:has([data-otter-strip]) .channel:has([data-key=frequency]){display:none}
      </style>
      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;padding-inline:4px">
        <svg viewBox="0 0 64 45" aria-hidden="true" style="width:clamp(37px,10cqw,58px);max-width:22%">
          <g transform="rotate(-24 32 22)">
            <circle cx="32" cy="22" r="16" fill="#513a74" stroke="#c2a1ff" stroke-width="2"/>
            <ellipse cx="32" cy="22" rx="31" ry="8" fill="none" stroke="#8afae1" stroke-width="2"/>
            <circle cx="9" cy="27" r="4" fill="#ff91b7"/><circle cx="49" cy="15" r="3" fill="#ffda88"/>
          </g>
        </svg>
        <span style="flex:1 1 110px;min-width:0;text-transform:uppercase;font:italic 900 clamp(19px,5cqw,30px)/.98 var(--letter);
          letter-spacing:.025em;color:#ede5ff;text-shadow:1px 2px #714593,2px 3px #463772;overflow-wrap:anywhere">${p.name}</span>
        ${p.power}
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px 9px">
        <div style="flex:1 1 214px;min-width:0">${p.programs}</div>
        ${p.brand}
      </div>
      <div role="group" aria-label="Input" style="--accent:#ffd78a;--light:#ffedca">
        ${p.inlet}
        ${p.notice}
        ${p.dials('tone frequency', 'dial')}
      </div>
      ${p.art}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,212px),1fr));gap:8px">
        <div role="group" aria-label="Grain window" style="--accent:#b9afff;--light:#e6d9ff;
          border-top:2px solid var(--accent);border-radius:14px 14px 0 0;padding-top:6px">
          ${p.dials('bend grain fade')}
        </div>
        <div role="group" aria-label="Probability" style="--accent:#ff9ac3;--light:#ffe0eb">
          ${p.dials('repeat dropout', 'dial')}
        </div>
      </div>
      <div style="border-top:1px solid #546391;padding:6px 3px;--hull:#132440;--seam:#326775">
        ${p.dials('spread trim $level', 'rail')}
      </div>
      ${p.performance}${p.outlets}
    </section>`,

  loadeddice: p => html`
    <section class="s09felt" style="
      --accent:#ffcc73;--light:#ffe8b9;--hull:#103d32;--seam:#628365;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      color:#fff3d9;display:grid;grid-template-columns:minmax(0,1fr);gap:7px;
      background:radial-gradient(ellipse at 50% 30%,#175141,#092a23 84%);
      padding:0 clamp(4px,calc(10cqw - 20px),12px) 9px;border-radius:9px 9px 26px 26px">
      <div style="background:repeating-linear-gradient(125deg,#ffffff06 0 2px,transparent 2px 6px),linear-gradient(#85203c,#4c1630);
        color:#ffe4a0;padding:8px 6px;border-bottom:3px double #e3ae5d;border-radius:8px 8px 50% 50% / 8px 8px 12px 12px;
        display:flex;align-items:center;justify-content:center;gap:10px;text-shadow:0 2px #360e1d">
        <span aria-hidden="true">♦</span>
        <span style="font:italic 800 clamp(23px,6cqw,34px)/1.15 Georgia,serif;letter-spacing:.025em;text-align:center;overflow-wrap:anywhere">
          ${p.name}
        </span>
        <span aria-hidden="true">♦</span>
      </div>
      <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;justify-content:space-between">
        ${p.power}
        ${p.brand}
        <div style="min-width:0;flex:1 1 228px">${p.dials('seed')}</div>
      </div>
      ${p.notice}
      ${p.inlet}
      ${p.dials('drawing')}
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:start">
        <div role="group" aria-label="Roll and hold timing" style="flex:3 1 243px;min-width:0">
          <div style="font:700 11px/2 var(--letter);color:var(--accent);letter-spacing:.16em">ROLL + HOLD</div>
          ${p.dials('interval extra grain')}
        </div>
        <div role="group" aria-label="Smoothing" style="flex:2 1 179px;min-width:0;--accent:#68ecc5;--light:#baf8df">
          <div style="font:700 11px/2 var(--letter);color:var(--accent);letter-spacing:.16em">SLEW</div>
          ${p.dials('rise fall', 'dial')}
        </div>
      </div>
      ${p.programs}
      <div role="group" aria-label="Modulation depth and destinations" style="padding:7px 3px;
        border-top:1px dashed #d3b575;--hull:#0c2e27;--seam:#84724b">
        ${p.dials('$level')}
        ${p.outlets}
      </div>
      ${p.performance}
    </section>`,

  ebb: p => html`
    <section class="s09pendulum" style="
      --accent:#ff91cd;--light:#ffdaee;--hull:#1d192e;--seam:#754c72;--letter:system-ui,sans-serif;--legend:600 12px var(--letter);
      color:#f6edf9;padding:clamp(4px,calc(10cqw - 20px),12px);display:grid;grid-template-columns:minmax(0,1fr);gap:9px;
      background:radial-gradient(ellipse at 0 0,#452139,transparent 40%),linear-gradient(155deg,#211728,#161426 76%);
      border-radius:9px 32px 9px 9px">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:2px 6px">
        <span style="font:italic 600 clamp(23px,6cqw,36px)/1.1 Georgia,serif;letter-spacing:-.035em;
          color:#f6deff;overflow-wrap:anywhere">${p.name}</span>
        <svg viewBox="0 0 120 42" aria-hidden="true" style="flex:1 1 35px;min-width:0;max-width:30%;color:#f99ed9">
          <path d="M5 8Q60 66 115 8M18 5Q60 51 102 5M33 3Q60 33 87 3" fill="none" stroke="currentColor" opacity=".5"/>
          <path d="M60 0L18 20M60 0L82 21M60 0L56 18" fill="none" stroke="#edd6f8"/>
          <circle cx="18" cy="20" r="4" fill="#ff8aca"/><circle cx="82" cy="21" r="4" fill="#bd98ff"/>
          <circle cx="56" cy="18" r="3" fill="#fff2fb"/>
        </svg>
        ${p.power}
      </div>
      ${p.notice}
      <div role="group" aria-label="Held notes" style="border-left:2px solid #f883c5;padding-left:5px">
        ${p.dials('base order advance')}
      </div>
      ${p.art}
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:start">
        <div role="group" aria-label="Arms" style="min-width:0;flex:1 1 206px;--hull:#2c1b31">
          ${p.dials('count pace opening')}
        </div>
        <div role="group" aria-label="Rate variation" style="min-width:0;flex:1 1 206px;
          --hull:#221e37;--accent:#bf9dff;--light:#e7d8ff;--seam:#62588a">
          ${p.dials('law spread seed', 'dial')}
        </div>
      </div>
      <div role="group" aria-label="Note timing" style="border-block:1px solid var(--seam);padding-block:6px">
        ${p.dials('snap gate')}
        ${p.performance}
      </div>
      ${p.inlet}
      ${p.outlets}
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:space-between">
        ${p.brand}
        <div style="flex:1 1 238px;min-width:0">${p.programs}</div>
      </div>
    </section>`,

  pitchpool: p => html`
    <section class="s09pool" style="
      --accent:#ba99ff;--light:#e2d1ff;--hull:#211931;--seam:#644d82;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      display:grid;grid-template-columns:minmax(0,1fr);gap:7px;padding:clamp(4px,calc(10cqw - 20px),12px);
      color:#f6f1ff;background:linear-gradient(122deg,#2b1f40,#12111e 47%,#20182d);
      box-shadow:inset 0 3px #b193fb,inset 0 -3px #9bbf5d">
      <div style="display:flex;flex-wrap:wrap;gap:5px 9px;align-items:center;padding-top:4px">
        ${p.power}
        <span style="font:900 clamp(21px,5cqw,29px)/1 var(--letter);text-transform:uppercase;
          letter-spacing:-.045em;flex:1 1 125px;min-width:0;text-align:right;color:#d4ff85;overflow-wrap:anywhere">${p.name}</span>
      </div>
      ${p.inlet}
      ${p.notice}
      <div role="group" aria-label="Pitch set" style="padding-top:6px;
        background:radial-gradient(circle,#b295fb 1.8px,transparent 2px) 0 0 / calc(100% / 7) 5px repeat-x">
        ${p.dials('root scale base')}
      </div>
      <div role="group" aria-label="Triggers" style="--accent:#c4f675;--light:#e4ffb5;--seam:#657a57">
        ${p.dials('rate speed')}
      </div>
      ${p.art}
      <div role="group" aria-label="Note probability and length" style="--accent:#c5f678;--light:#e5ffba">
        ${p.dials('rest tie gate', 'rail')}
      </div>
      ${p.performance}
      ${p.outlets}
      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;
        background:linear-gradient(115deg,#352745,#231830);padding:6px;border-radius:3px 3px 13px 3px">
        <div style="min-width:0;flex:1 1 162px">${p.dials('seed', 'dial')}</div>
        <div style="min-width:0;flex:2 1 218px;display:grid;gap:6px;grid-template-columns:minmax(0,1fr)">
          ${p.programs}
          ${p.brand}
        </div>
      </div>
    </section>`,

  stackshack: p => html`
    <section class="s09drums" style="
      --accent:#ffac58;--light:#ffebbd;--hull:#28212b;--seam:#8d5751;--letter:system-ui,sans-serif;--legend:650 12px var(--letter);
      color:#fff0d3;padding:clamp(4px,calc(10cqw - 20px),12px);display:grid;gap:7px;grid-template-columns:minmax(0,1fr);
      background:linear-gradient(160deg,#54312d,#211b24 38%,#351f24);border-radius:6px">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:5px 4px 10px;
        background:linear-gradient(95deg,#ffad56 25%,#65e4ca 25% 50%,#ff7d89 50% 75%,#beb2ff 75%) left bottom/100% 4px no-repeat">
        <span style="font:900 clamp(21px,5.4cqw,32px)/1.05 var(--letter);letter-spacing:-.025em;
          color:#fff2cd;text-shadow:0 2px #bc5030,0 4px #351c1d;overflow-wrap:anywhere">${p.name}</span>
        ${p.brand}
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${p.power}
        <div style="min-width:0;flex:1 1 228px">${p.dials('$level')}</div>
      </div>
      ${p.notice}
      ${p.inlet}
      ${p.programs}
      <div role="group" aria-label="Drum layers" style="display:grid;
        grid-template-columns:repeat(auto-fit,minmax(min(100%,204px),1fr));gap:5px">
        <div style="min-width:0;border-left:4px solid var(--accent);padding-left:4px">
          ${p.dials('sample0 balance0')}
        </div>
        <div style="min-width:0;--accent:#65e4ca;--light:#bafbee;--seam:#478679;border-left:4px solid var(--accent);padding-left:4px">
          ${p.dials('sample1 balance1')}
        </div>
        <div style="min-width:0;--accent:#ff7d89;--light:#ffc4c1;--seam:#9a4956;border-left:4px solid var(--accent);padding-left:4px">
          ${p.dials('sample2 balance2')}
        </div>
        <div style="min-width:0;--accent:#beb2ff;--light:#e2dcff;--seam:#726799;border-left:4px solid var(--accent);padding-left:4px">
          ${p.dials('sample3 balance3')}
        </div>
      </div>
      ${p.art}
      <div role="group" aria-label="Stack envelope" style="border-top:3px solid #ce603e;padding-top:6px">
        <div style="font:750 11px/1.25 var(--letter);letter-spacing:.12em;color:var(--light);padding:0 2px 4px">ENVELOPE</div>
        ${p.dials('attack decay sustain', 'dial')}
        ${p.dials('gate release')}
      </div>
      ${p.performance}${p.outlets}
    </section>`,
}
