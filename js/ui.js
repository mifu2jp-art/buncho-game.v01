/* ===== 7. 操作 ===== */
function choose(list,end=['やめる',null]){
  document.body.classList.toggle('ask',!!list);$('#acts').hidden=!!list||gameOn;const c=$('#choice');c.hidden=!list;c.replaceChildren();
  if(!list){if(!gameOn)$('#acts button').focus({preventScroll:true});return}
  for(const [t,f] of [...list,end]){const b=document.createElement('button');b.textContent=t;b.onclick=()=>{choose(null);busy?f():f?care(f):say('')};c.append(b)}
  c.firstChild.focus({preventScroll:true});
}
$('#acts').onclick=e=>{
  const d=e.target.closest('button')?.dataset;if(!d||busy)return;const a=d.a,g=d.g;
  if(a==='clean'){care(CLEAN);return}
  if(g&&(!['rope','bean'].includes(g)||!isNight())){care(GAME(g));return}
  if(isNight()){say('もう眠っています。朝7時に起きます');choose([['昼にして試す',async()=>{S.mode='day';save();say('2羽が目を覚ましました')}]]);return}
  if(a==='food'){say('何をあげますか？');choose([['シード',CARE.eat('seed')],['青菜',CARE.eat('leaf')]])}
  if(a==='bath')care(CARE.bath);
  if(a==='hand'){say('どちらを呼びますか？');choose([[nm('silver'),CARE.hand('silver')],[nm('gray'),CARE.hand('gray')]])}
};
// --- 遊ぶ ---
const ask=(list,end)=>new Promise(ok=>choose(list.map(([t,v])=>[t,()=>ok(v)]),[end,()=>ok(null)]));
// かごへ戻るとき、2羽を元の場所に置き直す
function home(was,t){let s=was.map((q,i)=>SPOTS.includes(q)?q:spot(i?'a2':'a1'));if(near(...s))s=[spot('a1'),spot('a2')];ACT2.forEach((a,i)=>{a.spot=s[i];a.on=s[i].on;a.calm();a.b.pos.set(s[i].x,s[i].y,s[i].z)});say(t)}
const fade=()=>{const e=$('#veil');e.classList.remove('on');void e.offsetWidth;e.classList.add('on')};
/* --- ミニゲームの出入り ---
   鳥かごは縦画面、ミニゲームは横画面。スマートフォンを縦に持っている間は、画面ごと90度回して横向きに見せる
   （iPhoneはWebから画面の向きを固定できず、「画面の向きのロック」中は本体を倒しても回らないため） */
let gameOn=false,turned=false;
// 画面の大きさは、画面いっぱいに敷いた見えない板で測る。innerWidth はiPhoneで拡大されると小さく変わるため使わない
const board=document.documentElement.appendChild(document.createElement('div'));board.id='vp';let boxW=1,boxK='';
function orient(force){const b=document.body,W=board.offsetWidth,H=board.offsetHeight,t=gameOn&&matchMedia('(pointer:coarse)').matches&&H>W;boxW=W;b.style.setProperty('--W',W+'px');b.style.setProperty('--H',H+'px');if(t!==turned){turned=t;b.classList.toggle('turn',t)}
  if(scrollX||scrollY)scrollTo(0,0);const m=$('main'),k=[m.clientWidth,m.clientHeight].join();if(k!==boxK||force===true){boxK=k;size()}}
// iPhoneは回転の合図の後で大きさが決まることがあるため、少し後にも測り直す
const settle=()=>{orient();for(const t of [120,400,900])setTimeout(orient,t)};
addEventListener('resize',settle);addEventListener('orientationchange',settle);addEventListener('pageshow',settle);new ResizeObserver(()=>orient()).observe($('main'));
/* --- 画面の拡大を防ぐ ---
   iPhoneのSafariは、CSSの touch-action:none を付けても、重ねて置いた部品の上ではダブルタップで拡大する（WebKitの不具合 218015）。
   そこでゲーム中は指の動きをすべて自分で受け取り、ボタンも自分で押す。スティックを押さえながら別の指でボタンを押せる利点もある */
{const own=t=>gameOn&&!t.closest?.('#prep'),edit='input,select,textarea,label,a',act='#pad,#wpad,#fpad,#bpad,#tpad,.stick,canvas',tap=new Map();let last=-1e9;
 const stop=e=>{if(e.cancelable)e.preventDefault()},on=(n,f)=>document.addEventListener(n,f,{passive:false});
 on('touchstart',e=>{for(const t of e.changedTouches)tap.set(t.identifier,{b:t.target.closest?.('button'),x:t.clientX,y:t.clientY});if(own(e.target)||e.touches.length>1)stop(e)});
 on('touchmove',e=>{if(own(e.target)||e.touches.length>1)stop(e)});
 on('touchend',e=>{const now=performance.now(),quick=now-last<500,multi=e.touches.length>0;last=now;const mine=own(e.target)||quick||multi;if(!mine||e.target.closest?.(edit)&&!multi){tap.clear();return}
   if(!e.cancelable){tap.clear();return}stop(e);for(const t of e.changedTouches){const o=tap.get(t.identifier);tap.delete(t.identifier);if(o?.b&&!o.b.closest(act)&&Math.hypot(t.clientX-o.x,t.clientY-o.y)<24)o.b.click()}});
 on('touchcancel',()=>tap.clear());for(const n of ['gesturestart','gesturechange','gestureend','dblclick'])on(n,stop);
}
// 何かの拍子に拡大されたら、表示の設定を入れ直して等倍に戻す
const zoomed=()=>(window.visualViewport?.scale||1)>1.01;
function unzoom(){if(!zoomed())return;const m=document.querySelector('meta[name=viewport]'),t='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';m.content=t.replace('maximum-scale=1,user-scalable=no','maximum-scale=9');requestAnimationFrame(()=>requestAnimationFrame(()=>{m.content=t;settle()}))}
{let t;visualViewport?.addEventListener('resize',()=>{clearTimeout(t);if(zoomed())t=setTimeout(unzoom,200)})}
function gameMode(on){gameOn=on;document.body.classList.toggle('game',on);$('#acts').hidden=on;orient(true);settle();unzoom()}
// 指の位置を、回した後の画面の座標に直す
const loc=e=>turned?{x:e.clientY,y:boxW-e.clientX}:{x:e.clientX,y:e.clientY};
// ゲーム中の案内は、しばらくすると消えて画面を広く使える
function gameMsg(){if(gameOn)$('#msg').classList.toggle('dim',clock-lastSay>4.5&&$('#choice').hidden)}
const mouse=()=>matchMedia('(pointer:fine)').matches,depth=D=>()=>D.map(q=>({t:q.name}));
const GAMES={
  rope:{name:'ロープでよりそい',about:'2羽を真ん中へ寄せて、くっつけます。風と木の実に気をつけましょう。',best:()=>S.best.stage?`最高 ${S.best.stage}段`:'',how:()=>'左右のボタンを交互に押して、2羽を近づけます',
    stage,play:()=>{for(const k in B)$(`#pad [data-k=${k}] span`).textContent=nm(k);$('#pad').hidden=false;return playRope().finally(()=>{$('#pad').hidden=true;rope=null})},key:'stage',
    end:r=>r.score?`${r.score}段を越えました`:'あと少しで1段目を越えられました'},
  bean:{name:'豆苗キャッチ',about:'落ちてくる好物を、2羽で受け止めます。アボカド、玉ねぎ、チョコは文鳥に毒なので、よけましょう。',levels:()=>BEAN.stage.map((q,i)=>({t:q.name,s:q.t?'★'.repeat(S.bean.star[i])+'☆'.repeat(3-S.bean.star[i]):S.bean.best[3]?`最高 ${S.bean.best[3]}`:'終わりなし',off:i>S.bean.clear})),best:()=>S.best.bean?`最高 ${S.best.bean}点`:'',
    how:()=>mouse()?`${nm('silver')}はAとD、Wで跳びます。${nm('gray')}は左右の矢印、上で跳びます`:`左半分で${nm('silver')}、右半分で${nm('gray')}を動かします。軽くたたくか、上へはらうと跳びます`,
    stage:beanStage,play:o=>playBean(o.lv),key:'bean',end:(r,o)=>o.lv===3?`${r.time}秒間、受け止め続けました（最大${r.chain}回つづけて）`:r.win?`ごちそうさまでした ${'★'.repeat(r.star)+'☆'.repeat(3-r.star)}（最大${r.chain}回つづけて）`:'2羽とも、ひと休みです',
    done:(r,o)=>{S.bean.best[o.lv]=Math.max(S.bean.best[o.lv],r.score);if(r.win){S.bean.clear=Math.max(S.bean.clear,o.lv+1);S.bean.star[o.lv]=Math.max(S.bean.star[o.lv],r.star)}}},
  tant:{name:'文鳥グランプリ',about:'ルーレットで選んだ短いゲームに6回挑み、合計点を競います。先へ進むほど難しくなり、最終戦は得点が2倍です。',film:playFilm,levels:()=>TANT.courses.map((c,i)=>({t:c.name,s:c.rec?S.tant.mean?`平均 ${secs(S.tant.mean)}秒`:'シャッター10枚':S.tant.top[i].length?`最高 ${S.tant.top[i][0]}点`:'記録なし'})),best:()=>'',how:()=>'',
    stage:tantStage,play:o=>playTant(o.lv),key:'tant',top:o=>o.lv<3?S.tant.top[o.lv][0]||0:Infinity,end:(r,o)=>r.rec?`平均誤差 ${secs(r.mean)}秒${r.newMean?'（最小記録）':''}、写った写真は${r.ok}枚でした`:`「${TANT.courses[o.lv].name}」コースは${TANT.medal[r.medal][1]}です`,
    done:(r,o)=>{const t=S.tant;if(r.rec){if(!t.mean||r.mean<t.mean)t.mean=Math.max(.1,r.mean);if(r.best!==null&&(!t.one||r.best+1<t.one))t.one=r.best+1}else if(r.score)t.top[o.lv]=[...t.top[o.lv],r.score].sort((a,b)=>b-a).slice(0,TANT.keep)}},
  dream:{name:'夢の冒険',about:'空を飛び、種を撃って進むシューティングです。最後に掃除機が待っています。',birds:['速く連射する','丈夫で一発が重い'],levels:depth(DREAMS.depth),best:()=>S.best.dream?`最高 ${S.best.dream}点`:'',how:()=>mouse()?'ドラッグか矢印キーで飛びます。種は自動で撃ちます':'左のスティックか、空をなぞって飛びます。種は自動で撃ちます',
    stage:dreamStage,play:o=>playDream(o.who,o.lv),key:'dream',end:r=>r.win?'掃除機を止めて、よい夢になりました':r.boss?`目が覚めました。掃除機はあと${Math.ceil((1-r.left)*100)}%でした`:'目が覚めました'},
  walk:{name:'夢のさんぽ道',about:'跳んで羽ばたいて、2羽の巣を目指すジャンプアクションです。',birds:['足が速い','体力が1多い'],levels:()=>STAGES.map((q,i)=>({t:q.name,s:`羽 ${[1,2,4].filter(b=>S.road.got[i]&b).length}/3`,off:i>S.road.clear})),best:()=>S.best.walk?`最高 ${S.best.walk}点`:'',how:o=>`「${STAGES[o.lv].name}」${o.from?'の途中から':''}。${mouse()?'矢印キーで歩き、スペースで跳びます。':''}空中でもう一度押すと羽ばたきます`,
    stage:walkStage,play:o=>playWalk(o.who,o.lv,o.from),key:'walk',end:(r,o)=>r.win?`「${STAGES[o.lv].name}」を歩ききりました。桃色の羽 ${r.got.length}/3`:'目が覚めました',
    won:(r,o)=>{S.road.clear=Math.max(S.road.clear,o.lv+1);for(const i of r.got)S.road.got[o.lv]|=1<<i}},
  fps:{name:'夢のたね撃ち',about:'文鳥の目線で机の上を動き、種を撃って掃除機の一味から机を守ります。',birds:['足が速く連射する','丈夫で一発が重い'],levels:depth(FPS.depth),best:()=>S.best.fps?`最高 ${S.best.fps}点`:'',how:()=>mouse()?'画面をクリックするとマウスで見回せます。WASDで移動、左クリックで撃ち、スペースで羽ばたきます':'左で移動、画面の右側をなぞって見回します。撃つボタンは、押したまま動かしてもねらえます',
    stage:fpsStage,play:o=>playFps(o.who,o.lv),key:'fps',end:r=>r.win?'掃除機を止めて、机を守りきりました':r.boss?'目が覚めました。掃除機まであと一歩でした':`目が覚めました。${r.wave}回目まで進みました`}
};
// 前に選んだ鳥と難しさは端末ごとに覚えておき、次からはすぐ始められるようにする
const LAST='bunchou-ikusei-last';let last0={};try{last0=JSON.parse(localStorage.getItem(LAST))||{}}catch{}
function prep(id){return new Promise(ok=>{const G=GAMES[id],m=last0[id]||{},lv=G.levels?.()||[],o={who:m.who==='gray'?'gray':'silver',lv:lv[m.lv]&&!lv[m.lv].off?m.lv:0};
  $('#pT').textContent=G.name;$('#pA').textContent=G.about;$('#pR').textContent=G.best();$('#pH').hidden=!turned;$('#pL span').textContent=id==='tant'?'コース':id==='walk'||id==='bean'?'ステージ':'難しさ';
  const row=(el,list,k)=>{const e=$(el);e.hidden=!list.length;const w=e.querySelector('div');w.replaceChildren();for(const q of list){const b=document.createElement('button');b.type='button';b.disabled=!!q.off;const s=document.createElement('small');s.textContent=q.off?'前をクリアすると選べます':q.s||'';b.append(q.t,...(s.textContent?[s]:[]));b.setAttribute('aria-pressed',o[k]===q.v);b.onclick=()=>{o[k]=q.v;for(const x of w.children)x.setAttribute('aria-pressed',x===b)};w.append(b)}};
  row('#pB',G.birds?['silver','gray'].map((k,i)=>({t:nm(k),s:G.birds[i],v:k})):[],'who');row('#pL',lv.map((q,i)=>({...q,v:i})),'lv');
  const end=v=>{$('#prep').hidden=true;$('#pGo').onclick=$('#pX').onclick=null;if(v){last0[id]={who:o.who,lv:o.lv};try{localStorage.setItem(LAST,JSON.stringify(last0))}catch{}}ok(v)};$('#pGo').onclick=()=>end(o);$('#pX').onclick=()=>end(null);$('#prep').hidden=false;$('#pGo').focus({preventScroll:true})})}
const GAME=id=>async()=>{const G=GAMES[id],was=ACT2.map(a=>a.spot);let staged=false;for(const a of ACT2){a.on=null;a.move=null}
  try{say('');gameMode(true);if(G.film){G.stage(true);staged=true;await G.film();if(!film)return}let o=await prep(id);if(!o)return;
    for(;;){fade();if(!staged){G.stage(true);staged=true}say(G.how(o));const r=await G.play(o);if(document.pointerLockElement)document.exitPointerLock();if(!r)break;
      for(const k in B)give(k,{mood:r.effect.mood});const up=grow('pair',r.effect.pair),best=r.score>(G.top?.(o)??S.best[G.key]);if(r.score>S.best[G.key]&&!r.rec)S.best[G.key]=r.score;if(r.rec)r.newMean=!S.tant.mean||r.mean<S.tant.mean;if(r.win)G.won?.(r,o);G.done?.(r,o);save();
      say(`${G.end(r,o)}。${r.rec?'':id==='rope'?best?'最高記録です。':'':`${r.score}点${best?'（最高記録）':''}。`}${up?`2羽の仲 +${up}`:S.pair>=100?'2羽の仲は最高です':'今日の2羽の仲は、もう十分に深まりました'}`);
      const next=r.win&&G.levels&&o.lv+1<G.levels().length,n=await ask([...(next?[[id==='bean'?'次へ':id==='tant'?o.lv===2?'記録会へ':`${TANT.courses[o.lv+1].name}へ`:id==='walk'?'次の夢へ':'深い夢へ','next']]:[]),...(r.save&&!r.win?[['途中から','save']]:[]),[r.save&&!r.win?'最初から':'もう一度','again'],...(G.levels?[['選びなおす','prep']]:[])],'かごにもどる');
      if(!n)break;if(n==='next')o={...o,lv:o.lv+1,from:null};if(n==='again')o={...o,from:null};if(n==='save')o={...o,from:r.save};if(n==='prep'){say('');const q=await prep(id);if(!q)break;o=q}}}
  finally{fade();rope=dream=walk=fps=bean=tant=null;$('#pad').hidden=true;if(staged)G.stage(false);gameMode(false);home(was,staged?id==='rope'||id==='bean'||id==='tant'&&!isNight()?'かごにもどりました':'2羽が目を覚ましました':'');if(!staged)say('2羽がかごの中で過ごしています');sky(1);camera(-1)}};
// 画面の上のスティック。触った所が中心になる。f(x,y) は右と上が正、-1〜1
function stick(sel,f){const z=$(sel),b=z.querySelector('i'),k=b.querySelector('b');let id=null,c=null;const set=(x,y)=>{k.style.transform=`translate(${x*34}px,${-y*34}px)`;const l=Math.hypot(x,y);l<.16?f(0,0):f(x,y)};
  const off=()=>{id=null;b.style.left=b.style.top='';b.classList.remove('on');set(0,0)};
  z.onpointerdown=e=>{if(id!==null)return;e.preventDefault();id=e.pointerId;try{z.setPointerCapture(id)}catch{}c=loc(e);b.style.left=c.x-z.offsetLeft+'px';b.style.top=c.y-z.offsetTop+'px';b.classList.add('on')};
  z.onpointermove=e=>{if(e.pointerId!==id)return;const p=loc(e);let x=(p.x-c.x)/46,y=(c.y-p.y)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}set(x,y)};
  z.onpointerup=z.onpointercancel=e=>{if(e.pointerId===id)off()};z.oncontextmenu=e=>e.preventDefault();return off}
stick('#dStick',(x,y)=>{if(dream){dream.rule.key.x=x;dream.rule.key.y=y}});
$('#cQ').onclick=()=>film?film.stop?.():cl&&!cl.end&&(cl.end=true,cl.done());
$('#dream').onclick=()=>{if(busy)return;say('どの夢をのぞきますか？');choose([['夢の冒険',GAME('dream')],['さんぽ道',GAME('walk')],['たね撃ち',GAME('fps')]])};
$('#fcurtain').onclick=null;$('#film').onclick=()=>film?.stop?.();addEventListener('keydown',e=>{if(film&&!film.idle&&!e.repeat&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();film.stop?.()}});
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
// 豆苗キャッチの操作。画面の左半分がシルバー文鳥、右半分が灰色文鳥。指の動きに合わせて動き、軽くたたくか上へはらうと跳ぶ
{const U=()=>bean&&!bean.stop&&!bean.rule.end?bean.rule:null,P=$('#bpad'),hold=new Map(),down=new Set(),KY={a:['silver',-1],d:['silver',1],ArrowLeft:['gray',-1],ArrowRight:['gray',1]},JP={w:'silver',ArrowUp:'gray'},id=e=>e.key.length===1?e.key.toLowerCase():e.key,light=()=>{for(const k in B)$(`#bpad [data-b=${k}]`).classList.toggle('on',[...hold.values()].some(o=>o.k===k))};
 P.onpointerdown=e=>{e.preventDefault();const p=loc(e),k=p.x<$('main').clientWidth/2?'silver':'gray';hold.set(e.pointerId,{k,x:p.x,y:p.y,x0:p.x,y0:p.y,t:performance.now(),m:0,up:false});try{P.setPointerCapture(e.pointerId)}catch{}light()};
 P.onpointermove=e=>{const o=hold.get(e.pointerId);if(!o)return;const p=loc(e),u=U(),dx=p.x-o.x,dy=p.y-o.y;o.m=Math.max(o.m,Math.hypot(p.x-o.x0,p.y-o.y0));o.x=p.x;o.y=p.y;if(!u)return;
   u.move(o.k,dx*Math.max(.034,8.2/($('main').clientWidth*.33)));o.v=(o.v||0)*.6+dy;if(o.v<-24&&!o.up){o.up=true;u.hop(o.k)}if(o.v>-4)o.up=false};
 P.onpointerup=P.onpointercancel=e=>{const o=hold.get(e.pointerId);hold.delete(e.pointerId);light();if(o&&e.type==='pointerup'&&o.m<12&&performance.now()-o.t<260)U()?.hop(o.k)};P.oncontextmenu=e=>e.preventDefault();
 addEventListener('keydown',e=>{if(!bean||bean.stop)return;const k=id(e);if(JP[k]){e.preventDefault();if(!e.repeat)U()?.hop(JP[k])}else if(KY[k]){e.preventDefault();down.add(k)}});addEventListener('keyup',e=>down.delete(id(e)));addEventListener('blur',()=>down.clear());
 window.beanKeys=dt=>{if(dt<0){down.clear();hold.clear();light();return}const u=U();if(u)for(const k in B){let v=0,any=false;for(const q of down)if(KY[q]?.[0]===k){v+=KY[q][1];any=true}if(any)u.b[k].tx=clamp(u.b[k].x+v*u.p[k].run*.075,-BEAN.w,BEAN.w)}};$('#eQ').onclick=()=>bean&&!bean.stop&&bean.quit()}
// 夢のたね撃ちの操作
{const W=()=>fps&&!fps.stop?fps.rule:null,down=new Set(),st={x:0,y:0},K={w:'f',ArrowUp:'f',s:'b',ArrowDown:'b',a:'l',d:'r',' ':'u',ArrowLeft:'tl',ArrowRight:'tr',Enter:'x'},c=$('#stage'),locked=()=>document.pointerLockElement===c;
 const f=()=>{const u=W();if(!u)return;const h=k=>down.has(k)?1:0;u.key.x=st.x+h('r')-h('l');u.key.z=st.y+h('f')-h('b');u.key.up=!!(h('u')||h('fly'));u.key.fire=!!(h('x')||h('fire')||h('mouse'))};
 stick('#fStick',(x,y)=>{st.x=x;st.y=y;f()});const id=e=>K[e.key.length===1?e.key.toLowerCase():e.key];
 addEventListener('keydown',e=>{if(!W())return;if(e.key==='e'||e.key==='E'){W().sing();return}const k=id(e);if(k){e.preventDefault();down.add(k);f()}});addEventListener('keyup',e=>{const k=id(e);if(k){down.delete(k);f()}});addEventListener('blur',()=>{down.clear();f()});
 // なぞって見回す。速く動かすほど大きく向きが変わる
 const drag=new Map(),look=(e,s=1)=>{const o=drag.get(e.pointerId);if(!o)return;const p=loc(e),dx=p.x-o.x,dy=p.y-o.y,v=.0052*(1+Math.min(1,Math.hypot(dx,dy)/26))*s;W()?.look(dx*v,dy*v*.85);drag.set(e.pointerId,p)};
 const hold=(sel,k)=>{const b=$(sel);b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}drag.set(e.pointerId,loc(e));down.add(k);b.classList.add('on');f()};b.onpointermove=e=>look(e);b.onpointerup=b.onpointercancel=e=>{drag.delete(e.pointerId);down.delete(k);b.classList.remove('on');f()};b.oncontextmenu=e=>e.preventDefault()};hold('#fFire','fire');hold('#fFly','fly');
 $('#fSong').onpointerdown=e=>{e.preventDefault();W()?.sing()};$('#fSong').onclick=e=>{if(e.detail===0)W()?.sing()};
 window.fpsDown=e=>{if(!W())return;if(e.pointerType==='mouse'){if(e.button===2){W().sing();return}if(!locked()){try{c.requestPointerLock?.()?.catch?.(()=>{})}catch{}}down.add('mouse');f()}drag.set(e.pointerId,loc(e));try{c.setPointerCapture(e.pointerId)}catch{}};
 window.fpsMove=e=>{if(locked())W()?.look(e.movementX*.0023,e.movementY*.0023);else look(e)};window.fpsUp=e=>{drag.delete(e.pointerId);if(e.pointerType==='mouse'){down.delete('mouse');f()}};
 // 左右の矢印キーだけでも向きを変えられる
 window.fpsKeys=dt=>{const u=W();if(u){const h=(down.has('tr')?1:0)-(down.has('tl')?1:0);if(h)u.look(h*dt*2.2,0)}};$('#fQ').onclick=()=>fps&&!fps.stop&&fps.quit()}
for(const b of document.querySelectorAll('#pad button')){b.onpointerdown=e=>{e.preventDefault();ropeTap(b.dataset.k)};b.onclick=e=>{if(e.detail===0)ropeTap(b.dataset.k)}}
$('#gQ').onclick=()=>rope?.on&&rope.quit();
addEventListener('keydown',e=>{if(!rope?.on||e.repeat)return;const k={ArrowLeft:'silver',ArrowRight:'gray'}[e.key];if(k){e.preventDefault();ropeTap(k)}});
// 画面上で触った文鳥を探す
function hit(e){if(cl||gameOn)return;const r=$('#stage').getBoundingClientRect();let best=null;for(const k in B){const [x,y]=screen(B[k].root.localToWorld(V(0,.5,0))),[,y2]=screen(B[k].root.localToWorld(V(0,1.05,0))),rad=Math.max(30,Math.abs(y-y2)*1.05),d=Math.hypot(e.clientX-r.left-x,e.clientY-r.top-y)/rad;if(d<1&&(!best||d<best.d))best={k,d}}return best?.k}
{const c=$('#stage');let d=null;
  let fly=null;const per=()=>2*cam.position.z*Math.tan(cam.fov*Math.PI/360)/c.clientHeight*1.15;
  c.onpointerdown=e=>{if(fps){fpsDown(e);return}if(walk)return;if(dream){if(fly&&fly.id!==e.pointerId){dream.rule.use();return}fly={id:e.pointerId,...loc(e)};c.setPointerCapture(e.pointerId);return}if(rope){ropeTap(loc(e).x<c.clientWidth/2?'silver':'gray');return}if(gameOn)return;const k=hit(e);if(!k)return;d={k,x:e.clientX,y:e.clientY,m:0,t:setTimeout(()=>{d=null;status()},550)};c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{if(fps){fpsMove(e);return}if(dream){if(fly?.id===e.pointerId){const k=per(),p=loc(e);dream.rule.drag((p.x-fly.x)*k,(fly.y-p.y)*k);fly.x=p.x;fly.y=p.y}return}if(!d){c.style.cursor=hit(e)?'pointer':'';return}d.m+=Math.hypot(e.clientX-d.x,e.clientY-d.y);d.x=e.clientX;d.y=e.clientY;if(d.m>12)clearTimeout(d.t);if(d.m>90){const k=d.k;d=null;stroke(k)}};
  c.onpointerup=e=>{fpsUp(e);if(fly?.id===e.pointerId)fly=null;if(!d)return;clearTimeout(d.t);const {m,k}=d;d=null;if(m<=12)touch(k)};
  c.onpointercancel=e=>{fpsUp(e);if(fly?.id===e.pointerId)fly=null;if(d)clearTimeout(d.t);d=null};c.oncontextmenu=e=>e.preventDefault()}
for(const b of document.querySelectorAll('[data-touch]'))b.onclick=()=>touch(b.dataset.touch);
const viewName=()=>$('#bView').textContent='視点: '+(view.mode==='all'?'全体':view.mode==='silver'?'白い方':'灰色の方');
// --- 音 ---
function soundUI(){$('#bSound').textContent=!snd.on?'音 オフ':awake()?'音 オン':'音を出す';$('#bSound').setAttribute('aria-pressed',snd.on);$('#sOn').checked=snd.on;$('#sSe').value=snd.se;$('#sBgm').value=snd.bgm}
function soundSet(on){snd.on=on;soundWake();soundSave();soundUI();if(on)setTimeout(()=>sfx('pi','silver'),120)}
// 音が止まっているときに押したら、オフにせず鳴らし直す
let woke=false;$('#bSound').addEventListener('pointerdown',()=>{woke=snd.on&&!awake()});
$('#bSound').onclick=()=>{if(woke){woke=false;soundWake();soundUI();setTimeout(()=>sfx('pi','silver'),150);return}soundSet(!snd.on)};$('#sOn').onchange=e=>soundSet(e.target.checked);
for(const [id,k] of [['#sSe','se'],['#sBgm','bgm']]){$(id).oninput=e=>{snd[k]=+e.target.value;soundSave()};if(k==='se')$(id).onchange=()=>sfx('pi','silver')}
addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!b.closest('#pad')&&!b.closest('#wpad')&&!b.closest('#fpad')&&!b.closest('#bpad')&&!b.closest('#tpad')&&!['bSound','gUse'].includes(b.id)&&!b.dataset.touch)sfx('tap')});soundUI();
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

