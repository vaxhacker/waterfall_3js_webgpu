import { html } from 'lit'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'

export const series: Record<string, Surface> = {
  patchcreek: p => html`
    <section class="s10a" style="--accent:#ffc068;--light:#fff0c0;--hull:#112638;--seam:#846b4c;
      --letter:Georgia,serif;--legend:bold 13px var(--letter);--corner:3px;
      display:grid;grid-template-columns:minmax(0,1fr);padding:7px;gap:8px;color:#fff5df;
      background:linear-gradient(156deg,#204257,#102334 40%,#192531)">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:6px 8px;
        background:#ffe6b6;color:#172c3a;border-block:4px double #a2472e">
        <svg aria-hidden="true" viewBox="0 0 40 36" style="width:10%;max-width:40px">
          <path d="M7 32h26M20 32V5M8 4h24" stroke="#172c3a" stroke-width="4"/>
          <path d="m4 22 16-9 16 9" fill="none" stroke="#bc3c22" stroke-width="6"/>
          <circle cx="20" cy="13" r="4" fill="#152937"/>
        </svg>
        <span style="flex:1 1 162px;text-align:center;font:900 clamp(18px,5.5cqi,31px)/1.03 var(--letter);
          letter-spacing:-.025em;text-wrap:balance">${p.name}</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-inline:5px">
        ${p.power}
        <i aria-hidden="true" style="flex:1 1 24px;padding-block:4px;border-block:1px solid #edc087;
          background:repeating-linear-gradient(90deg,#c59462 0 2px,transparent 2px 9px)"></i>
        ${p.brand}
      </div>
      ${p.notice}
      <div role="group" aria-label="Dispatch" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
        <div style="flex:2 1 255px;min-width:0">${p.programs}</div>
        <div style="flex:1 1 158px;min-width:0;--hull:#37272a;--accent:#ff9369">${p.dials('seed', 'dial')}</div>
      </div>
      ${p.art}
      <div style="--accent:#73e1da;--light:#c1fff2;padding-left:6px;border-left:4px solid var(--accent)">
        ${p.dials('transpose', 'slide')}
      </div>
      ${p.performance}
      ${p.inlet}
      ${p.outlets}
    </section>`,

  slatequarry: p => html`
    <section class="s10b" style="--accent:#ffbf32;--light:#ffde89;--hull:#202928;--seam:#5b6359;
      --letter:ui-monospace,monospace;--legend:700 12px var(--letter);--cap:2px;--corner:2px;
      display:grid;grid-template-columns:minmax(0,1fr);padding:7px;gap:6px;background:linear-gradient(105deg,#35403c,#161f1f);color:#fffbee">
      <style>
        .s10b-bus .cluster>div:first-child{--accent:#ffb348}
        .s10b-bus .cluster>div:nth-child(2){--accent:#7ed6cf;--light:#c1ffe8}
        .s10b-bus .cluster>div:nth-child(3){--accent:#d2db79;--light:#e6ffb5}
        .s10b-bus .cluster>div:nth-child(4){--accent:#ccaeff;--light:#e0daff}
        .s10b-bus .cluster>div:nth-child(5){--accent:#ff8d76;--light:#ffc3ad}
        @container (max-width:340px){section.s10b .cluster{grid-template-columns:minmax(0,1fr)}}
      </style>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="flex:1 1 158px;color:#17211f;font:italic 950 clamp(18px,5.8cqi,34px)/1 system-ui;
          text-transform:uppercase;letter-spacing:-.045em;padding:9px 8px 9px 28px;text-wrap:balance;
          background:repeating-linear-gradient(-55deg,#17211f 0 6px,transparent 6px 12px) left/20px 100% no-repeat,#ffbf32">
          ${p.name}
        </span>
        ${p.power}
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.programs}
      ${p.art}
      <div class="s10b-bus" role="group" aria-label="Lane mix" style="--hull:#131c1d">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:5px 3px;color:var(--light);
          font:800 11px var(--letter);letter-spacing:.14em">
          LANE MIX
          <i aria-hidden="true" style="flex:1 1 50px;border-bottom:3px double var(--seam)"></i>
          ${p.brand}
        </div>
        ${p.dials('level0 level1 level2 level3 level4', 'rail')}
      </div>
      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
        <div style="flex:2 1 318px;min-width:0;--hull:#35342a">${p.dials('drive room', 'dial')}</div>
        <div style="flex:1 1 160px;min-width:0;--light:#fcffec;--accent:#d2e3db">
          ${p.dials('$level', 'slide')}
        </div>
      </div>
      ${p.outlets}
      ${p.performance}
    </section>`,

  wildrice: p => html`
    <section class="s10c" style="--accent:#94ecd1;--hull:#124643;--seam:#54998c;--light:#ffeab5;
      --letter:Trebuchet MS,system-ui,sans-serif;--legend:bold 12px var(--letter);--corner:14px;--cap:12px;
      display:grid;grid-template-columns:minmax(0,1fr);padding:7px;gap:8px;color:#fff3d1;border-radius:24px 24px 8px 8px;
      background:linear-gradient(#19665d,#103f3e 34%,#113c3b 78%,#195852)">
      <style>
        .s10c-sweep:has(.cluster){display:grid;gap:5px;padding:5px 0;border-block:1px dashed #ffc771}
        .s10c:has([data-key=engine] option[value="1"]:checked) .channel:has([data-key=window],[data-key=speed],[data-key=scan],[data-key=pitch],[data-key=scatter],[data-key=rate]),
        .s10c:has([data-key=engine] option[value="0"]:checked) .channel:has([data-key=delayWindow],[data-key=spacing],[data-key=delayPitch],[data-key=jitter],[data-key=waveRate]),
        .s10c:has([data-rice-static]) .s10c-sweep,
        .s10c:has([data-rice-full]) .channel:has([data-key=amount]) {display:none}
        .s10c-bank{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
        .s10c-bank>.cluster{min-width:0;flex:1 1 156px}
        .s10c-bank>.cluster+.cluster{--hull:#543332;--accent:#ffad75}
        @container (max-width:340px){
          section.s10c .cluster{grid-template-columns:minmax(0,1fr)}
          .s10c-bank>.cluster{flex-basis:100%}
        }
      </style>
      <div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;padding:10px 6px 0">
        <svg viewBox="0 0 40 40" aria-hidden="true" style="width:10%;max-width:38px;fill:#ff8c54">
          <ellipse cx="20" cy="20" rx="19" ry="7"/>
          <ellipse cx="20" cy="20" rx="19" ry="7" transform="rotate(60 20 20)"/>
          <ellipse cx="20" cy="20" rx="19" ry="7" transform="rotate(120 20 20)"/>
          <circle cx="20" cy="20" r="6" fill="#fff0ab"/>
        </svg>
        <span style="font:italic bold clamp(21px,6.1cqi,37px)/1.1 Georgia,serif;
          text-shadow:0 2px #983c26;letter-spacing:-.04em;text-align:center">${p.name}</span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between;
        padding:3px 9px;border-block:2px solid #ffc980;--accent:#ffc382">
        ${p.brand}
        ${p.power}
      </div>
      ${p.inlet}
      ${p.notice}
      <div class="s10c-bank" role="group" aria-label="Capture">
        ${p.dials('engine window delayWindow freeze', 'slide')}
        ${p.dials('speed scan spacing', 'dial')}
      </div>
      ${p.art}
      ${p.programs}
      <div role="group" aria-label="Grains" style="display:grid;gap:4px;--accent:#ffc170;--hull:#45352c">
        ${p.dials('size fade', 'dial')}
        ${p.dials('pitch scatter delayPitch jitter stereo', 'slide')}
      </div>
      <div class="s10c-sweep" role="group" aria-label="Modulation">
        ${p.dials('low high', 'slide')}
        ${p.dials('rate waveRate amount', 'dial')}
      </div>
      <div class="s10c-bank" role="group" aria-label="Blend">
        ${p.dials('wet dry', 'rail')}
        ${p.dials('$level', 'dial')}
      </div>
      ${p.outlets}
      ${p.performance}
    </section>`,

  sounding: p => html`
    <section class="s10d" style="--hull:#103635;--seam:#8b8760;--accent:#eabb70;--light:#ffefb8;
      --letter:Georgia,serif;--legend:bold 13px var(--letter);--corner:9px;--cap:5px;
      display:grid;grid-template-columns:minmax(0,1fr);padding:7px;gap:7px;
      background:radial-gradient(ellipse at 100% 0%,#316050,#0d3839 51%,#122f32);color:#fff2cb">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px">
        <svg aria-hidden="true" viewBox="0 0 42 58" fill="none" stroke="#eabb70" stroke-width="3"
          style="width:13%;max-width:48px">
          <circle cx="21" cy="8" r="5"/>
          <path d="M21 13v15q0 9 10 11c10 2 9 15 0 15-7 0-10-5-10-11l5 5M2 20h38M2 33q7-7 14 0t14 0 10 0"/>
          <path d="M10 19q-4 17 1 24 5-7 3-24z" fill="#f27a51" stroke="#ffde9d"/>
        </svg>
        <div style="flex:1 1 157px;min-width:0;border-block:1px solid #a7945a;padding:5px 0;
          font:bold clamp(20px,5.2cqi,32px)/1.05 var(--letter);text-wrap:balance;
          font-variant:small-caps;letter-spacing:.02em">${p.name}</div>
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;--accent:#92ebc6">
        ${p.power}
        <div style="flex:1 1 161px;min-width:0">${p.dials('beforeDry', 'slide')}</div>
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.art}
      <div role="group" aria-label="Output depth" style="display:flex;flex-wrap:wrap;align-items:center;
        gap:8px;padding:6px 3px;--accent:#ff9f7c;--light:#ffe7c7;
        background:repeating-linear-gradient(90deg,#deb56e 0 1px,transparent 1px 9px) top/100% 4px no-repeat">
        <div style="flex:1 1 236px;min-width:0">${p.dials('$level', 'dial')}</div>
        ${p.brand}
      </div>
      ${p.outlets}
      ${p.programs}
      ${p.performance}
    </section>`,

  murmur: p => html`
    <section class="s10e" style="--accent:#ffb285;--hull:#282639;--light:#ffdec0;--seam:#836681;
      --letter:system-ui,sans-serif;--legend:500 12px var(--letter);--corner:11px;--cap:9px;
      display:grid;grid-template-columns:minmax(0,1fr);padding:7px;gap:7px;color:#fdf1ef;
      background:radial-gradient(ellipse at 80% 0,#583b51,transparent 35%),linear-gradient(#302a41,#121d32)">
      <style>
        .s10e-wing:has(>.cluster){display:grid;gap:5px;border-top:1px solid var(--seam);padding-top:5px}
        .s10e-wing:has(>.cluster)::before{content:attr(aria-label);font:italic 15px Georgia,serif;
          color:var(--light);letter-spacing:.08em;padding-inline:5px}
        .s10e-voices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,268px),1fr));gap:8px}
        @container (max-width:340px){section.s10e .cluster{grid-template-columns:minmax(0,1fr)}}
      </style>
      <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;padding:8px 5px 1px">
        <div style="flex:1 1 156px;min-width:0;letter-spacing:.07em;font:clamp(19px,5.6cqi,34px)/1.1 Georgia,serif;
          color:#ffdab9;overflow-wrap:anywhere">${p.name}</div>
        <svg viewBox="0 0 94 36" aria-hidden="true" fill="none" stroke="#ffc59f" stroke-linecap="round"
          stroke-width="2" style="width:20%;max-width:94px">
          <path d="M1 24q10-2 16 6 5-10 16-11M31 11q10-1 16 5 0-8 14-12M64 21q7-2 12 3 4-7 15-9"/>
        </svg>
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">
        <div style="flex:1 1 237px;min-width:0">${p.programs}</div>
        ${p.power}
      </div>
      ${p.notice}
      ${p.inlet}
      ${p.dials('birds sight flight', 'dial')}
      ${p.art}
      ${p.dials('align gather separate', 'rail')}
      <div class="s10e-voices">
        <div class="s10e-wing" role="group" aria-label="Calls" style="--accent:#bda7ff;--light:#e4d8ff">
          ${p.dials('syllable count rest length', 'slide')}
        </div>
        <div class="s10e-wing" role="group" aria-label="Voice" style="--accent:#8ccef7;--hull:#162d43;--light:#c4eaff">
          ${p.dials('bend spread flutter', 'slide')}
          ${p.dials('color fold', 'dial')}
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center">
        ${p.brand}
        <div style="flex:1 1 318px;min-width:0;--hull:#352b43">
          ${p.dials('space $level', 'dial')}
        </div>
      </div>
      ${p.outlets}
      ${p.performance}
    </section>`,

  hexaflow: p => html`
    <section class="s10f" style="--accent:#fab34f;--hull:#171b20;--light:#ffdc92;--seam:#87633d;
      --letter:ui-monospace,monospace;--legend:600 12px var(--letter);--cap:1px;--corner:2px;
      display:grid;grid-template-columns:minmax(0,1fr);padding:7px;gap:5px;background:#101419;color:#f6eee0">
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding:6px 3px;
        background:linear-gradient(100deg,#30281c,#14171a 80%)">
        <svg viewBox="0 0 40 36" aria-hidden="true" fill="none" stroke="#ffb649" stroke-width="4"
          style="width:10%;max-width:39px">
          <path d="M2 14V4M9 28V4M16 17V4M23 33V4M30 23V4M37 11V4"/>
        </svg>
        <span style="flex:1 1 116px;text-transform:uppercase;font:900 clamp(19px,5.2cqi,31px)/1 var(--letter);
          letter-spacing:.07em;color:var(--accent)">${p.name}</span>
        ${p.power}
      </div>
      ${p.programs}
      ${p.art}
      <div role="group" aria-label="Bank changes" style="display:grid;gap:5px;
        grid-template-columns:repeat(auto-fit,minmax(min(100%,166px),1fr));border-top:2px solid var(--accent)">
        ${p.dials('switchEvery', 'slide')}
        ${p.dials('seed', 'dial')}
      </div>
      <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;--accent:#9ad7ff;--light:#dcf2ff;--hull:#152330">
        <div style="flex:1 1 165px;min-width:0">${p.dials('transpose', 'slide')}</div>
        ${p.brand}
      </div>
      ${p.performance}
      ${p.notice}
      ${p.inlet}
      ${p.outlets}
    </section>`,

  spinrack: p => html`
    <section class="s10g" style="--accent:#8be6bb;--hull:#133832;--light:#defde8;--seam:#796949;
      --letter:Trebuchet MS,system-ui,sans-serif;--legend:700 12px var(--letter);--cap:10px;--corner:9px;
      display:grid;grid-template-columns:minmax(0,1fr);padding:7px;gap:8px;color:#fff1ca;
      background:linear-gradient(126deg,#203e36,#0f2626 64%,#2f3b30)">
      <div style="display:flex;gap:9px;align-items:center;flex-wrap:wrap;
        background:linear-gradient(#dda654 0 2px,transparent 2px 6px,#dda654 6px 7px,transparent 7px) center/100% 7px no-repeat">
        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding-inline:4px 9px;background:#1c3a32">
          <i aria-hidden="true" style="width:clamp(29px,10cqi,54px);aspect-ratio:1;border-radius:50%;
            background:radial-gradient(circle,#122b25 5%,#ffc46a 7% 27%,transparent 28%),
              repeating-radial-gradient(circle,#1b2523 0 3px,#657467 4px);box-shadow:inset 0 0 0 1px #ecb563"></i>
          <span style="font:italic 900 clamp(23px,7cqi,40px)/1.15 var(--letter);letter-spacing:-.06em;
            text-shadow:1px 2px #94522a,2px 3px #101e19">${p.name}</span>
        </div>
        <div style="margin-left:auto;background:#162f2a;padding-inline:7px 3px">${p.power}</div>
      </div>
      ${p.inlet}
      ${p.notice}
      ${p.dials('velocity accent', 'dial')}
      ${p.art}
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;--hull:#342f22;--light:#ffe9b5;--accent:#e9af58">
        <div style="flex:1 1 158px;min-width:0">${p.dials('gate', 'slide')}</div>
        <div style="flex:1.7 1 232px;min-width:0">${p.programs}</div>
      </div>
      ${p.performance}
      ${p.outlets}
      <div style="display:flex;gap:9px;align-items:center;justify-content:center;flex-wrap:wrap">
        <i aria-hidden="true" style="flex:1;border-top:3px double #987c4a"></i>
        ${p.brand}
        <i aria-hidden="true" style="flex:1;border-top:3px double #987c4a"></i>
      </div>
    </section>`,
}
