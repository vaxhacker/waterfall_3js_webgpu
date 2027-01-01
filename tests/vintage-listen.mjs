// Build a listening copy from the same components that run in the Mixer.
// No server, device permissions, network, app storage or external samples.
import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { litStyles } from '../build/styles.mjs'
const media = await Promise.all(
  ['waterfall', 'cistern', 'spillway'].map(async (name) =>
    (await readFile('packages/waterfall-core/public/audio/field/' + name + '.mp3')).toString('base64'),
  ),
)
const blindWorker = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import { matchedPair } from './tests/vintage-abx.mjs'
      self.onmessage = ({ data: {rate, board, channels} }) => {
        try {
          const pair = matchedPair(rate, board, channels)
          self.postMessage(pair, pair.flat().map(pcm => pcm.buffer))
        } catch (error) {
          self.postMessage({ error: error.message })
        }
      }
    `,
  },
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
})
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import { compareBlind, prepareLoop } from './tests/vintage-abx.mjs'
    import './packages/waterfall-core/src/ui/strip-tone'
    import './packages/waterfall-core/src/ui/vintage-panel'
    import './packages/waterfall-core/src/ui/tap-ruler'
    import './packages/waterfall-core/src/ui/tap-play'
    import { analogStage } from './packages/waterfall-core/src/sim/analog'
    import { audioNodes } from './packages/waterfall-core/src/sim/audio-nodes'
    import { vintageUnits,starting } from './packages/waterfall-core/src/sim/vintage-design'
    import { createMultitap } from './packages/waterfall-core/src/sim/multitap'
    import { tapPresets } from './packages/waterfall-core/src/sim/multitap-design'
    const clips=${JSON.stringify(media)}
    const el=id=>document.getElementById(id)
    const panel=el('tone'), roll=el('ruler'), example=u=>({id:u.id,on:true,values:{...starting(u),...u.example}})
    const unit=()=>vintageUnits.find(u=>u.id===rack?.Field?.id)??vintageUnits[0]
    const initial=${process.argv.includes('--ex')} ? vintageUnits.find(u=>u.id==='programEx') : vintageUnits[0]
    let rack={Field:example(initial)},mode='new',playing=false,context,voice
    let taps={...tapPresets[0].patch,audioTempo:120},serial=0
    const stock={audioToneFieldModel:4,audioToneFieldLow:6,audioToneFieldMid:0,audioToneFieldHz:1000,audioToneFieldHigh:3}
    function paint(){
      Object.assign(panel,{track:'Field',model:stock.audioToneFieldModel,bypass:!!stock.audioToneFieldBypass,
        low:stock.audioToneFieldLow,mid:stock.audioToneFieldMid,hz:stock.audioToneFieldHz,high:stock.audioToneFieldHigh,
        sampleRate:context?.sampleRate??48000})
      Object.assign(el('equalizer'),{rate:context?.sampleRate??48000,rack})
      Object.assign(roll,{settings:taps,live:taps})
      Object.assign(el('pads'),{settings:taps,live:taps})
      el('loss').value=taps.audioReturnEchoLoopTone
      el('new').textContent=rack?.Field?.on?unit().name:'EQ+ off'
      for(const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.id===mode))
      el('play').textContent=playing?'Stop':'Play'
      el('pick').value=unit().id
    }
    for(const u of vintageUnits) el('pick').add(new Option(u.name,u.id))
    for(const [i,p] of tapPresets.entries()) el('recipe').add(new Option(p.name,i))
    Object.assign(roll,{selected:3,lane:'Level'})
    const decoded=[]
    let graph,selected=-1
    const meter=()=>graph.echo.read()
    const tick=(p,x,time=.008)=>p.setTargetAtTime(x,context.currentTime,time)
    function patch(){
      const {stage,dry,wet,send,echo,master}=graph
      stage.update(mode==='new'?{vintageEQ:rack}:mode==='old'?stock:{})
      echo.update(taps)
      const on=el('delay').checked
      tick(send.gain,on && playing?1:0)
      tick(dry.gain,on && el('solo').checked?0:1)
      tick(wet.gain,on?+el('amount').value/50:0)
      tick(master.gain,playing ? .63 : 0)
      el("pads").read=roll.read=on && playing?meter:undefined
    }
    function setup(){
      const ctx=context
      const input=ctx.createGain(),dry=ctx.createGain(),wet=ctx.createGain(),send=ctx.createGain()
      const stage=analogStage(audioNodes(ctx),'Field',input)
      const trim=ctx.createGain(),master=ctx.createGain(),guard=ctx.createWaveShaper()
      const echo=createMultitap(send,wet,taps)
      master.gain.value=wet.gain.value=send.gain.value=0
      guard.curve=Float32Array.from({length:4097},(_,i)=>{
        const x=i/2048-1
        return Math.abs(x)<.7?x:Math.sign(x)*(.7+.22*Math.tanh((Math.abs(x)-.7)/.22))
      })
      stage.output.connect(trim).connect(dry).connect(master)
      trim.connect(send)
      wet.connect(master)
      master.connect(guard).connect(ctx.destination)
      const meters=[input,stage.output,wet,guard].map(node=>{
        const meter=ctx.createAnalyser()
        meter.fftSize=4096
        node.connect(meter)
        const a=new Float32Array(meter.fftSize)
        return ()=>{
          meter.getFloatTimeDomainData(a)
          let power=0
          for(let x of a)power+=x*x
          return Math.sqrt(power/a.length)
        }
      })
      setInterval(()=>{
        if(!playing || !voice)return
        const [a,b,c,d]=meters.map(f=>f())
        if(!el('match').checked)tick(trim.gain,1)
        else if(a>.001 && b>.001)tick(trim.gain,Math.max(.125,Math.min(2,a/b)),.12)
        el('return').value=c
        el('stats').textContent=el('delay').checked && echo.read().state==='unavailable'?'Delay unavailable · AudioWorklet failed':
          mode==='new' && rack?.Field?.on && !stage.processing?'EQ+ unavailable · check audio worklets':
          'Output trim '+(20*Math.log10(Math.max(1e-6,trim.gain.value))).toFixed(1)+' dB · '+(20*Math.log10(Math.max(1e-6,d))).toFixed(1)+' dBFS'
      },50)
      return {input,dry,wet,stage,echo,send,master,guard}
    }
    async function recording(clip){
      const rate=context.sampleRate,n=rate*6
      const raw=clip<3?await context.decodeAudioData(Uint8Array.from(atob(clips[clip]),s=>s.charCodeAt(0)).buffer):null
      const buf=context.createBuffer(2,n,rate)
      for(let c=0;c<2;c++){
        const pcm=buf.getChannelData(c)
        if(raw)pcm.set(raw.getChannelData(Math.min(c,raw.numberOfChannels-1)).subarray(rate*5,rate*5+n))
        else for(let i=0;i<n;i++){
          const t=(i%(rate*3))/rate
          if(t<.24)pcm[i]=(Math.sin(2*Math.PI*(392*t+.42*(1-Math.exp(-t*80))))+.44*Math.sin(2*Math.PI*1521*t)+.6*Math.sin(2*Math.PI*92*t))*Math.exp(-t*28)*Math.min(1,t*700)
        }
      }
      prepareLoop([buf.getChannelData(0),buf.getChannelData(1)],!!raw)
      return buf
    }
    async function start(clip){
      const token=++serial
      el('stats').textContent='Starting…'
      selected=clip
      context??=new AudioContext({latencyHint:'interactive'})
      const resume=context.resume()
      graph??=setup()
      paint()
      patch()
      const [buffer]=await Promise.all([decoded[clip]??=recording(clip),resume,graph.stage.ready,graph.echo.ready])
      if(token!==serial || !playing)return
      const src=context.createBufferSource(),gain=context.createGain(),now=context.currentTime
      src.buffer=buffer
      src.loop=true
      src.connect(gain).connect(graph.input)
      src.onended=()=>gain.disconnect()
      gain.gain.setValueAtTime(0,now)
      gain.gain.linearRampToValueAtTime(1,now+.012)
      voice?.()
      src.start(now+.02)
      voice=()=>{tick(gain.gain,0);src.stop(context.currentTime+.055)}
    }
    function request(restart=false) {
      paint()
      if(playing && (restart===true || selected!==+el('clip').value)){
        start(+el('clip').value).catch(e=>{selected=-1;playing=false;paint();el('stats').textContent=e.message;console.error(e)})
      }else if(graph)patch()
    }
    el('play').onclick=()=>{
      playing=!playing
      if(!playing){serial++;selected=-1;voice?.();voice=null;el('stats').textContent='Stopped';el('return').value=0}
      request()
    }
    el('blind').onclick=()=>{
      if(playing)el('play').click()
      context??=new AudioContext({latencyHint:'interactive'})
      const resume=context.resume()
      graph??=setup()
      const clip=+el('clip').value
      const source=Promise.all([decoded[clip]??=recording(clip),resume]).then(([buffer])=>buffer)
      const title=unit().name+' · '+el('clip').selectedOptions[0].textContent
      compareBlind(graph.guard,source,rack?.Field??example(unit()),title,${JSON.stringify(blindWorker.outputFiles[0].text)})
    }
    el('hear').onclick=()=>{
      el('clip').value=3
      el('delay').checked=playing=true
      el('solo').checked=false
      el('amount').value=55
      if(!Object.keys(taps).some(k=>k.endsWith('Level') && taps[k]>0)){
        taps={...tapPresets[0].patch,audioTempo:120}
        el('recipe').value=0
      }
      request(true)
    }
    el('amount').oninput=el('solo').onchange=()=>{el('delay').checked=playing=true;request()}
    el('delay').onchange=()=>{playing ||= el('delay').checked;request()}
    for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.id;request()}
    for(const id of ['match','clip'])el(id).onchange=request
    function loadExample(id){rack={Field:example(vintageUnits.find(m=>m.id===id))};mode='new';request()}
    el('pick').onchange=e=>loadExample(e.target.value)
    async function openControls(){
      await panel.updateComplete
      const eq=panel.shadowRoot.querySelector('vintage-panel')
      await eq.updateComplete
      eq.shadowRoot.querySelector('button.open').click()
    }
    for(const b of document.querySelectorAll('[data-example]')) b.onclick=()=>{
      loadExample(b.dataset.example)
      openControls()
    }
    el('loss').onchange=e=>{taps={...taps,audioReturnEchoLoopTone:+e.target.value};el('delay').checked=playing=true;request()}
    el('recipe').onchange=e=>{taps={...tapPresets[+e.target.value].patch,audioTempo:taps.audioTempo};el('delay').checked=playing=true;request()}
    for(const face of [panel,el('equalizer')])face.addEventListener('tune',e=>{
      if('vintageEQ' in e.detail){rack=e.detail.vintageEQ;mode='new'}
      else {Object.assign(stock,e.detail);mode='old'}
      request()
    })
    roll.addEventListener('tap-select',e=>roll.selected=e.detail)
    roll.addEventListener('lane-select',e=>roll.lane=e.detail)
    el('edit').onclick=()=>{
      el('pads').hidden=!el('pads').hidden
      el('detail').hidden=!el('pads').hidden
      el('edit').textContent=el('pads').hidden?'Show pads':'Edit taps'
    }
    for(const surface of [roll,el('pads')])surface.addEventListener('tune',e=>{taps={...taps,...e.detail};el('delay').checked=playing=true;request()})
    paint()
    if(el('openControls')){
      el('openControls').onclick=openControls
      openControls()
    }
  `,
  },
  plugins: [litStyles],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
})
await mkdir('.cache', { recursive: true })
await writeFile(
  '.cache/Vintage.html',
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>WaterfallSim · The listening room</title>
<style>
[hidden]{display:none!important}body{color-scheme:dark;font:15px/1.4 system-ui;background:#10181b;color:#f7efd9;margin:4vh auto;padding:0 12px;max-width:820px;--sun:#ffce80;--aqua:#91dfd7}
h1{font:italic bold 35px Georgia;margin:2px 0 16px}h2{font-size:16px;margin:20px 0 6px}small{color:#a9c6c6}
section{padding:15px;margin:10px 0;background:#1b282e;border:1px solid #465454;border-radius:8px}
button,select{font:inherit;padding:7px 10px;background:#283a40;color:white;border:1px solid #54666c;border-radius:5px;cursor:pointer}
#play,#hear,button[aria-pressed=true]{background:#ffce80;color:#1b2427}#play{font-weight:bold}
#openControls{background:var(--aqua);color:#10181b;font-weight:bold}
div{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0}
output{color:var(--aqua);font:13px monospace} p{margin:8px 0 14px}
dialog{width:min(420px,calc(100vw - 70px));padding:20px;color:inherit;background:#182a30;border:1px solid #75979d;border-radius:12px}
dialog::backdrop{background:#040e13cc}dialog h2{font:italic bold 24px Georgia;margin-top:6px}
dialog strong{color:var(--sun)}fieldset{padding:0;border:0;margin:0;min-width:0}
dialog button{min-height:42px;flex:1}dialog button:disabled{cursor:default;opacity:.5}
dialog button:focus-visible,button:focus-visible{outline:2px solid var(--aqua);outline-offset:2px}
[data-listen]{min-width:70px}[data-answer]{background:#294746}
dialog output{display:block;min-height:3em;margin-top:12px}
</style>
<small>WATERFALLSIM　 /　 MIXER STUDIES</small><h1>The listening room</h1>
<section><div><button id="play">Play</button><select id="clip" aria-label="Recording"><option value="0">River falls</option><option value="1">Glass cistern</option><option value="2">Midnight spillway</option><option value="3">Test strikes</option></select>
<label><input id="match" type="checkbox" checked>Match RMS</label><button id="blind">Blind comparison</button></div>
<div><button id="dry" data-mode>Dry EQ</button><button data-mode id="old">Tone</button><button data-mode id="new">EQ+</button><select id="pick" aria-label="Load example"></select></div>
${process.argv.includes('--ex') ? '<div><button id="openControls">Open controls</button><button data-example="programEx">Open Spillway EX · Valve</button><button data-example="classicEx">Open Albion EX · Class A</button></div>' : ''}
<output id="stats">Ready · live stereo loop</output></section>
<template id="trial"><dialog aria-labelledby="test-name">
<small>LISTENING TEST　 /　 A B X</small>
<h2 id="test-name">Does X sound like A or B?</h2><strong></strong>
<p>Same recording and EQ settings, matched by stereo RMS. A is Clean. B is Circuit. The delay is off. Each play starts at the beginning.</p>
<fieldset><div><button disabled data-listen>A · Clean</button><button disabled data-listen>B · Circuit</button><button disabled data-listen>Play X</button></div>
<output aria-live="polite">Matching levels…</output>
<div><button disabled data-answer>X is A</button><button disabled data-answer>X is B</button></div></fieldset>
<small>Replay as often as you like. Each round picks X independently. Only the final score is shown.</small>
<div><button data-stop>Stop sample</button><button data-close>Close test</button></div>
</dialog></template>
<h2>Compare strip equalizers</h2>
<p>Play a loop and choose an example. Click ${process.argv.includes('--ex') ? 'Open controls' : 'EQ+ beside Tone'} to change the circuit. Edit a Tone knob to hear the original strip alone. Press Escape to return here.</p>
<strip-tone id="tone"></strip-tone>
<vintage-panel id="equalizer" track="Field"></vintage-panel>
<section><div><button id="hear">Hear echoes</button><label><input type="checkbox" id="delay">Return A · multitap</label><select aria-label="Tap pattern" id="recipe"></select>
<button id="edit">Edit taps</button></div><div><label>Echo level <input type="range" id="amount" min="0" max="100" value="55"></label>
<label><input type="checkbox" id="solo">Echoes only</label><meter id="return" aria-label="Return level" max=".12"></meter></div><tap-play id="pads"></tap-play><article id="detail" hidden><label>Tap tone <select id="loss" aria-label="Tap tone"><option value="0">Output only</option><option value="1">Each pass</option><option value="2">Tape</option></select></label><tap-ruler id="ruler"></tap-ruler></article></section>
<small>The same playback position follows each edit. Hear echoes plays a short strike every three seconds. The meter follows the return. Return A adds repeats to all comparisons. River falls by Tom Kaszuba, Glass cistern by Cinetony and Legowelt, Midnight spillway by Tom Kaszuba and Legowelt. Local WaterfallSim recordings.</small>
<script>${outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`,
)
console.log('Built .cache/Vintage.html')
