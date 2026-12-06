const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');

function setup(){
  let now=100000;
  const elements={};
  function element(id=''){
    const classes=new Set();
    return {id, value:'', checked:false, textContent:'', style:{}, dataset:{}, children:[],
      className:'', classList:{add:(c)=>classes.add(c),remove:(c)=>classes.delete(c),toggle:(c,on)=>{if(on===undefined) on=!classes.has(c); on?classes.add(c):classes.delete(c);},contains:(c)=>classes.has(c)},
      addEventListener(){}, append(...items){this.children.push(...items);}, appendChild(item){this.children.push(item);}, replaceChildren(...items){this.children=[...items];}};
  }
  const document={hidden:false, getElementById(id){return elements[id] ||= element(id);}, createElement(){return element();}, createTextNode(text){return {textContent:text};}, querySelectorAll(){return [];}, addEventListener(){}};
  Object.assign(document.getElementById('qCount'),{value:'5'});
  Object.assign(document.getElementById('timeSelect'),{value:'20'});
  Object.assign(document.getElementById('modeSelectPreset'),{value:'latihan'});
  Object.assign(document.getElementById('musicVol'),{value:'65'});
  const FakeDate=class extends Date {static now(){return now;}};
  const ctx=vm.createContext({document,window:{scrollTo(){}},Date:FakeDate,Math,console,setInterval(){return 1;},clearInterval(){},setTimeout(){return 1;},clearTimeout(){}});
  for(const file of ['assets/js/bank.js','assets/js/audio.js','assets/js/app.js']) vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
  return {ctx, elements, advance(ms){now+=ms;}, run(code){return vm.runInContext(code,ctx);}};
}

test('deadline yang lewat mencatat waktu habis, bukan jawaban benar',()=>{
  const app=setup(); app.run('startQuiz()'); app.advance(20000);
  app.run('selectAnswer(S.qs[0].correctIdx)');
  assert.equal(app.run('S.answers[0].timeout'),true);
  assert.equal(app.run('S.score'),0);
});

test('mode ujian menyembunyikan umpan balik dan skor sampai akhir',()=>{
  const app=setup(); app.elements.modeSelectPreset.value='ujian'; app.run('startQuiz(); selectAnswer(S.qs[0].correctIdx)');
  assert.equal(app.elements.scoreVal.textContent,'—');
  assert.equal(app.elements.streakVal.textContent,'—');
  assert.equal(app.elements.explainBox.children[0].textContent,'Jawaban tersimpan.');
  assert.ok(app.elements.answers.children.every(b=>!b.classList.contains('correct') && !b.classList.contains('wrong')));
});

test('filter kosong tidak memakai soal dari luar pilihan',()=>{
  const app=setup();
  assert.equal(app.run('buildQuestions({levels:[1],cats:["tidak ada"],count:5}).list.length'),0);
  assert.equal(app.run('isValidQ({cat:"Peraturan",diff:1,q:"Q",opts:["a","a","b","c"],ans:0,exp:"x"})'),false);
  assert.equal(app.run('BANK.filter(isValidQ).length'),36);
});

test('hash CSP standalone cocok dan script terpisah tetap sinkron',()=>{
  const html=fs.readFileSync('quiz-futsal-dan-latihan.html','utf8');
  const script=html.split('<script>')[1].split('</script>')[0];
  const hash=crypto.createHash('sha256').update(script).digest('base64');
  assert.ok(html.includes(`'sha256-${hash}'`));
  const app=fs.readFileSync('assets/js/app.js','utf8');
  assert.ok(script.includes(app.slice(app.indexOf('/* ================= STATE ================= */'))));
  assert.ok(script.includes(fs.readFileSync('assets/js/audio.js','utf8')));
});

test('alur latihan: jawaban ganda diabaikan dan hasil dapat ditampilkan',()=>{
  const app=setup(); app.run('startQuiz()');
  app.run('selectAnswer(S.qs[0].correctIdx); selectAnswer(S.qs[0].correctIdx)');
  assert.equal(app.run('S.answers.length'),1);
  for(let i=1;i<5;i++) app.run('S.idx++; renderQuestion(); selectAnswer(S.qs[S.idx].correctIdx)');
  app.run('finishQuiz()');
  assert.equal(app.elements.rCorrect.textContent,'5/5');
  assert.equal(app.elements.rAcc.textContent,'100%');
  assert.equal(app.elements.reviewList.children.length,5);
});
