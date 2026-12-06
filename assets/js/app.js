/* =========================================================================
   APP LOGIC — Quiz Futsal dan Latihan
   Alur: home -> quiz -> hasil. Mengatur setting, timer, skor, streak,
   pembahasan, dan rekap jawaban.
   ========================================================================= */
/* ================= UTIL ================= */
const $ = id => document.getElementById(id);
const shuffle = arr => { const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const diffLabel = d => d===1 ? "★☆☆ Mudah" : d===2 ? "★★☆ Sedang" : "★★★ Sulit";

/* ================= STATE ================= */
let selectedDiff="medium";
let S=null;

function getSettings(){
  const custom = selectedDiff==="custom";
  let levels;
  if(selectedDiff==="easy") levels=[1];
  else if(selectedDiff==="medium") levels=[2];
  else if(selectedDiff==="hard") levels=[3];
  else if(selectedDiff==="mixed") levels=[1,2,3];
  else {
    levels=[...document.querySelectorAll(".lvl-check:checked")].map(c=>+c.value);
    if(!levels.length) levels=[1,2,3];
  }
  /* Sanitasi: nilai apa pun dari DOM dianggap tidak tepercaya sampai lolos whitelist/clamp */
  const KNOWN_CATS=["Peraturan","Teknik Dasar","Latihan & Fisik","Strategi & Posisi"];
  const cats = (custom ? [...document.querySelectorAll("#catChips .chip.on")].map(c=>c.dataset.cat) : []).filter(c=>KNOWN_CATS.includes(c));
  const safeLevels = levels.filter(v=>[1,2,3].includes(v));
  if(!safeLevels.length) safeLevels.push(1,2,3);
  const count = Math.min(20, Math.max(5, parseInt($("qCount").value,10) || 10));
  const timeRaw = parseInt(custom ? $("timeSelectCustom").value : $("timeSelect").value, 10);
  const time = [0,10,15,20,30,45].includes(timeRaw) ? timeRaw : 20;
  const modeRaw = custom ? $("modeSelect").value : $("modeSelectPreset").value;
  const mode = modeRaw==="ujian" ? "ujian" : "latihan";
  return { levels:safeLevels, cats, count, time, mode };
}

const KNOWN_QUESTION_CATS=["Peraturan","Teknik Dasar","Latihan & Fisik","Strategi & Posisi"];
function isValidQ(q){
  return !!q && KNOWN_QUESTION_CATS.includes(q.cat) && [1,2,3].includes(q.diff) &&
    typeof q.exp==="string" && q.exp.trim().length>0 && typeof q.q==="string" && q.q.trim().length>0 &&
    Array.isArray(q.opts) && q.opts.length===4 &&
    q.opts.every(o=>typeof o==="string" && o.trim().length>0) &&
    new Set(q.opts.map(o=>o.trim())).size===4 &&
    Number.isInteger(q.ans) && q.ans>=0 && q.ans<4;
}
function buildQuestions(set){
  let pool = BANK.filter(q =>
    isValidQ(q) &&
    set.levels.includes(q.diff) &&
    (set.cats.length===0 || set.cats.includes(q.cat))
  );
  const available = pool.length;
  pool = shuffle(pool);
  /* Dibatasi sesuai filter — tidak dicampur soal dari luar pilihan pengguna */
  const picked = pool.slice(0,set.count);
  const list = picked.map(q=>{
    const correctText=q.opts[q.ans];
    const opts=shuffle(q.opts);
    return {cat:q.cat,diff:q.diff,q:q.q,opts,correctIdx:opts.indexOf(correctText),correctText,exp:q.exp};
  });
  return {list, available};
}

/* ================= QUIZ FLOW ================= */
let toastTimer=null;
function showToast(msg){
  const t=$("toast"); if(!t) return;
  t.textContent=msg;
  t.classList.add("show");
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove("show"),3600);
}
function startQuiz(){
  ensureCtx();
  if($("musicToggle").checked) startMusic();
  const set=getSettings();
  const built=buildQuestions(set);
  const qs=built.list;
  if(!qs.length){ showToast("Tidak ada soal valid untuk pilihan ini. Ubah level atau kategori."); return; }
  stopTimer();
  S={qs,idx:0,score:0,streak:0,bestStreak:0,answers:[],locked:false,timer:null,timeLeft:0,timeTotal:set.time,mode:set.mode,startAt:Date.now(),lastTickSec:-1,deadline:0};
  if(built.available < set.count){
    showToast(`Soal untuk pilihan ini tersedia ${built.available} soal — quiz dimulai dengan ${qs.length} soal.`);
  }
  $("homeScreen").classList.add("hidden");
  $("resultScreen").classList.add("hidden");
  $("quizScreen").classList.remove("hidden");
  $("qTotal").textContent=qs.length;
  window.scrollTo({top:0,behavior:"smooth"});
  renderQuestion();
}

function renderQuestion(){
  const q=S.qs[S.idx];
  S.locked=false;
  $("qNow").textContent=S.idx+1;
  $("scoreVal").textContent=S.mode==="ujian" ? "—" : S.score;
  $("streakVal").textContent=S.mode==="ujian" ? "—" : S.streak;
  $("progressFill").style.width=((S.idx)/S.qs.length*100)+"%";
  $("qCat").textContent = q.cat==="Peraturan"?"📜 Peraturan":q.cat==="Teknik Dasar"?"⚽ Teknik Dasar":q.cat==="Latihan & Fisik"?"🏃 Latihan & Fisik":"🧠 Strategi & Posisi";
  $("qDiff").textContent=diffLabel(q.diff);
  $("qText").textContent=q.q;

  const box=$("answers"); box.replaceChildren();
  const letters=["A","B","C","D"];
  q.opts.forEach((opt,i)=>{
    const b=document.createElement("button");
    b.type="button";
    b.className="ans-btn";
    const letterEl=document.createElement("span");
    letterEl.className="letter";
    letterEl.textContent=letters[i];
    const optEl=document.createElement("span");
    optEl.textContent=opt; /* teks soal selalu dirender sebagai teks, tidak pernah HTML */
    b.append(letterEl,optEl);
    b.onclick=()=>selectAnswer(i);
    box.appendChild(b);
  });

  const eb=$("explainBox"); eb.className="explain"; eb.replaceChildren();
  $("nextBtn").className="btn-next";
  $("nextBtn").textContent = S.idx===S.qs.length-1 ? "🏁 Lihat Hasil Akhir" : "Soal Berikutnya ➜";

  startTimerForQuestion();
}

function startTimerForQuestion(){
  stopTimer();
  const hasTime=S.timeTotal>0;
  $("timerTrack").style.display = hasTime?"block":"none";
  $("qTime").style.display = hasTime?"":"none";
  if(!hasTime){ S.deadline=0; return; }
  S.timeLeft=S.timeTotal; S.lastTickSec=-1;
  /* Deadline absolut: tetap akurat walau tab di-background dan interval di-throttle browser */
  S.deadline=Date.now()+S.timeTotal*1000;
  updateTimerUI();
  S.timer=setInterval(()=>{
    S.timeLeft=Math.max(0,(S.deadline-Date.now())/1000);
    updateTimerUI();
    const sec=Math.ceil(S.timeLeft);
    if(sec<=5 && sec>=1 && sec!==S.lastTickSec){ S.lastTickSec=sec; playTick(); }
    if(S.timeLeft<=0){ stopTimer(); onTimeout(); }
  },100);
}
function updateTimerUI(){
  const pct=S.timeTotal? (S.timeLeft/S.timeTotal*100):0;
  const f=$("timerFill");
  f.style.width=pct+"%";
  f.classList.toggle("danger",S.timeLeft<=5);
  $("qTime").textContent=`⏱️ ${Math.ceil(S.timeLeft)}s`;
}
function stopTimer(){ if(S && S.timer){clearInterval(S.timer); S.timer=null;} }

function markButtons(chosen, reveal=true){
  const q=S.qs[S.idx];
  [...$("answers").children].forEach((b,i)=>{
    b.disabled=true;
    if(!reveal){ if(i===chosen) b.classList.add("selected"); else b.classList.add("dim"); }
    else if(i===chosen && chosen===q.correctIdx) b.classList.add("correct");
    else if(reveal && i===q.correctIdx) b.classList.add("correct");
    else if(i===chosen) b.classList.add("wrong");
    else b.classList.add("dim");
  });
}

function showExplain(good,title,extra="",showExp=true){
  const eb=$("explainBox");
  eb.className="explain show "+(good?"good":"bad");
  const q=S.qs[S.idx];
  const titleEl=document.createElement("b");
  titleEl.className="title";
  titleEl.textContent=title;
  const bodyEl=document.createElement("span");
  bodyEl.textContent = showExp ? ((extra?extra+" ":"")+q.exp) : extra;
  eb.replaceChildren(titleEl,bodyEl);
}

function selectAnswer(i){
  if(!S || S.locked || !Number.isInteger(i) || i<0 || i>=S.qs[S.idx].opts.length) return;
  if(S.timeTotal>0 && S.deadline && Date.now()>=S.deadline){
    S.timeLeft=0; updateTimerUI(); stopTimer(); onTimeout(); return;
  }
  S.locked=true; stopTimer();
  if(S.timeTotal>0 && S.deadline) S.timeLeft=Math.max(0,(S.deadline-Date.now())/1000);
  const q=S.qs[S.idx];
  const correct = i===q.correctIdx;
  let pts=0;
  if(correct){
    S.streak++; S.bestStreak=Math.max(S.bestStreak,S.streak);
    const timeBonus = S.timeTotal>0 ? Math.round((S.timeLeft/S.timeTotal)*50) : 25;
    const streakBonus = Math.min((S.streak-1)*10,50);
    pts = 100+timeBonus+streakBonus;
    S.score+=pts;
    if(S.mode==="latihan") playCorrect();
  }else{
    S.streak=0; if(S.mode==="latihan") playWrong();
  }
  $("scoreVal").textContent=S.mode==="ujian" ? "—" : S.score;
  $("streakVal").textContent=S.mode==="ujian" ? "—" : S.streak;
  markButtons(i, S.mode==="latihan");
  S.answers.push({q:q.q,chosen:i>=0?q.opts[i]:"—",correctText:q.correctText,isCorrect:correct,exp:q.exp,timeout:false,pts});
  if(S.mode==="latihan"){
    showExplain(correct,
      correct?`✅ Benar! +${pts} poin`:`❌ Kurang tepat. Jawaban benar: ${q.correctText}`,
      correct?"Kerja bagus!":"");
  }else{
    /* Mode ujian: tanpa pembahasan, jawaban benar tidak dibuka sampai akhir */
    showExplain(true, "Jawaban tersimpan.", "Hasil dan pembahasan ditampilkan di akhir quiz.", false);
  }
  $("nextBtn").classList.add("show");
  $("progressFill").style.width=(((S.idx+1)/S.qs.length)*100)+"%";
}

function onTimeout(){
  if(S.locked) return;
  S.locked=true;
  S.streak=0; $("streakVal").textContent=S.mode==="ujian" ? "—" : 0;
  if(S.mode==="latihan") playWrong();
  const q=S.qs[S.idx];
  markButtons(-1, S.mode==="latihan");
  S.answers.push({q:q.q,chosen:"⏰ Waktu habis",correctText:q.correctText,isCorrect:false,exp:q.exp,timeout:true,pts:0});
  if(S.mode==="latihan"){
    showExplain(false,`⏰ Waktu habis! Jawaban benar: ${q.correctText}`);
  }else{
    showExplain(false,"⏰ Waktu habis!","Pembahasan akan ditampilkan di akhir quiz.",false);
  }
  $("nextBtn").classList.add("show");
  $("progressFill").style.width=(((S.idx+1)/S.qs.length)*100)+"%";
}

function finishQuiz(){
  stopTimer();
  playFinish();
  const total=S.qs.length;
  const correctCount=S.answers.filter(a=>a.isCorrect).length;
  const acc=Math.round(correctCount/total*100);
  const secs=Math.round((Date.now()-S.startAt)/1000);
  let grade,sub,emoji;
  if(acc>=90){grade="🏆 MVP Futsal!";sub="Luar biasa! Kamu menguasai peraturan, teknik, dan latihan futsal seperti pemain pro.";emoji="🏆";}
  else if(acc>=70){grade="🔥 Pemain Inti!";sub="Hebat! Tinggal poles sedikit lagi, kamu siap jadi kapten di lapangan.";emoji="🔥";}
  else if(acc>=50){grade="⚽ Pemain Cadangan Berbakat";sub="Cukup baik! Terus berlatih dan pelajari pembahasannya, levelmu pasti naik.";emoji="⚽";}
  else{grade="🌱 Pemain Pemula";sub="Tidak apa-apa, semua pemain hebat mulai dari nol. Ayo coba mode Mudah lalu naikkan levelnya!";emoji="🌱";}

  $("gradeTitle").textContent=grade;
  $("gradeSub").textContent=sub+` Waktu bermain: ${secs} detik.`;
  $("trophyEmoji").textContent=emoji;
  $("rScore").textContent=S.score;
  $("rCorrect").textContent=`${correctCount}/${total}`;
  $("rAcc").textContent=acc+"%";
  $("rStreak").textContent=S.bestStreak;

  const list=$("reviewList"); list.replaceChildren();
  S.answers.forEach((a,i)=>{
    const d=document.createElement("div");
    d.className="review-item";
    const rq=document.createElement("div");
    rq.className="rq";
    rq.textContent=`${i+1}. ${a.q}`;
    const statusLine=document.createElement("div");
    const statusEl=document.createElement("span");
    if(a.timeout){ statusEl.className="no"; statusEl.textContent="⏰ Waktu habis"; }
    else if(a.isCorrect){ statusEl.className="ok"; statusEl.textContent=`✅ Benar (+${a.pts} poin)`; }
    else { statusEl.className="no"; statusEl.textContent="❌ Salah"; }
    const correctEl=document.createElement("b");
    correctEl.textContent=a.correctText;
    statusLine.append(statusEl, document.createTextNode(" • Jawaban benar: "), correctEl);
    d.appendChild(rq);
    d.appendChild(statusLine);
    if(!a.isCorrect && !a.timeout){
      const extra=document.createElement("div");
      const chosenEl=document.createElement("span");
      chosenEl.className="no";
      chosenEl.textContent=a.chosen;
      extra.append(document.createTextNode("Jawabanmu: "), chosenEl);
      d.appendChild(extra);
    }
    const expEl=document.createElement("div");
    expEl.className="rexp";
    expEl.textContent="💡 "+a.exp;
    d.appendChild(expEl);
    list.appendChild(d);
  });

  $("quizScreen").classList.add("hidden");
  $("resultScreen").classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"});
}

/* ================= EVENT WIRING ================= */
$("diffGrid").addEventListener("click",e=>{
  const card=e.target.closest(".diff-card"); if(!card) return;
  playClick();
  document.querySelectorAll(".diff-card").forEach(c=>c.classList.remove("active"));
  card.classList.add("active");
  selectedDiff=card.dataset.diff;
  const isCustom = selectedDiff==="custom";
  $("customPanel").classList.toggle("hidden",!isCustom);
  /* sinkronkan waktu & mode antara panel preset dan panel kustom */
  const presetTime={easy:"30",medium:"20",hard:"15",mixed:"20"};
  if(presetTime[selectedDiff]) $("timeSelect").value=presetTime[selectedDiff];
  $("timeSelectCustom").value=$("timeSelect").value;
  $("modeSelect").value=$("modeSelectPreset").value;
});

$("catChips").addEventListener("click",e=>{
  const chip=e.target.closest(".chip"); if(!chip) return;
  playClick();
  chip.classList.toggle("on");
});

$("qCount").addEventListener("input",e=>{ $("qCountVal").textContent=e.target.value; });

/* Cerminan dua arah: ubah di panel preset langsung mengubah panel kustom, dan sebaliknya */
$("timeSelect").addEventListener("change",e=>{ $("timeSelectCustom").value=e.target.value; });
$("timeSelectCustom").addEventListener("change",e=>{ $("timeSelect").value=e.target.value; });
$("modeSelectPreset").addEventListener("change",e=>{ $("modeSelect").value=e.target.value; });
$("modeSelect").addEventListener("change",e=>{ $("modeSelectPreset").value=e.target.value; });

$("musicVol").addEventListener("input",e=>{
  $("musicVolVal").textContent=e.target.value+"%";
  if(musicGain) musicGain.gain.value=e.target.value/100;
});

$("musicToggle").addEventListener("change",e=>{
  syncMusicBtns();
  if(e.target.checked){ startMusic(); } else stopMusic();
});
$("soundToggle").addEventListener("change",()=>{ syncMusicBtns(); if(sfxOn()) playClick(); });

$("stereoWidth").addEventListener("input",e=>{
  $("stereoWidthVal").textContent=e.target.value+"%";
  stereoWidthVal=e.target.value/100;
});

$("testSoundBtn").addEventListener("click",()=>{
  ensureCtx();
  /* Hormati toggle pengguna: musik hanya berbunyi bila memang diaktifkan */
  if($("musicToggle").checked) startMusic();
  syncMusicBtns();
  if(sfxOn()){ playClick(); setTimeout(playCorrect,180); }
  else if(!$("musicToggle").checked) showToast("Nyalakan Efek Suara 🔊 atau Musik Latar 🎵 dulu ya!");
});

$("quizMusicBtn").addEventListener("click",()=>{
  $("musicToggle").checked=!$("musicToggle").checked;
  syncMusicBtns();
  if($("musicToggle").checked) startMusic(); else stopMusic();
});
$("quizSoundBtn").addEventListener("click",()=>{
  $("soundToggle").checked=!$("soundToggle").checked;
  syncMusicBtns(); if(sfxOn()) playClick();
});

$("startBtn").addEventListener("click",()=>{ playClick(); startQuiz(); });
$("retryBtn").addEventListener("click",()=>{ playClick(); startQuiz(); });
function goHome(){
  stopTimer();
  $("resultScreen").classList.add("hidden");
  $("quizScreen").classList.add("hidden");
  $("homeScreen").classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"});
}
$("homeBtn").addEventListener("click",()=>{ playClick(); goHome(); });
$("quitBtn").addEventListener("click",()=>{ playClick(); goHome(); });
$("nextBtn").addEventListener("click",()=>{
  playClick();
  if(!S || !S.locked) return;
  if(S.idx < S.qs.length-1){ S.idx++; renderQuestion(); }
  else finishQuiz();
});

syncMusicBtns();
