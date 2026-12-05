/* Audio ringan berbasis Web Audio. Tidak membutuhkan unduhan aset. */
let actx=null, sfxGain=null, musicGain=null, musicBus=null;
let stereoWidthVal=.8, musicTimer=null, musicStep=0, nextNoteTime=0;
function ensureCtx(){
  if(!actx){
    try{
      actx=new (window.AudioContext||window.webkitAudioContext)();
      sfxGain=actx.createGain(); sfxGain.gain.value=.65; sfxGain.connect(actx.destination);
      musicGain=actx.createGain(); musicGain.gain.value=Number($("musicVol").value)/100;
      musicBus=actx.createGain(); musicBus.connect(musicGain); musicGain.connect(actx.destination);
    }catch(err){ actx=null; return; }
  }
  if(actx.state==="suspended") actx.resume().catch(()=>{});
}
function sfxOn(){ return $("soundToggle").checked; }
function tone(freq,dur,{type="sine",vol=.15,delay=0,slideTo=null,dest=null,pan=0}={}){
  if(!actx) return;
  const t=actx.currentTime+delay, o=actx.createOscillator(), g=actx.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+.02);
  g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);
  if(pan && actx.createStereoPanner){
    const p=actx.createStereoPanner(); p.pan.value=pan*stereoWidthVal;
    g.connect(p); p.connect(dest||sfxGain);
  }else g.connect(dest||sfxGain);
  o.start(t); o.stop(t+dur+.01);
}
const playClick=()=>{ if(sfxOn()){ensureCtx(); tone(600,.09,{vol:.12});} };
const playCorrect=()=>{ if(!sfxOn())return; ensureCtx(); [523.25,659.25,783.99].forEach((f,i)=>tone(f,.2,{vol:.15,delay:i*.09})); };
const playWrong=()=>{ if(!sfxOn())return; ensureCtx(); tone(330,.25,{vol:.13,slideTo:220}); };
const playTick=()=>{ if(sfxOn() && actx) tone(880,.06,{vol:.05}); };
const playFinish=()=>{ if(!sfxOn())return; ensureCtx(); [523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,.24,{vol:.14,delay:i*.12})); };

/* Aransemen sederhana: satu melodi dan satu nada bass, tanpa convolution atau loop efek. */
const NOTES=[64,67,71,67, 60,64,67,64, 59,62,67,62, 62,66,69,66];
const BASS=[40,36,43,38], STEP_DUR=60/84/2;
const mtof=m=>440*Math.pow(2,(m-69)/12);
function scheduler(){
  if(!actx || document.hidden) return;
  const now=actx.currentTime;
  if(nextNoteTime<now-.05) nextNoteTime=now+.05;
  while(nextNoteTime<now+.15){
    const step=musicStep%16, delay=Math.max(0,nextNoteTime-now);
    tone(mtof(NOTES[step]),.32,{type:"sine",vol:.12,delay,dest:musicBus,pan:step%2?.35:-.35});
    if(step%4===0) tone(mtof(BASS[step/4]),.8,{vol:.12,delay,dest:musicBus});
    nextNoteTime+=STEP_DUR; musicStep++;
  }
}
function startMusic(){
  if(document.hidden || musicTimer) return;
  ensureCtx(); if(!actx) return;
  musicBus.gain.cancelScheduledValues(actx.currentTime);
  musicBus.gain.setTargetAtTime(1,actx.currentTime,.03);
  musicStep=0; nextNoteTime=actx.currentTime+.05;
  scheduler(); musicTimer=setInterval(scheduler,100);
}
function stopMusic(){
  if(musicTimer){clearInterval(musicTimer); musicTimer=null;}
  if(musicBus && actx) musicBus.gain.setTargetAtTime(0,actx.currentTime,.03);
}
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) stopMusic();
  else if($("musicToggle").checked) startMusic();
});
function syncMusicBtns(){
  const on=$("musicToggle").checked;
  $("quizMusicBtn").textContent=on?"🎵":"🔇";
  $("quizMusicBtn").classList.toggle("off",!on);
  const sOn=$("soundToggle").checked;
  $("quizSoundBtn").textContent=sOn?"🔊":"🔇";
  $("quizSoundBtn").classList.toggle("off",!sOn);
}
