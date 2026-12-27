/* ===== 7. 操作 ===== */
function choose(list,end=['やめる',null]){
  $('#acts').hidden=!!list;const c=$('#choice');c.hidden=!list;c.replaceChildren();
  if(!list){$('#acts button').focus({preventScroll:true});return}
  for(const [t,f] of [...list,end]){const b=document.createElement('button');b.textContent=t;b.onclick=()=>{choose(null);busy?f():f?care(f):say('')};c.append(b)}
  c.firstChild.focus({preventScroll:true});
}
$('#acts').onclick=e=>{
  const a=e.target.closest('button')?.dataset.a;if(!a||busy)return;
  if(a==='clean'){care(CLEAN);return}
  if(isNight()){say('もう眠っています。朝7時に起きます');choose([['夢をのぞく',YUME],['昼にして試す',async()=>{S.mode='day';save();say('2羽が目を覚ましました')}]]);return}
  if(a==='food'){say('何をあげますか？');choose([['シード',CARE.eat('seed')],['青菜',CARE.eat('leaf')]])}
  if(a==='bath')care(CARE.bath);
  if(a==='play'){say('何をして遊びますか？');choose([['ロープでよりそい',PLAY],['2羽の夢',YUME]])}
  if(a==='hand'){say('どちらを呼びますか？');choose([[nm('silver'),CARE.hand('silver')],[nm('gray'),CARE.hand('gray')]])}
};
// --- 遊ぶ ---
const ask=(list,end)=>new Promise(ok=>choose(list.map(([t,v])=>[t,()=>ok(v)]),[end,()=>ok(null)]));
// かごへ戻るとき、2羽を元の場所に置き直す
function home(was,t){let s=was.map((q,i)=>SPOTS.includes(q)?q:spot(i?'a2':'a1'));if(near(...s))s=[spot('a1'),spot('a2')];ACT2.forEach((a,i)=>{a.spot=s[i];a.on=s[i].on;a.calm();a.b.pos.set(s[i].x,s[i].y,s[i].z)});say(t)}
const fade=()=>{const e=$('#veil');e.classList.remove('on');void e.offsetWidth;e.classList.add('on')};
async function YUME(){say('どちらの夢を見ますか？ 空を飛んで種を撃つ「夢の冒険」と、跳んで進む「夢のさんぽ道」です');const f=await ask([['夢の冒険',DREAM],['さんぽ道',WALKING]],'やめる');if(f)await f();else say('')}
async function WALKING(){const open=Math.min(STAGES.length-1,S.road.clear);let n=0,from=null;
  if(open){const stars=i=>[1,2,4].filter(b=>S.road.got[i]&b).length;say(`どこを歩きますか？ 見つけた桃色の羽は${STAGES.slice(0,open+1).map((s,i)=>`「${s.name}」${stars(i)}枚`).join('、')}です`);n=await ask(STAGES.slice(0,open+1).map((s,i)=>[s.name,i]),'やめる');if(n===null){say('');return}}
  say(`${nm('silver')}は足が速く、${nm('gray')}は体力が1多いです。どちらで歩きますか？`);const who=await ask([[nm('silver'),'silver'],[nm('gray'),'gray']],'やめる');if(!who){say('');return}
  const was=ACT2.map(a=>a.spot);for(const a of ACT2){a.on=null;a.move=null}
  try{for(;;){$('#acts').hidden=true;fade();walkStage(true);say(from?`「${STAGES[n].name}」の途中から`:`「${STAGES[n].name}」。${matchMedia('(pointer:fine)').matches?'矢印キーで歩き、スペースで跳びます。':''}空中でもう一度押すと羽ばたき、押し続けると滑空します`);
      const r=await playWalk(who,n,from);if(!r)break;
      for(const k in B)give(k,{mood:r.effect.mood});const up=grow('pair',r.effect.pair),best=r.score>S.best.walk;if(best)S.best.walk=r.score;if(r.win){S.road.clear=Math.max(S.road.clear,n+1);for(const i of r.got)S.road.got[n]|=1<<i}save();
      say(`${r.win?`「${STAGES[n].name}」を歩ききりました。桃色の羽 ${r.got.length}/3`:'目が覚めました'}。${r.score}点${best?'（最高記録）':''}。${up?`2羽の仲 +${up}`:S.pair>=100?'2羽の仲は最高です':'今日の2羽の仲は、もう十分に深まりました'}`);
      const a=await ask(r.win?[...(n+1<STAGES.length?[['次の夢へ','next']]:[]),['もう一度','again']]:[...(r.save?[['途中から','save']]:[]),['最初から','again']],'かごにもどる');if(!a)break;if(a==='next')n++;from=a==='save'?r.save:null}}
  finally{fade();walk=null;$('#acts').hidden=false;walkStage(false);home(was,'2羽が目を覚ましました');sky(1);camera(-1)}
}
async function DREAM(){
  say('どちらになって飛びますか？ シルバー文鳥は速く連射し、灰色文鳥は丈夫で一発が重いです'.replace('シルバー文鳥',nm('silver')).replace('灰色文鳥',nm('gray')));
  const who=await ask([[nm('silver'),'silver'],[nm('gray'),'gray']],'やめる');if(!who){say('');return}
  const q=dreamPower(who,S.birds[who],S.pair);say(`${nm(who)}の体力は${q.hp}です。お世話が行き届くほど強くなります${S.best.dream?`。最高 ${S.best.dream}点`:''}`);
  let deep=await ask([['浅い夢',0],['深い夢（難しい）',1]],'やめる');if(deep===null){say('');return}
  const was=ACT2.map(a=>a.spot);for(const a of ACT2){a.on=null;a.move=null}
  try{for(;;){$('#acts').hidden=true;fade();dreamStage(true);say(matchMedia('(pointer:fine)').matches?'ドラッグか矢印キーで飛びます。種は自動で撃ちます':'空を指でなぞると飛びます。種は自動で撃ちます');
      const r=await playDream(who,deep);if(!r)break;
      for(const k in B)give(k,{mood:r.effect.mood});const up=grow('pair',r.effect.pair),best=r.score>S.best.dream;if(best)S.best.dream=r.score;save();
      say(`${r.win?'掃除機を止めて、よい夢になりました':r.boss?`目が覚めました。掃除機はあと${Math.ceil((1-r.left)*100)}%でした`:'目が覚めました'}。${r.score}点${best?'（最高記録）':''}。${up?`2羽の仲 +${up}`:S.pair>=100?'2羽の仲は最高です':'今日の2羽の仲は、もう十分に深まりました'}`);
      const n=await ask(r.win&&!deep?[['深い夢へ',1],['もう一度',0]]:[['もう一度',deep]],'かごにもどる');if(n===null)break;deep=n}}
  finally{fade();dream=null;$('#acts').hidden=false;dreamStage(false);home(was,'2羽が目を覚ましました');sky(1);camera(-1)}
}
$('#cQ').onclick=()=>cl&&!cl.end&&(cl.end=true,cl.done());
$('#dream').onclick=()=>{if(!busy)care(YUME)};
$('#wQ').onclick=()=>walk&&!walk.stop&&walk.quit();
// 夢のさんぽ道の操作。指をすべらせても左右が切り替わり、2本の指で同時に押せる
const walkKeys=(()=>{const hold=new Map(),W=()=>walk&&!walk.stop?walk.rule:null,KK={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',' ':'j',ArrowUp:'j',w:'j',z:'j'};
  const f=()=>{const v=[...hold.values()],u=W();for(const b of document.querySelectorAll('#wpad button'))b.classList.toggle('on',v.includes(b.dataset.w));if(!u)return;u.key.x=(v.includes('r')?1:0)-(v.includes('l')?1:0);if(!v.includes('j')&&u.key.j)u.release()};
  const set=(id,k)=>{const o=hold.get(id);if(o===k)return;if(k)hold.set(id,k);else hold.delete(id);f();if(k==='j')W()?.press()},at=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest?.('#wpad button')?.dataset.w;
  const p=$('#wpad');p.onpointerdown=e=>{const k=at(e);if(!k)return;e.preventDefault();try{p.setPointerCapture(e.pointerId)}catch{}set(e.pointerId,k)};p.onpointermove=e=>{if(!hold.has(e.pointerId))return;const k=at(e),o=hold.get(e.pointerId);if(k&&k!==o&&o!=='j'&&k!=='j')set(e.pointerId,k)};
  p.onpointerup=p.onpointercancel=e=>set(e.pointerId,null);p.oncontextmenu=e=>e.preventDefault();
  addEventListener('keydown',e=>{if(!W())return;const k=KK[e.key.length===1?e.key.toLowerCase():e.key];if(k){e.preventDefault();if(!e.repeat)set('k'+e.key.toLowerCase(),k)}});addEventListener('keyup',e=>{if(KK[e.key.length===1?e.key.toLowerCase():e.key]){if(walk)e.preventDefault();set('k'+e.key.toLowerCase(),null)}});
  addEventListener('blur',()=>{hold.clear();f()});return f})();
$('#gUse').onclick=()=>dream?.rule.use();
$('#hQ').onclick=()=>dream&&!dream.stop&&dream.quit();
{const K={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],a:[-1,0],d:[1,0],w:[0,1],s:[0,-1]},down=new Set(),f=()=>{if(dream){const k=dream.rule.key;k.x=k.y=0;for(const q of down){k.x+=K[q][0];k.y+=K[q][1]}}};
 const id=e=>K[e.key]?e.key:K[e.key.toLowerCase()]?e.key.toLowerCase():null;
 addEventListener('keydown',e=>{if(!dream||dream.stop)return;if(e.key===' '){e.preventDefault();if(!e.repeat)dream.rule.use();return}const k=id(e);if(k){e.preventDefault();down.add(k);f()}});
 addEventListener('keyup',e=>{if(e.key===' '&&dream)e.preventDefault();const k=id(e);if(k){down.delete(k);f()}});addEventListener('blur',()=>{down.clear();f()})}
async function PLAY(){
  const was=ACT2.map(a=>a.spot);for(const a of ACT2){a.on=null;a.move=null}
  stage(true);let again=true;
  try{while(again){$('#acts').hidden=true;$('#pad').hidden=false;for(const k in B)$(`#pad [data-k=${k}] span`).textContent=nm(k);
      const r=await playRope();$('#pad').hidden=true;if(!r)break;
      for(const k in B)give(k,{mood:r.effect.mood});const up=grow('pair',r.effect.pair),best=r.score>S.best.stage;if(best)S.best.stage=r.score;save();
      say(`${r.score?`${r.score}段を越えました${best?'（最高記録）':`（最高 ${S.best.stage}段）`}`:'あと少しで1段目を越えられました'}。${up?`2羽の仲 +${up}`:S.pair>=100?'2羽の仲は最高です':'今日の2羽の仲は、もう十分に深まりました'}`);
      again=await new Promise(ok=>choose([['もう一度',()=>ok(true)]],['かごにもどる',()=>ok(false)]))}}
  finally{rope=null;$('#pad').hidden=true;$('#acts').hidden=false;stage(false);
    home(was,'かごにもどりました')}
}
for(const b of document.querySelectorAll('#pad button')){b.onpointerdown=e=>{e.preventDefault();ropeTap(b.dataset.k)};b.onclick=e=>{if(e.detail===0)ropeTap(b.dataset.k)}}
$('#gQ').onclick=()=>rope?.on&&rope.quit();
addEventListener('keydown',e=>{if(!rope?.on||e.repeat)return;const k={ArrowLeft:'silver',ArrowRight:'gray'}[e.key];if(k){e.preventDefault();ropeTap(k)}});
// 画面上で触った文鳥を探す
function hit(e){if(cl||walk)return;const r=$('#stage').getBoundingClientRect();let best=null;for(const k in B){const [x,y]=screen(B[k].root.localToWorld(V(0,.5,0))),[,y2]=screen(B[k].root.localToWorld(V(0,1.05,0))),rad=Math.max(30,Math.abs(y-y2)*1.05),d=Math.hypot(e.clientX-r.left-x,e.clientY-r.top-y)/rad;if(d<1&&(!best||d<best.d))best={k,d}}return best?.k}
{const c=$('#stage');let d=null;
  let fly=null;const per=()=>2*cam.position.z*Math.tan(cam.fov*Math.PI/360)/c.clientHeight*1.15;
  c.onpointerdown=e=>{if(walk)return;if(dream){if(fly&&fly.id!==e.pointerId){dream.rule.use();return}fly={id:e.pointerId,x:e.clientX,y:e.clientY};c.setPointerCapture(e.pointerId);return}if(rope){ropeTap(e.offsetX<c.clientWidth/2?'silver':'gray');return}const k=hit(e);if(!k)return;d={k,x:e.clientX,y:e.clientY,m:0,t:setTimeout(()=>{d=null;status()},550)};c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{if(dream){if(fly?.id===e.pointerId){const k=per();dream.rule.drag((e.clientX-fly.x)*k,(fly.y-e.clientY)*k);fly.x=e.clientX;fly.y=e.clientY}return}if(!d){c.style.cursor=hit(e)?'pointer':'';return}d.m+=Math.hypot(e.clientX-d.x,e.clientY-d.y);d.x=e.clientX;d.y=e.clientY;if(d.m>12)clearTimeout(d.t);if(d.m>90){const k=d.k;d=null;stroke(k)}};
  c.onpointerup=e=>{if(fly?.id===e.pointerId)fly=null;if(!d)return;clearTimeout(d.t);const {m,k}=d;d=null;if(m<=12)touch(k)};
  c.onpointercancel=e=>{if(fly?.id===e.pointerId)fly=null;if(d)clearTimeout(d.t);d=null};c.oncontextmenu=e=>e.preventDefault()}
for(const b of document.querySelectorAll('[data-touch]'))b.onclick=()=>touch(b.dataset.touch);
const viewName=()=>$('#bView').textContent='視点: '+(view.mode==='all'?'全体':view.mode==='silver'?'白い方':'灰色の方');
// --- 音 ---
function soundUI(){$('#bSound').textContent=!snd.on?'音 オフ':awake()?'音 オン':'音を出す';$('#bSound').setAttribute('aria-pressed',snd.on);$('#sOn').checked=snd.on;$('#sSe').value=snd.se;$('#sBgm').value=snd.bgm}
function soundSet(on){snd.on=on;soundWake();soundSave();soundUI();if(on)setTimeout(()=>sfx('pi','silver'),120)}
// 音が止まっているときに押したら、オフにせず鳴らし直す
let woke=false;$('#bSound').addEventListener('pointerdown',()=>{woke=snd.on&&!awake()});
$('#bSound').onclick=()=>{if(woke){woke=false;soundWake();soundUI();setTimeout(()=>sfx('pi','silver'),150);return}soundSet(!snd.on)};$('#sOn').onchange=e=>soundSet(e.target.checked);
for(const [id,k] of [['#sSe','se'],['#sBgm','bgm']]){$(id).oninput=e=>{snd[k]=+e.target.value;soundSave()};if(k==='se')$(id).onchange=()=>sfx('pi','silver')}
addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!b.closest('#pad')&&!b.closest('#wpad')&&!['bSound','gUse'].includes(b.id)&&!b.dataset.touch)sfx('tap')});soundUI();
$('#bView').onclick=()=>{view.mode={all:'silver',silver:'gray',gray:'all'}[view.mode];viewName()};
function status(){
  catchUp();const box=$('#stat');box.replaceChildren();
  for(const b of Object.values(S.birds)){const h=document.createElement('h3');h.textContent=b.name;box.append(h);
    for(const s in LABEL){const r=document.createElement('div');r.className='row';r.innerHTML=`<span>${LABEL[s]}</span><div class="bar"><i style="width:${Math.round(b[s])}%"></i></div><span>${Math.round(b[s])}</span>`;box.append(r)}}
  {const h=document.createElement('h3'),p=document.createElement('p');h.textContent='鳥かご';p.className='note';p.textContent=messText();box.append(h,p)}
  const line=(t,k,v)=>{const h=document.createElement('h3');h.textContent=t;const r=document.createElement('div');r.className='row bond';r.innerHTML=`<div class="bar"><i style="width:${v}%"></i></div><span>${v}</span>`;const n=GROW[k].find(q=>q[0]>v),p=document.createElement('p');p.className='note';p.textContent=n?`${n[0]}で増えるしぐさ「${n[1]}」`:'すべてのしぐさが見られます';box.append(h,r,p)};
  const t=document.createElement('h2');t.textContent='絆';t.className='sub';box.append(t);line('2羽の仲','pair',S.pair);for(const b of Object.values(S.birds))line(`${b.name}とあなた`,'own',b.bond);
  if(!$('#dStatus').open){$('#dStatus').showModal();$('#dStatus').scrollTop=0}
}
$('#bStatus').onclick=status;
function fillSet(){$('#nSilver').value=nm('silver');$('#nGray').value=nm('gray');$('#mode').value=S.mode;$('#data').value='';$('#dataMsg').textContent='';resetArm(false);where()}
$('#bSet').onclick=()=>{fillSet();$('#dSet').showModal()};
for(const [id,k] of [['#nSilver','silver'],['#nGray','gray']])$(id).onchange=e=>{const v=e.target.value.trim();if(v)S.birds[k].name=v.slice(0,12);e.target.value=nm(k);save();refresh()};
$('#mode').onchange=e=>{S.mode=e.target.value;save();refresh();if(!busy){resume();say(isNight()?'2羽は眠っています':'2羽が目を覚ましました')}};
$('#bOut').onclick=async()=>{const t=$('#data');t.value=JSON.stringify(S);t.select();try{await navigator.clipboard.writeText(t.value);$('#dataMsg').textContent='コピーしました'}catch{$('#dataMsg').textContent='上の文字をコピーして保管してください'}};
$('#bPaste').onclick=async()=>{try{$('#data').value=await navigator.clipboard.readText();$('#dataMsg').textContent='貼り付けました。よければ「読み込む」を押してください'}catch{$('#data').focus();$('#dataMsg').textContent='上の欄を長押しして、貼り付けてください'}};
$('#bIn').onclick=()=>{let d=null;try{d=clean(JSON.parse($('#data').value))}catch{}
  if(!d){$('#dataMsg').textContent='読み込めないデータです。今のデータはそのままです';return}
  adopt(d);save();fillSet();$('#dataMsg').textContent='読み込みました';if(!busy)resume()};
let armed=false;const resetArm=v=>{armed=v;$('#bReset').textContent=v?'本当に最初から':'最初から'};
$('#bReset').onclick=()=>{if(!armed){resetArm(true);$('#dataMsg').textContent='今のデータは消えます。よければもう一度押してください';return}
  S=fresh();save();refresh();fillSet();$('#dataMsg').textContent='最初からにしました';if(!busy)resume()};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();

/* ===== 8. 開始 ===== */
function refresh(){
  for(const k in B)$(`[data-touch=${k}]`).textContent=`${nm(k)}に触る`;
  bubble();
}
let wasNight=null;
function tick(){catchUp();refresh();if(wasNight!==null&&wasNight!==isNight()&&!busy)resume();wasNight=isNight()}
document.addEventListener('visibilitychange',async()=>{
  if(document.hidden)return;
  if(cloud)try{const d=await pull(cloud);if(d&&d!=='empty'&&d.savedAt>S.savedAt)adopt(d)}catch{}
  const h=catchUp();refresh();if(!busy&&h>.5)say(awayText(h));
});
const h0=hadLocal?catchUp():0;
for(const [k,id] of [['silver','a1'],['gray','a2']]){const s=isNight()?spot(k==='silver'?'b0':'b1'):spot(id);A[k].spot=s;A[k].on=s.on;B[k].pos.set(s.x,s.y,s.z)}
drawMess();refresh();sky(1);size();for(const a of ACT2)isNight()?a.sleep():a.live(S.birds[a.k].bond>=20?'greet':undefined);viewName();say(hadLocal?awayText(h0):isNight()?awayText(0):'2羽がかごの中で過ごしています。眺めても、触っても楽しめます');
wasNight=isNight();setInterval(tick,6e4);connect();
if(!window.__still)requestAnimationFrame(frame);

