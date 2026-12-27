const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../apps/arithmetic/arithmetic.js'), 'utf8');
// Core executes independently of the UI and persistence adapter.
const context = vm.createContext({window:{}, console, setTimeout, clearTimeout});
vm.runInContext(source.split('/* Local-only repository adapter.')[0]+'\nthis.Core=Core;',context);
const C=context.Core;
let seed=12345; const rng=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
const expected=[15,15,30,25,50,25,25,50,18,100,200];
for (const [index,L] of C.LEVELS.entries()) {
  const cfg=C.levelConfig(L.id), dom=C.domain(L.id,cfg), deal=C.makeDealer(L.id,cfg,rng), seen=new Set(); let last;
  assert.equal(dom.length,expected[index]);
  for(let i=0;i<dom.length*2;i++) { const q=deal(); assert.notEqual(q.expression_id,last);last=q.expression_id;assert.equal(new Set(q.choices).size,3);assert(q.choices.includes(q.correct_answer));if(i<dom.length)seen.add(q.expression_id);if(L.counting)assert(q.layout.groups.every(g=>g.quantity>=1&&g.quantity<=L.max&&g.quantity===g.points.length)); }
  assert.equal(seen.size,dom.length);
  let t=0,jobs=[]; const s=C.createSession({levelId:L.id,config:cfg,targetMs:1000,classification:'official_practice',now:()=>t,epoch:()=>1700000000000,rng,schedule:(f,ms)=>jobs.push([f,t+ms]),cancel:()=>{},id:'synthetic-'+L.id});
  s.start();s.activate();t=100;s.answer(s.question.choices.find(x=>x!==s.question.correct_answer));assert.equal(s.state,'incorrect_feedback');assert.equal(s.answer(s.question.correct_answer),false);
  let job=jobs.shift();t=job[1];job[0]();assert.equal(s.state,'question_active');t=1200;s.answer(s.question.correct_answer);job=jobs.shift();t=job[1];job[0]();assert.equal(s.state,'finished');assert.equal(s.record.questions_completed,1);assert.equal(C.validate(s.record).length,0,C.validate(s.record).join('; '));
  assert.equal(C.planImport(JSON.stringify(s.record),new Map()).fresh.length,1);assert.equal(C.planImport(JSON.stringify(s.record),new Map([[s.record.session_id,s.record]])).duplicates.length,1);
  assert.equal(C.summarise(C.flatten([s.record])).accuracy,0);
}
// iOS 12 Safari drops declarations that use color-mix(), and modern WebKit would not reveal it.
for(const f of ['apps/arithmetic/arithmetic.js','apps/arithmetic/arithmetic.css','apps/diagnostics/diagnostics.js','apps/diagnostics/diagnostics.css','shared/css/base.css'])assert(!/color-mix\(\s*in\b/.test(fs.readFileSync(path.join(__dirname,'..',f),'utf8')),f+' uses color-mix()');
console.log('PASS all eleven curriculum domains, deck coverage, retries, timer, record validation and duplicates');
module.exports = async function arithmetic(page,capture) {
  const loc=s=>page.locator(s), act=(a,v)=>loc('[data-act="'+a+'"]'+(v?'[data-v="'+v+'"]':'')), tap=async(a,v)=>loc('[data-act="'+a+'"]'+(v?'[data-v="'+v+'"]':'')+':visible').first().click();
  const enabled=()=>loc('#ans button:enabled').first().waitFor();
  const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ipad-mini:v2:arithmetic:draft')));
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ipad-mini:v2:arithmetic:sessions'))||[]);
  const question=async()=>{const d=await draft();return d.questions[d.questions.length-1];};
  const fits=async()=>{await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--viewport-height')===window.innerHeight+'px');for(const x of await loc('#ans button').all()){const b=await x.boundingBox();const v=page.viewportSize();assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1,'answer fits');} const e=await loc('#eq').boundingBox(), a=await loc('#ans').boundingBox();assert(e.x+e.width<=a.x+1,'equation and answers do not overlap');};
  await page.getByRole('link',{name:/Arithmetic Practice/}).click();await loc('#who button').first().waitFor();assert.deepEqual(await loc('#who button').allTextContents(),['Learner 1','Learner 2']);
  for(const size of [{width:768,height:954},{width:1024,height:698}]){await page.setViewportSize(size);for(const b of await loc('#who button').all()){const box=await b.boundingBox();assert(box&&box.height>=44&&box.y+box.height<=size.height);} await capture(page,'arithmetic-start-'+size.width);}
  await tap('parent'); await tap('tab','settings');await loc('#name-learner1').fill('Sample <one>');await loc('#name-learner1').press('Tab');await tap('who');assert.equal(await loc('#who button').first().innerText(),'Sample <one>');
  await tap('player','learner1');await loc('#go').tap();await enabled();
  for(const size of [{width:768,height:954},{width:1024,height:698}]){await page.setViewportSize(size);await fits();await capture(page,'arithmetic-play-'+size.width);const q=await question();const wrong=q.choices.findIndex(x=>x!==q.correct_answer);await loc('#ans button').nth(wrong).tap();await loc('#card.bad').waitFor();await enabled();assert.equal((await question()).expression_id,q.expression_id);await loc('#ans button').nth(q.choices.indexOf(q.correct_answer)).tap();await loc('#card.good').waitFor();await enabled();}
  await loc('#stop').tap();await loc('#stop').tap();await loc('#done').waitFor();await tap('review-last');await loc('#snotes').fill('Synthetic review note');await loc('#snotes').press('Tab');await tap('reviewed');let recs=await saved();assert.equal(recs.length,1);assert.equal(recs[0].questions_completed,2);assert.equal(recs[0].parent_notes,'Synthetic review note');assert.equal(recs[0].review_status,'reviewed');assert.equal(recs[0].profile_id,'learner1');assert.equal(recs[0].end_reason,'manual_finish');
  await tap('tab','progress');await capture(page,'arithmetic-progress');await tap('tab','settings');await tap('export-db');const raw=await loc('#outtext').inputValue();assert.equal(JSON.parse(raw).sessions.length,1);await tap('copy-out');await tap('close');await tap('csv','attempts');assert.match(await loc('#outtext').inputValue(),/session_id,sequence,attempt_number/);await tap('close');
  await page.reload();assert.equal(await loc('#who button').first().innerText(),'Sample <one>');await tap('parent');await tap('tab','settings');await tap('import');await loc('#intext').fill(raw);await tap('check');assert.match(await loc('#report').innerText(),/1 already here/);await tap('close');
  await tap('demo');await loc('#view h2').first().waitFor();
  const fills=sel=>page.locator(sel).evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundColor));
  const shaded=(list,rgb)=>new Set(list.filter(c=>c.startsWith('rgba('+rgb+','))).size;
  for(const learner of ['learner1','learner2']) {
    await tap('kid',learner);
    for(const mode of await loc('#hmode option').evaluateAll(els=>els.map(el=>el.value).filter(v=>['acc','speed','count'].includes(v)))) {
      await loc('#hmode').selectOption(mode);assert(shaded(await fills('.heat button'),'51, 70, 211')>1,learner+' '+mode+' heatmap shading');await capture(page,'arithmetic-heatmap-'+learner+'-'+mode);
    }
  }
  assert(shaded(await fills('.heat.mix b'),'242, 160, 151')>0,'Mix-up shading');
  const tabBoxes=()=>page.locator('nav.tabs button').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return [r.left,r.top+window.scrollY,r.width].map(Math.round).join();}).join(' '));
  for(const size of [{width:768,height:954},{width:1024,height:698},{width:390,height:664},{width:320,height:568}]){await page.setViewportSize(size);await tap('tab','practice');const before=await tabBoxes();for(const name of ['progress','history','settings']){await tap('tab',name);assert.equal(await tabBoxes(),before,name+' tab moved the tab bar at '+size.width);}const wide=await page.evaluate(w=>document.documentElement.scrollWidth<=w+1?[]:Array.from(document.querySelectorAll('#parent *')).filter(el=>el.getBoundingClientRect().right>w+1).map(el=>el.tagName+'.'+el.className+'#'+el.id).slice(0,8).concat('page '+document.documentElement.scrollWidth),size.width);assert.deepEqual(wide,[],'Parent overflow at '+size.width);}
  await tap('tab','settings');for(const size of [{width:768,height:954},{width:1024,height:698},{width:390,height:664}]){await page.setViewportSize(size);await page.evaluate(()=>window.scrollTo(0,0));const box=await loc('#gversion').boundingBox();assert(box&&box.y>=0&&box.y+box.height<=size.height,'Game version visible at the top of Settings');await capture(page,'arithmetic-settings-'+size.width);}
  assert.equal(await loc('#gversion').innerText(),'Game version '+C.GAME_VERSION);assert((await page.locator('script[src*="arithmetic.js"]').getAttribute('src')).endsWith('?v='+C.GAME_VERSION),'Asset version matches');
  await page.setViewportSize({width:1024,height:698});await tap('tab','progress');
  await tap('kid','learner1');await tap('demo');assert.equal((await saved()).length,1);
  await tap('who');await tap('player','learner2');await loc('#go').tap();await enabled();let q=await question();assert.equal(q.operation,'counting');await fits();await loc('#eq .ob .hit').first().tap();assert.equal((await question()).touches.length,1);await loc('#ans button').nth(q.choices.indexOf(q.correct_answer)).tap();await enabled();await page.reload();recs=await saved();assert.equal(recs.length,2);const interrupted=recs.find(r=>r.profile_id==='learner2');assert.equal(interrupted.session_status,'interrupted');assert.equal(interrupted.questions_completed,1);
  await tap('parent');await tap('kid','learner2');await loc('#lv2').check();await tap('child');await loc('#go').tap();await enabled();assert.equal((await question()).expression_type,'numeral_to_group');for(const size of [{width:768,height:954},{width:1024,height:698}]){await page.setViewportSize(size);await fits();await capture(page,'arithmetic-pictures-'+size.width);}await loc('#stop').tap();await loc('#stop').tap();await loc('#done').waitFor();await loc('#done [data-act=who]').tap();await loc('#start .home').click();await page.getByRole('heading',{name:'My iPad',exact:true}).waitFor();
  await require('./arithmetic-full.cjs')(page.context().browser(),new URL('./',page.url()).href,C,capture);
  console.log('PASS arithmetic UI, names, arithmetic/counting, session review, export/import, recovery, orientation and navigation');
};
