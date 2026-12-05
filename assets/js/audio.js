/* =========================================================================
   AUDIO ENGINE — Quiz Futsal dan Latihan
   - SFX  : klik, benar, salah, tick, selesai (Web Audio API)
   - Musik: instrumental orisinal (piano, gitar, bass, drum) stereo,
            lewat reverb + delay + compressor/limiter (mastering)
   Catatan: semua nada dibuat programatik, bukan rekaman lagu berhak cipta.
   ========================================================================= */
/* ================= AUDIO: SFX ================= */
let actx=null, sfxGain=null, musicGain=null, musicBus=null, masterComp=null, delaySend=null;
let stereoWidthVal=.8;
function makeImpulse(dur=2.2,decay=2.8){
  const rate=actx.sampleRate, len=Math.floor(rate*dur);
  const buf=actx.createBuffer(2,len,rate);
  for(let ch=0;ch<2;ch++){
    const d=buf.getChannelData(ch);
    for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);
  }
  return buf;
}
function ensureCtx(){
  if(!actx){
    try{
      actx = new (window.AudioContext||window.webkitAudioContext)();
      sfxGain = actx.createGain(); sfxGain.gain.value=.9; sfxGain.connect(actx.destination);
      /* Rantai mastering stereo: volume -> compressor/limiter -> output */
      const volEl=document.getElementById("musicVol");
      musicGain = actx.createGain(); musicGain.gain.value = volEl ? volEl.value/100 : .35;
      masterComp = actx.createDynamicsCompressor();
      masterComp.threshold.value=-18; masterComp.knee.value=24; masterComp.ratio.value=4;
      masterComp.attack.value=.003; masterComp.release.value=.24;
      musicGain.connect(masterComp); masterComp.connect(actx.destination);
      /* Bus musik */
      musicBus = actx.createGain(); musicBus.gain.value=.9; musicBus.connect(musicGain);
      /* Reverb stereo (convolution) */
      const verb=actx.createConvolver(); verb.buffer=makeImpulse();
      const verbWet=actx.createGain(); verbWet.gain.value=.5;
      const verbSend=actx.createGain(); verbSend.gain.value=.32;
      musicBus.connect(verbSend); verbSend.connect(verb); verb.connect(verbWet); verbWet.connect(musicGain);
      /* Delay dotted-eighth untuk melodi */
      const dly=actx.createDelay(2); dly.delayTime.value=60/84*.75;
      const fbFilt=actx.createBiquadFilter(); fbFilt.type="lowpass"; fbFilt.frequency.value=3500;
      const fb=actx.createGain(); fb.gain.value=.34;
      dly.connect(fbFilt); fbFilt.connect(fb); fb.connect(dly);
      const dlyWet=actx.createGain(); dlyWet.gain.value=.2;
      dly.connect(dlyWet); dlyWet.connect(musicGain);
      delaySend=actx.createGain(); delaySend.gain.value=.8; delaySend.connect(dly);
      /* Buffer noise bersama (drum) */
      noiseBuf=actx.createBuffer(1,actx.sampleRate,actx.sampleRate);
      const nd=noiseBuf.getChannelData(0);
      for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
    }catch(err){ actx=null; /* WebAudio tidak tersedia: quiz tetap berjalan tanpa suara */ }
  }
  if(actx && actx.state==="suspended") actx.resume();
}
function sfxOn(){ return $("soundToggle").checked; }
function tone(freq,dur,{type="sine",vol=.25,delay=0,slideTo=null,dest=null}={}){
  if(!actx) return;
  const t = actx.currentTime + delay;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+.015);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(dest||sfxGain);
  o.start(t); o.stop(t+dur+.05);
}
const playClick   = ()=>{ if(sfxOn()){ensureCtx(); tone(650,.08,{type:"triangle",vol:.2});} };
const playCorrect = ()=>{ if(!sfxOn())return; ensureCtx(); [523.25,659.25,783.99].forEach((f,i)=>tone(f,.18,{type:"triangle",vol:.25,delay:i*.07})); };
const playWrong   = ()=>{ if(!sfxOn())return; ensureCtx(); tone(200,.3,{type:"sawtooth",vol:.18,slideTo:110}); tone(140,.3,{type:"square",vol:.1,delay:.02}); };
const playTick    = ()=>{ if(sfxOn()) tone(1200,.05,{type:"square",vol:.07}); };
const playFinish  = ()=>{ if(!sfxOn())return; ensureCtx(); [523.25,659.25,783.99,1046.5,783.99,1046.5].forEach((f,i)=>tone(f,.22,{type:"triangle",vol:.25,delay:i*.11})); };

/* ================= AUDIO: MUSIK LATAR — STEREO MASTER =================
   Instrumental pop orisinal (bukan rekaman/melodi lagu berhak cipta):
   piano + gitar stereo double-track + bass guitar + drum lengkap,
   diproses lewat reverb, delay, dan compressor/limiter (mastering). */
let musicTimer=null, musicStep=0, nextNoteTime=0, noiseBuf=null;
const BPM=84, STEP_DUR=60/BPM/4; /* langkah ke-16 */
const mtof=m=>440*Math.pow(2,(m-69)/12);
/* Progresi pop orisinal: Em - C - G - D */
const CHORDS=[
  {bass:40, tones:[52,55,59,64]},   /* Em */
  {bass:36, tones:[48,52,55,60]},   /* C  */
  {bass:43, tones:[55,59,62,67]},   /* G  */
  {bass:38, tones:[50,54,57,62]}    /* D  */
];
/* Melodi piano utama orisinal, 64 langkah (4 bar) */
const MELODY=[76,null,null,74, 71,null,null,null, 69,null,71,null, 74,null,null,null,
              76,null,null,79, 76,null,74,null, 72,null,74,null, 76,null,null,null,
              74,null,null,71, 74,null,76,null, 79,null,76,null, 74,null,null,null,
              71,null,74,null, 76,null,74,null, 72,null,null,null, null,null,null,null];

function panNode(pan){
  if(actx.createStereoPanner){
    const p=actx.createStereoPanner();
    p.pan.value=Math.max(-1,Math.min(1,pan*stereoWidthVal));
    p.connect(musicBus); return p;
  }
  return musicBus;
}
function pianoNote(midi,t,peak=.18,pan=0,dur=1.0,toDelay=false){
  const f=mtof(midi);
  const g=actx.createGain();
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(peak,t+.01);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  g.connect(panNode(pan));
  if(toDelay) g.connect(delaySend);
  [[1,"sine",1],[2,"triangle",.38],[3,"sine",.14]].forEach(([mult,type,amt])=>{
    const o=actx.createOscillator(), og=actx.createGain();
    o.type=type; o.frequency.value=f*mult; og.gain.value=amt;
    o.connect(og); og.connect(g); o.start(t); o.stop(t+dur+.05);
  });
}
function guitarNote(midi,t,pan,peak,detune,dur=.42){
  const f=mtof(midi);
  const g=actx.createGain();
  g.gain.setValueAtTime(peak,t);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  const flt=actx.createBiquadFilter(); flt.type="lowpass"; flt.frequency.value=2600; flt.Q.value=.6;
  flt.connect(g); g.connect(panNode(pan));
  [["sawtooth",1],["triangle",.6]].forEach(([type,amt])=>{
    const o=actx.createOscillator(), og=actx.createGain();
    o.type=type; o.frequency.value=f; o.detune.value=detune; og.gain.value=amt;
    o.connect(og); og.connect(flt); o.start(t); o.stop(t+dur+.05);
  });
}
function strum(tones,t,pan,peak=.1,up=false){
  const notes=up?[...tones].reverse():tones;
  notes.forEach((m,i)=>guitarNote(m,t+i*.028,pan,peak,pan<0?-7:7));
}
function bassNote(midi,t,dur,peak=.3){
  const f=mtof(midi);
  const g=actx.createGain();
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(peak,t+.015);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  const flt=actx.createBiquadFilter(); flt.type="lowpass"; flt.frequency.value=750;
  flt.connect(g); g.connect(musicBus);
  [["sawtooth",.55],["sine",1]].forEach(([type,amt])=>{
    const o=actx.createOscillator(), og=actx.createGain();
    o.type=type; o.frequency.value=f; og.gain.value=amt;
    o.connect(og); og.connect(flt); o.start(t); o.stop(t+dur+.05);
  });
}
function kick(t){
  const o=actx.createOscillator(), g=actx.createGain();
  o.type="sine"; o.frequency.setValueAtTime(150,t);
  o.frequency.exponentialRampToValueAtTime(44,t+.12);
  g.gain.setValueAtTime(.9,t); g.gain.exponentialRampToValueAtTime(.0001,t+.2);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t+.22);
}
function noiseSrc(t,dur){
  const s=actx.createBufferSource(); s.buffer=noiseBuf;
  s.start(t,Math.random()*.2); s.stop(t+dur+.02); return s;
}
function snare(t){
  const f=actx.createBiquadFilter(); f.type="bandpass"; f.frequency.value=1800; f.Q.value=.8;
  const g=actx.createGain(); g.gain.setValueAtTime(.5,t); g.gain.exponentialRampToValueAtTime(.0001,t+.16);
  noiseSrc(t,.18).connect(f); f.connect(g); g.connect(musicBus);
  const o=actx.createOscillator(), og=actx.createGain();
  o.type="triangle"; o.frequency.value=190;
  og.gain.setValueAtTime(.25,t); og.gain.exponentialRampToValueAtTime(.0001,t+.08);
  o.connect(og); og.connect(musicBus); o.start(t); o.stop(t+.1);
}
function hihat(t,open=false,peak=.12,pan=.35){
  const f=actx.createBiquadFilter(); f.type="highpass"; f.frequency.value=7500;
  const g=actx.createGain(); const d=open?.3:.05;
  g.gain.setValueAtTime(peak,t); g.gain.exponentialRampToValueAtTime(.0001,t+d);
  noiseSrc(t,d+.02).connect(f); f.connect(g); g.connect(panNode(pan));
}
function crash(t){
  const f=actx.createBiquadFilter(); f.type="highpass"; f.frequency.value=5000;
  const g=actx.createGain(); g.gain.setValueAtTime(.16,t); g.gain.exponentialRampToValueAtTime(.0001,t+1.1);
  noiseSrc(t,1.15).connect(f); f.connect(g); g.connect(panNode(-.3));
}
function padChord(tones,t,dur){
  tones.forEach((m,i)=>{
    const pan=(-.7)+(i*(1.4/Math.max(1,tones.length-1)));
    const g=actx.createGain();
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(.032,t+.5);
    g.gain.setValueAtTime(.032,t+dur-.4);
    g.gain.linearRampToValueAtTime(.0001,t+dur);
    g.connect(panNode(pan));
    [-6,6].forEach(det=>{
      const o=actx.createOscillator(), og=actx.createGain();
      o.type="sine"; o.frequency.value=mtof(m+12); o.detune.value=det; og.gain.value=.5;
      o.connect(og); og.connect(g); o.start(t); o.stop(t+dur+.05);
    });
  });
}
function scheduleStep(step,t){
  const s=step%64, bar=Math.floor(s/16)%4, st=s%16;
  const chord=CHORDS[bar];
  /* ---- Drum lengkap ---- */
  if(st===0||st===8||st===10) kick(t);
  if(st===4||st===12) snare(t);
  if(st%2===0) hihat(t,false,st%4===2?.15:.08,.35);
  if(st===14) hihat(t,true,.09,.35);
  if(s===0) crash(t);
  /* ---- Bass guitar ---- */
  if(st===0)  bassNote(chord.bass,t,STEP_DUR*7,.34);
  if(st===8)  bassNote(chord.bass,t,STEP_DUR*3,.30);
  if(st===11) bassNote(chord.bass+7,t,STEP_DUR*2,.26);
  if(st===14) bassNote(chord.bass+12,t,STEP_DUR*2,.24);
  /* ---- Piano: stab + arpeggio ---- */
  if(st===0)  chord.tones.forEach((m,i)=>pianoNote(m,t+i*.012,.10,i%2?.25:-.25,.95));
  if(st===8)  chord.tones.forEach((m,i)=>pianoNote(m,t+i*.012,.08,i%2?-.25:.25,.9));
  if(st===4)  pianoNote(chord.tones[2]+12,t,.12,.2,.7);
  if(st===12) pianoNote(chord.tones[1]+12,t,.10,-.2,.7);
  /* ---- Gitar ritme stereo double-track ---- */
  if(st===0){ strum(chord.tones,t,-.6,.105); strum(chord.tones,t+.015,.6,.105); }
  if(st===8){ strum(chord.tones,t,-.6,.09);  strum(chord.tones,t+.015,.6,.09); }
  if(st===10){ strum(chord.tones,t,-.5,.055,true); strum(chord.tones,t+.015,.5,.055,true); }
  if(st===14){ strum(chord.tones,t,-.55,.07,true); strum(chord.tones,t+.015,.55,.07,true); }
  /* ---- Pad + melodi piano utama ---- */
  if(st===0) padChord(chord.tones,t,STEP_DUR*16);
  const mel=MELODY[s];
  if(mel) pianoNote(mel,t,.20,.08,.9,true);
}
function scheduler(){
  if(!actx) return;
  const now=actx.currentTime;
  /* Tab lama di-background: jangan jadwalkan semua nada tertinggal sekaligus (ledakan suara) */
  if(nextNoteTime < now-.05) nextNoteTime=now+.05;
  while(nextNoteTime < now+.16){
    scheduleStep(musicStep,nextNoteTime);
    nextNoteTime+=STEP_DUR; musicStep++;
  }
}
function startMusic(){
  ensureCtx();
  if(!actx || musicTimer) return;
  if(musicBus){ /* pulihkan gain setelah stop sebelumnya */
    musicBus.gain.cancelScheduledValues(actx.currentTime);
    musicBus.gain.setTargetAtTime(.9,actx.currentTime,.03);
  }
  musicStep=0; nextNoteTime=actx.currentTime+.08;
  musicTimer=setInterval(scheduler,25);
}
function stopMusic(){
  if(musicTimer){ clearInterval(musicTimer); musicTimer=null; }
  /* Redam bus cepat agar nada yang sudah terjadwal (<0,16 dtk) tidak berbunyi setelah OFF;
     gaung reverb/delay tetap hilang alami. */
  if(musicBus && actx) musicBus.gain.setTargetAtTime(0,actx.currentTime,.03);
}
function syncMusicBtns(){
  const on = $("musicToggle").checked;
  $("quizMusicBtn").textContent = on ? "🎵" : "🔇";
  $("quizMusicBtn").classList.toggle("off",!on);
  const sOn = $("soundToggle").checked;
  $("quizSoundBtn").textContent = sOn ? "🔊" : "🔇";
  $("quizSoundBtn").classList.toggle("off",!sOn);
}
