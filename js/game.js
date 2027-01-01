/* ===== 1. 調整用の数値（ここだけ変えれば釣り合いを変えられる） ===== */
const CFG={
  day:[7,20],                               // 起きている時間
  decay:{food:6,clean:3,mood:5},            // 1時間あたりの減り
  floor:20, full:90, low:40,                // 下限、断る基準、吹き出しを出す基準
  effect:{seed:{food:40},leaf:{food:15,mood:10},bath:{clean:60,mood:10},hand:{mood:20}},
  play:{food:2},                            // ミニゲームを1回遊ぶと2羽とも減る量（下限より下がらない）
  shy:1/10,                                 // きぶんが full 以上のとき、手乗りを断る確率（それ未満なら必ず乗る）
  // 自由行動の選ばれやすさ（数が大きいほど多い）と、行動の間に休む秒数
  life:{silver:{move:5,look:3,preen:2.5,eat:1.6,drink:1.2,swing:1.6,floor:1.6,visit:2.6,doze:.8,stretch:1},
        gray:  {move:2.6,look:3,preen:3.5,eat:1.8,drink:1.2,swing:1,floor:1.2,visit:1.4,doze:2.2,stretch:1}},
  rest:{silver:[.8,3],gray:[1.6,4.6]},
  // 絆：1日に増える上限と、お世話ごとの増え方。pair=2羽の仲、own=その子の人への慣れ
  bond:{cap:5, eat:{own:1,pair:1}, bath:{pair:1}, hand:{own:2}, stroke:{own:1}}   // なでるのは1日1回だけ数える
};
const LABEL={food:'おなか',clean:'きれい',mood:'きぶん'};
const WANT={food:'おなかがすいた',clean:'水浴びしたい',mood:'かまってほしい'};
// 絆が届くと増えるしぐさ
const GROW={
  pair:[[20,'そろって首をかしげる'],[50,'2羽で追いかけっこをする'],[80,'ブランコをいっしょに揺らす'],[100,'ひとつの毛玉になって眠る']],
  own:[[20,'かごを開くと出迎える'],[50,'もう1羽を呼んでいても、手に乗りにくる'],[80,'手の上で眠ってしまう'],[100,'指に頬をすり寄せる']]};
const KEY='bunchou-ikusei-v1';
const $=s=>document.querySelector(s), rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const calm=matchMedia('(prefers-reduced-motion:reduce)');
/* ===== 2. 状態と保存 ===== */
// best の rope、stage、fps は、削除した「ロープでよりそい」「夢のたね撃ち」の記録。画面には出さず、保存だけ続ける
const fresh=()=>({version:1,savedAt:0,lastSeen:Date.now(),mode:'auto',pair:0,best:{rope:0,stage:0,dream:0,walk:0,fps:0,bean:0,tant:0,mame:0},road:{clear:0,got:[0,0,0]},bean:{clear:0,star:[0,0,0],best:[0,0,0,0]},mame:{clear:0,star:[0,0,0],best:[0,0,0,0]},tant:{top:[[],[],[]],mean:0,one:0},mess:[],cleaned:0,coin:COIN.start,race:{n:0,hit:0,top:0,spin:0,spinTop:0},high:{n:0,hit:0,top:0,dbl:0,keep:0},today:{date:'',gain:{},stroke:{},clean:false},birds:{
  silver:{name:'シルバー文鳥',food:45,clean:35,mood:55,bond:0},gray:{name:'灰色文鳥',food:40,clean:45,mood:50,bond:0}}});
// 外から来たデータは必ずここを通し、型と範囲を確かめる
function clean(d){
  if(!d||d.version!==1||!d.birds)return null;
  const o=fresh();
  for(const k in o.birds){const b=d.birds[k];if(!b)return null;
    if(typeof b.name==='string'&&b.name.trim())o.birds[k].name=b.name.trim().slice(0,12);
    for(const s in LABEL){if(!Number.isFinite(b[s]))return null;o.birds[k][s]=Math.max(0,Math.min(100,b[s]))}}
  // 絆のない古いデータは0から始める
  const num=(v,m)=>Number.isFinite(v)?Math.max(0,Math.min(m,v)):0;
  o.pair=num(d.pair,100);for(const k in o.birds)o.birds[k].bond=num(d.birds[k].bond,100);for(const [k,m] of [['rope',999],['stage',99],['dream',999999],['walk',999999],['fps',999999],['bean',999999],['tant',999999],['mame',9999999]])o.best[k]=num(d.best?.[k],m);
  o.road.clear=Math.floor(num(d.road?.clear,3));o.road.got=o.road.got.map((_,i)=>Math.floor(num(d.road?.got?.[i],7)));   // 進んだステージと、見つけた羽（ステージごとに3枚を2進数で）
  o.bean.clear=Math.floor(num(d.bean?.clear,3));for(const [k,m] of [['star',3],['best',999999]])o.bean[k]=o.bean[k].map((_,i)=>Math.floor(num(d.bean?.[k]?.[i],m)));   // 豆苗キャッチの進みと、ステージごとの星と最高点
  o.mame.clear=Math.floor(num(d.mame?.clear,3));for(const [k,m] of [['star',3],['best',9999999]])o.mame[k]=o.mame[k].map((_,i)=>Math.floor(num(d.mame?.[k]?.[i],m)));   // 豆キャッチも同じ形
  o.tant.top=o.tant.top.map((_,i)=>Array.isArray(d.tant?.top?.[i])?d.tant.top[i].filter(v=>Number.isFinite(v)&&v>0).map(v=>Math.min(99999,Math.round(v))).sort((a,b)=>b-a).slice(0,5):[]);for(const k of ['mean','one'])o.tant[k]=num(d.tant?.[k],9999);o.best.tant=Math.max(0,...o.tant.top.flat());   // グランプリのコースごとの上位5回と、記録会の平均誤差（mean、ミリ秒。0は記録なし）、いちばん小さい誤差（one、ミリ秒に1を足した値）
  if(Number.isFinite(d.coin))o.coin=Math.floor(num(d.coin,COIN.max));for(const k in o.race)o.race[k]=Math.floor(num(d.race?.[k],COIN.max));   // コインと、レースの数、当たった数、1回でいちばん増えた枚数、ルーレットの回数と最高
  // ハイ&ローの回数、最後まで当てた数、1回の受け取りの最高、ダブルダウンの最多連勝。keep は途中で閉じた回の賞金で、ここでコインに戻す
  for(const k in o.high)o.high[k]=Math.floor(num(d.high?.[k],COIN.max));o.coin=Math.min(COIN.max,o.coin+o.high.keep);o.high.keep=0;
  if(typeof d.today?.date==='string'){o.today.date=d.today.date;for(const k of ['pair','silver','gray']){o.today.gain[k]=num(d.today.gain?.[k],CFG.bond.cap);o.today.stroke[k]=!!d.today.stroke?.[k]}o.today.clean=!!d.today.clean}
  if(Array.isArray(d.mess))o.mess=d.mess.slice(0,40).filter(m=>Array.isArray(m)&&m.length===3&&m.every(Number.isFinite)).map(([x,z,r])=>[clamp(Math.round(x),-160,160),clamp(Math.round(z),-110,110),clamp(Math.round(r),0,62)]);
  o.cleaned=num(d.cleaned,Date.now());
  if(['auto','day','night'].includes(d.mode))o.mode=d.mode;
  if(Number.isFinite(d.lastSeen))o.lastSeen=Math.min(d.lastSeen,Date.now());
  if(Number.isFinite(d.savedAt))o.savedAt=d.savedAt;
  return o;
}
let S=null,hadLocal=false,cloud=null,writing=false,dirty=false;
try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch{}
hadLocal=!!S; S=S||fresh();
function save(){
  S.savedAt=S.lastSeen=Date.now();
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}
  push();
}
async function push(){
  if(!cloud)return; dirty=true; if(writing)return; writing=true;
  while(dirty){dirty=false;try{await cloud.set(JSON.parse(JSON.stringify(S)))}catch(e){console.warn('保存できませんでした',e);break}}
  writing=false;
}
// 公開リンクで開いたときは本人専用のデータベースに保存し、端末間で共有する
async function pull(ref){
  const snap=await ref.get();
  if(!snap.exists)return snap.metadata?.fromCache?null:'empty';
  return clean(snap.data())||'empty';
}
function adopt(d){S=d;const h=catchUp();drawMess();refresh();return h}
async function connect(){
  try{
    if(!window.claude?.use)return;
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    const id=await user?.id(); if(!db||!id)return;
    const ref=db.doc('data/users/'+id+'/save'), d=await pull(ref);
    if(d===null)return;                         // 確かな返事がないうちは上書きしない
    cloud=ref;
    if(d!=='empty'&&(!hadLocal||d.savedAt>S.savedAt)){const h=adopt(d);say(awayText(h))}else push();
  }catch(e){console.warn('データベースを使えません',e)}
  where();
}
const where=()=>$('#where').textContent=cloud?'保存先: あなたのアカウント（スマートフォンとPCで共有）':'保存先: '+(window.APP?'このアプリの中だけ（この端末）':'このブラウザの中だけ');

/* ===== 3. 時間の経過 ===== */
const nightAt=t=>{const h=new Date(t).getHours();return h<CFG.day[0]||h>=CFG.day[1]};
const isNight=()=>S.mode==='night'||(S.mode==='auto'&&nightAt(Date.now()));
function dayHours(a,b){                         // a〜bのうち、起きていた時間だけを数える
  b=Math.min(b,a+14*864e5);let sum=0;
  for(let t=a;t<b;t+=6e5)if(!nightAt(t))sum+=Math.min(6e5,b-t);
  return sum/36e5;
}
function catchUp(){
  const now=Date.now(),away=Math.max(0,now-S.lastSeen)/36e5,h=away?dayHours(S.lastSeen,now):0;
  for(const b of Object.values(S.birds))for(const k in LABEL)if(b[k]>CFG.floor)b[k]=Math.max(CFG.floor,b[k]-CFG.decay[k]*h*(k==='clean'&&S.mess.length>=MESS.dirty?1.5:1));
  if(away>.1||document.hidden){awayMess(h);drawMess()}
  S.lastSeen=now;return away;
}
const awayText=h=>isNight()?'2羽は眠っています':h<.5?'2羽がこちらに気づきました':h<4?'ブランコでくっついて寝ていました':h<14?'ならんで羽づくろいをしていました':'2羽でずっと外をながめていました';


/* ===== 4. 立体の舞台 ===== */
const R=new THREE.WebGLRenderer({canvas:$('#stage'),antialias:true,powerPreference:'high-performance'});
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.5,60);
{const e=new THREE.Scene();e.background=lin('#8d8072');for(const [x,y,z,w,h,i] of [[-4,3,2,4,4,5.4],[4,2,3,2,3,1.5],[0,6,0,5,5,1.8]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i*.95),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)}
 scene.environment=new THREE.PMREMGenerator(R).fromScene(e,.03).texture}
const sun=new THREE.DirectionalLight(0xffffff,1.5);sun.position.set(-3.4,6.2,5);sun.target.position.set(0,1.9,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.028;sun.shadow.bias=-.0004;sun.shadow.radius=3;
Object.assign(sun.shadow.camera,{left:-3,right:3,top:3.4,bottom:-3.2,near:1,far:16});scene.add(sun,sun.target);
const C=buildCage(scene),B={silver:new Bird('silver',scene),gray:new Bird('gray',scene)};
// 時間帯の光：昼、夕方、夜
const SKY={day:{sun:'#fff0dc',i:1.5,room:'#ffffff',ex:1,env:1},eve:{sun:'#ffb877',i:1.55,room:'#f2bd8d',ex:.95,env:.72},night:{sun:'#9fb4ea',i:.6,room:'#303858',ex:.95,env:.24},dream:{sun:'#ffe4cc',i:1.45,room:'#ffffff',ex:1,env:.95}};
const mood={i:1.5,ex:1,env:1,sun:lin('#fff0dc'),room:new THREE.Color('#ffffff')};
function sky(k){const h=new Date().getHours(),s=SKY[high?'hlounge':race?'r'+race.look:film?film.sky:tant?tant.show?'tshow':'t'+tant.look:bean?'b'+bean.look:mame?'b'+mame.look:walk?walk.sky:dream?'dream':cl?'day':isNight()?'night':S.mode==='auto'&&h>=16?'eve':'day'];
  for(const q of ['i','ex','env'])mood[q]=mixN(mood[q],s[q],k);mood.sun.lerp(lin(s.sun),k);mood.room.lerp(new THREE.Color(s.room),k);
  sun.intensity=mood.i;sun.color.copy(mood.sun);R.toneMappingExposure=mood.ex;C.room.color.copy(mood.room);
  if(Math.abs(envNow-mood.env)>.004){envNow=mood.env;for(const m of mats)m.envMapIntensity=m.userData.e*envNow}}
const mats=new Set();let envNow=-1;scene.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m){m.userData.e=m.envMapIntensity;mats.add(m)}});
// カメラ：全体、または1羽に寄る
const view={mode:'all',care:null,c:V(0,2,0),d:12,up:.045};
function camera(dt){
  if(view.fixed?.free){cam.position.copy(view.fixed.free.p);cam.lookAt(view.fixed.free.t);return}
  const a=cam.aspect,t=Math.tan(cam.fov*Math.PI/360),fit=(w,h)=>Math.max(w/2/(t*a),h/2/t);
  let c=V(0,1.98,0),d=fit(3.62,5.05)+1.2;const near=view.fixed?null:view.care||(view.mode!=='all'?{b:[view.mode]}:null);
  if(near){c=V(0,0,0);for(const k of near.b)c.add(B[k].pos);c.divideScalar(near.b.length);c.y+=.5;if(near.b.length>1){c.x*=.6}d=fit(near.w||1.75,near.h||1.7)+Math.max(.3,c.z);c.x=clamp(c.x,-1.1,1.1)}
  if(view.fixed){c=view.fixed.c.clone();d=fit(view.fixed.w,view.fixed.h)+.6}
  const k=dt<0||calm.matches?1:1-Math.exp(-2.6*dt);view.c.lerp(c,k);view.d=mixN(view.d,d,k);view.up=mixN(view.up,near?.up||.045,k);
  if(view.fixed?.flat){cam.position.set(c.x,c.y+(view.fixed.up||0)*d,d);cam.lookAt(c);return}
  cam.position.set(view.c.x*.86,view.c.y+view.d*view.up,view.d+view.c.z*.4);cam.lookAt(view.c.x,view.c.y,view.c.z)}
let ratio=Math.min(devicePixelRatio||1,2.5);
function size(){const m=$('main'),w=m.clientWidth,h=m.clientHeight;R.setPixelRatio(ratio);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();camera(-1)}
new ResizeObserver(size).observe($('main'));

/* ===== 5. 動きの進行：1羽ずつ独立した筋書きを持ち、新しい筋書きが始まると前のものは止まる ===== */
const STOP=Symbol(),timers=[];let clock=0;
class Actor{
  constructor(k){this.k=k;this.b=B[k];this.turn=0;this.free=false;this.move=null;this.on=null}
  get o(){return A[this.k==='silver'?'gray':'silver']}
  // 筋書きの中で使う待ち時間。途中で別の筋書きに変わっていたら中断する
  tools(){const me=++this.turn;this.free=false;this.move=null;const a=this;return s=>new Promise((ok,no)=>timers.push({t:clock+s,f:()=>me===a.turn?ok():no(STOP)}))}
  set(o){Object.assign(this.b.want,o)}
  calm(){this.set({tilt:0,roll:0,crouch:0,hp:0,hr:0,open:0,fluff:0,shut:0,gape:0,tail:0});this.b.nib=this.b.shake=0;this.b.air=0}
  // p0からp1へ弧を描いて移動する
  async leap(w,to,fly){const b=this.b,p0=b.pos.clone(),p1=to.isVector3?to:V(to.x,to.y,to.z),dist=p0.distanceTo(p1),T=fly?.34+.24*dist:.2+.12*dist;
    const dx=p1.x-p0.x,dz=p1.z-p0.z;if(Math.hypot(dx,dz)>.2)this.set({yaw:clamp(Math.atan2(dx,dz),-1.7,1.7)});
    this.set({crouch:1,hp:fly?-.1:.1,hy:0,hr:0});await w(fly?.17:.09);
    sfx(fly?'flap':'hop',this.k);this.on=null;this.set({crouch:0,open:fly?1:0,tilt:fly?.55:.12,hp:fly?-.35:0});
    this.move={p0,p1,T,t:0,h:fly?.16+.16*dist:.09+.1*dist,fly};await w(T);
    this.move=null;b.pos.copy(p1);b.air=0;if(fly)sfx('land',this.k);this.set({open:0,tilt:0,crouch:.7,hp:0});if(!to.isVector3){this.spot=to;this.on=to.on}
    if(this.on==='s')swing.v+=dz>=0?1:-1;await w(.12);this.set({crouch:0})}
  async go(w,s){if(this.spot===s&&this.on)return;const from=this.spot;this.spot=s;const b=this.b;
    if(from&&from.on===s.on&&this.on&&Math.abs(s.x-b.pos.x)<1.5){const n=Math.max(1,Math.round(Math.abs(s.x-b.pos.x)/.34)),x0=b.pos.x,z0=b.pos.z;for(let i=1;i<=n;i++){await this.leap(w,i<n?V(mixN(x0,s.x,i/n),s.y,mixN(z0,s.z,i/n)):s,false);this.on=s.on}}
    else await this.leap(w,s,true);
    this.set({yaw:s.on==='f'?rnd(-.7,.7):rnd(-.45,.45)});await w(.3)}
}
const A={silver:new Actor('silver'),gray:new Actor('gray')},ACT2=[A.silver,A.gray];
const swing={a:0,v:0};
const spot=id=>SPOTS.find(s=>s.id===id);
const near=(a,b)=>a.on===b.on&&Math.abs(a.x-b.x)<.5;
const openSpots=(a,f=()=>true)=>SPOTS.filter(s=>s!==a.spot&&f(s)&&!(a.o.spot&&near(s,a.o.spot)));
const nm=k=>S.birds[k].name;
let lastSay=-99;// 句読点の後ろだけで折り返せるように、区切りを入れて表示する
const say=t=>{$('#msg').replaceChildren(...(t.match(/[^。、]+[。、]*|[。、]+/g)||[]).flatMap(q=>[q,document.createElement('wbr')]));lastSay=clock}, murmur=t=>{if(!busy&&clock-lastSay>7)say(t)};

// --- 自由行動 ---
const LIFE={
  async move(a,w){const s=pick(openSpots(a,s=>s.on!=='f'));if(s)await a.go(w,s)},
  async look(a,w){for(let i=0;i<3;i++){a.set({hy:rnd(-1.1,1.1),hr:rnd(-.3,.3),hp:rnd(-.2,.15)});await w(rnd(.5,1.3))}if(Math.random()<.4){a.set({yaw:0,hy:0,hp:0});await w(.4);a.set({hr:pick([-.45,.45])});murmur(`${nm(a.k)}が首をかしげてこちらを見ています`);await w(1.6)}},
  async preen(a,w){murmur(`${nm(a.k)}が羽づくろいをしています`);const s=pick([1,-1]);a.set({fluff:.7});
    for(const [hy,hp,hr] of [[s*.45,1.35,0],[s*1.5,1.1,s*.3],[-s*.9,1.25,0]]){a.set({hy,hp,hr,shut:.55});await w(.45);a.b.nib=1;sfx('preen',a.k);await w(rnd(1.2,2.4));a.b.nib=0;a.set({hp:.2,shut:0});await w(.3)}
    a.set({hy:0,hp:0,hr:0});a.b.shake=1;sfx('shake',a.k);await w(.45);a.b.shake=0},
  async eat(a,w){const s=spot('a0');if(a.o.spot&&near(s,a.o.spot))return;await a.go(w,s);murmur(`${nm(a.k)}が餌入れをのぞいています`);a.set({yaw:-1.5,hy:0});await w(.4);await peck(a,w,3,{tilt:.34,hp:.86})},
  async drink(a,w){const s=spot('a3');if(a.o.spot&&near(s,a.o.spot))return;await a.go(w,s);murmur(`${nm(a.k)}が水を飲んでいます`);a.set({yaw:1.5,hy:0});await w(.4);for(let i=0;i<3;i++){a.set({tilt:.36,hp:.84});await w(.35);sfx('drink',a.k);await w(.2);a.set({tilt:-.06,hp:-.5});await w(.7)}},
  async swing(a,w){const s=pick(openSpots(a,s=>s.on==='s'));if(!s)return;await a.go(w,s);murmur(`${nm(a.k)}がブランコで遊んでいます`);for(let i=0;i<5;i++){swing.v+=(swing.v>=0?1:-1)*.55;a.set({tilt:i%2?.12:-.08,hy:rnd(-.5,.5)});await w(1.15)}},
  async floor(a,w){const s=pick(openSpots(a,s=>s.on==='f'));if(!s)return;await a.go(w,s);murmur(`${nm(a.k)}が床で餌をさがしています`);for(let i=0;i<2;i++){await peck(a,w,2,{tilt:.62,hp:1.15});a.set({yaw:rnd(-1,1)});await w(.4);const p=a.b.pos.clone();p.x=clamp(p.x+rnd(-.25,.25),-1.3,1.3);await a.leap(w,p,false);a.on='f'}},
  async stretch(a,w){const s=pick([1,-1]);a.set({open:.55,tilt:.3,roll:s*.12,tail:-.5,hp:-.1});await w(1.3);a.calm();await w(.4)},
  async doze(a,w){a.set({fluff:1,shut:1,hp:.22,hy:0,yaw:0});murmur(`${nm(a.k)}がうとうとしています`);await w(rnd(4,8))},
  // もう1羽のとなりへ行く。相手も休んでいれば、寄り添う
  async visit(a,w){const o=a.o,t=o.spot;if(!o.free||!o.on||t.on==='f')return LIFE.move(a,w);
    const d=o.b.pos.x>(t.on==='a'?0:t.on==='b'?-.92:.74)?-1:1,x=o.b.pos.x+d*.56,s={id:'v',on:t.on,x,y:t.y,z:t.z};
    await a.go(w,s);if(!o.on||o.spot!==t||Math.abs(o.b.pos.x-x)>.7)return;
    await duo(a,w,async(o,wo,w)=>{const L=d<0?a:o,Rr=d<0?o:a;a.set({yaw:0});o.set({yaw:0});L.set({roll:-.1,hy:.5});Rr.set({roll:.1,hy:-.5});murmur(`${nm(a.k)}が${nm(o.k)}に寄り添いました`);voice(a.k,'ku');await w(1.4);
      if(Math.random()<.45+S.pair/250){Rr.set({shut:1,hp:.1,hr:-.15,fluff:.8});L.set({hy:1.15,hp:.25});L.b.nib=1;await w(2.6);L.b.nib=0}
      for(const q of [a,o])q.set({fluff:1,shut:1,hp:.2});L.set({hy:.25,hr:-.18});Rr.set({hy:-.25,hr:.18});voice(o.k,'ku');await w(rnd(8,13))})}
};
// 2羽で行う動き。どちらかが呼ばれたら、残りの1羽は自由行動に戻る
async function duo(a,w,fn){const o=a.o,wo=o.tools(),to=o.turn,ta=a.turn;o.calm();
  try{await fn(o,wo,s=>w(s).then(()=>{if(o.turn!==to)throw STOP}))}
  catch(e){if(e===STOP&&a.turn===ta&&!busy&&!isNight())a.live();throw e}
  finally{if(o.turn===to&&!busy&&!isNight())o.live()}}
const ready=a=>a.o.free&&a.o.on;
Object.assign(LIFE,{
  async greet(a,w){await a.go(w,spot(a.k==='silver'?'a1':'a2'));a.set({yaw:0,hy:0});murmur(`${nm(a.k)}が出迎えてくれました`);for(let i=0;i<2;i++){sfx('pi',a.k);a.set({gape:1,hp:-.15,crouch:.5});await w(.16);a.set({gape:0,hp:0,crouch:0});await w(.3)}a.set({hr:.35});await w(1.6)},
  async peek(a,w){const s=pick(openSpots(a,s=>s.on==='f'));if(!s)return;await a.go(w,s);a.set({yaw:0,hy:0,hp:-.25});murmur(`${nm(a.k)}が手前まで来て、こちらを見上げています`);await w(1.4);a.set({hr:.4});await w(1.2);a.set({hr:-.3});await w(1.2)},
  async mirror(a,w){if(!ready(a))return LIFE.look(a,w);await duo(a,w,async(o,wo,w)=>{for(const q of [a,o])q.set({yaw:0,hy:0,hp:0});await w(.6);murmur('2羽がそろって首をかしげています');for(const r of [.45,-.45,.45]){for(const q of [a,o])q.set({hr:r});await w(1)}})},
  async chase(a,w){if(!ready(a))return LIFE.move(a,w);await duo(a,w,async(o,wo,w)=>{murmur('2羽で追いかけっこをしています');voice(a.k,'kyuru');const ids=pick([['a3','s1','b0','a0'],['b0','s0','a3','a1'],['a0','s1','a2','b1']]);
    const run=async(q,t,d,list)=>{await t(d);for(const id of list){await q.leap(t,q.spot=spot(id),true);await t(.12)}};await both(run(a,w,.01,ids),run(o,wo,.75,ids.slice(0,-1)));for(const q of [a,o])q.set({yaw:0});await w(1)})},
  async ride(a,w){if(!ready(a))return LIFE.swing(a,w);await duo(a,w,async(o,wo,w)=>{const l=a.b.pos.x<o.b.pos.x?a:o,go=(q,t,d)=>t(d).then(()=>q.go(t,spot(q===l?'s0':'s1')));await both(go(a,w,.01),go(o,wo,.6));for(const q of [a,o])q.set({yaw:0});murmur('ブランコをいっしょに揺らしています');for(let i=0;i<7;i++){swing.v+=(swing.v>=0?1:-1)*.7;for(const q of [a,o])q.set({tilt:i%2?.14:-.1});await w(1.1)}})},
  async ball(a,w){if(!ready(a))return LIFE.doze(a,w);await duo(a,w,async(o,wo,w)=>{const p=(q,t)=>{const l=q.k==='silver';return q.go(t,{...spot(l?'b0':'b1'),x:l?-1.17:-.7})};await both(p(a,w),p(o,wo));
    for(const q of [a,o]){const s=q.k==='silver'?1:-1;q.set({yaw:0,roll:-s*.13,hy:s*.7,hp:.45,hr:-s*.2,fluff:1.5,shut:1,crouch:1})}murmur('ひとつの毛玉になって眠っています');await w(11)})}
});
// --- 絆 ---
const ups=[];                                   // 届いたばかりのしぐさ
function today(){const d=new Date(),t=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');if(S.today.date!==t)S.today={date:t,gain:{},stroke:{},clean:false};return S.today}
function grow(k,n){const t=today(),got=t.gain[k]||0,add=Math.min(n,CFG.bond.cap-got),was=k==='pair'?S.pair:S.birds[k].bond,now=Math.min(100,was+add);if(add<=0||now===was)return 0;
  t.gain[k]=got+now-was;if(k==='pair')S.pair=now;else S.birds[k].bond=now;
  for(const [v,x] of GROW[k==='pair'?'pair':'own'])if(was<v&&now>=v)ups.push({k,v,x});return now-was}
// 新しいしぐさを知らせ、2羽のしぐさはその場で見せる
function reveal(){if(!ups.length||isNight()||busy)return;const u=ups.splice(0),p=u.find(q=>q.k==='pair'),q=p||u[0];sfx('bond');say(`${q.k==='pair'?'2羽の仲':nm(q.k)+'との絆'}が深まりました。新しいしぐさ「${q.x}」`);
  if(p){const a=A.silver,w=a.tools();A.gray.tools();a.calm();A.gray.calm();A.gray.free=true;guard((async()=>{await w(1.2);await LIFE[{20:'mirror',50:'chase',80:'ride',100:'ball'}[p.v]](a,w);a.live()})())}}
async function peck(a,w,n,pose){for(let i=0;i<n;i++){a.set(pose);await w(.32);a.b.nib=.7;sfx('peck',a.k);await w(rnd(.35,.7));a.b.nib=0;a.set({hp:pose.hp-.7});await w(rnd(.25,.6))}a.set({tilt:0,hp:0})}
const guard=p=>p.catch(e=>{if(e!==STOP)console.error(e)});
Actor.prototype.live=function(first){const w=this.tools(),a=this;a.calm();guard((async()=>{
  await w(rnd(.2,1.4));if(first){await LIFE[first](a,w);a.calm()}
  for(;;){a.free=true;await w(rnd(...CFG.rest[a.k])*(calm.matches?2:1));a.free=false;
    const g={...CFG.life[a.k]},s=S.birds[a.k];if(s.food<CFG.low)g.eat*=2.5;if(s.clean<CFG.low)g.preen*=2;if(new Date().getHours()>=16){g.doze*=1.6;g.visit*=1.6}
    g.visit*=1+S.pair/60;for(const [n,b] of [['mirror',20],['chase',50],['ride',80],['ball',100]])if(S.pair>=b)g[n]=1.3;if(s.bond>=50)g.peek=1.4;
    let r=Math.random()*Object.values(g).reduce((x,y)=>x+y),k;for(k in g)if((r-=g[k])<0)break;
    if(clock>=(a.poopAt??=clock+rnd(15,60))){a.poopAt=clock+rnd(...MESS.wait);if(a.on&&S.mess.length<MESS.max)k='poop'}
    a.calm();await LIFE[k](a,w);a.calm();a.free=true;await w(.1);if(Math.random()<(a.k==='silver'?.4:.25)){voice(a.k,pick(['pi','chi','yobu']));if(Math.random()<.4+S.pair/250){const o=a.o;timers.push({t:clock+rnd(.35,.7),f:()=>{if(o.free&&!busy&&!isNight())voice(o.k,pick(['pi','chi']))}})}}}})())};
Actor.prototype.sleep=function(){const w=this.tools(),a=this,l=a.k==='silver';a.calm();guard((async()=>{await w(l?.2:.7);await a.go(w,{...spot(l?'b0':'b1'),x:l?-1.2:-.66});a.set({yaw:0,roll:l?-.07:.07,hy:l?.3:-.3,hp:.3,fluff:1,shut:1})})())};
let busy=false;
function resume(){for(const a of ACT2)isNight()?a.sleep():a.live()}
function show(p,on){if(on&&!p.userData.on)sfx('put');p.userData.on=on;if(on)p.visible=true}
function clear(){for(const p of C.props)show(p,false);for(const k in B)B[k].want.wet=0;view.care=null}
// お世話は2羽を同時に動かす筋書き
async function care(fn){if(busy)return;busy=true;lock();const w=A.silver.tools(),w2=A.gray.tools();for(const a of ACT2)a.calm();
  await guard(fn(w,w2));busy=false;clear();lock();refresh();resume();reveal()}
const give=(k,e)=>{for(const s in e)S.birds[k][s]=Math.min(100,S.birds[k][s]+e[s])};
// ミニゲームを1回終えるごとに呼ぶ。2羽のおなかが減り、実際に減ったら true を返す
const tire=()=>{let cut=false;for(const b of Object.values(S.birds))for(const s in CFG.play)if(b[s]>CFG.floor){b[s]=Math.max(CFG.floor,b[s]-CFG.play[s]);cut=true}return cut};
const both=(...f)=>Promise.all(f);
const CARE={
  eat:kind=>async(w,w2)=>{const seed=kind==='seed',W={silver:w,gray:w2},lead=seed?'silver':'gray',who=[lead,A[lead].o.k],hungry=who.filter(k=>S.birds[k].food<CFG.full);
    show(seed?C.dish:C.leaf,true);view.care=seed?{b:['silver','gray'],w:2.7,h:2.3,up:.42}:{b:['silver','gray'],w:2.1,h:2};say(seed?'シードを持ってきました':'小松菜を持ってきました');
    const P=seed?{silver:V(-.66,.07,.66),gray:V(.66,.07,.66)}:{silver:V(-.5,1,0),gray:V(.42,1,0)};
    const at=async(k,d)=>{await W[k](d);const a=A[k];a.spot={id:'c',on:seed?'f':'a',x:P[k].x,y:P[k].y,z:P[k].z};await a.leap(W[k],a.spot,true);a.set({yaw:(k==='silver'?1:-1)*(seed?1.57:1.25)});await W[k](.35);
      if(!hungry.includes(k)){a.set({hy:k==='silver'?-1:1});voice(k,'chi');return}
      say(`${nm(k)}が${k===hungry[0]?'さっそく':'続いて'}食べています`);for(let i=0;i<5;i++)await peck(a,W[k],1,seed?{tilt:.55,hp:1}:{tilt:.12,hp:.12+.1*(i%3)})};
    await both(at(lead,.5),at(who[1],1.7));for(const k of hungry){give(k,CFG.effect[kind]);grow(k,CFG.bond.eat.own)}if(hungry.length===2)grow('pair',CFG.bond.eat.pair);coin(hungry.length*COIN.eat||COIN.little);save();
    say(!hungry.length?'2羽ともおなかがいっぱいです':hungry.length===2?'2羽とも満足そうです':`${nm(hungry[0])}は満足そうです。${nm(A[hungry[0]].o.k)}はもういらないようです`);
    for(const k of hungry)A[k].set({fluff:.8,hy:0,hp:0,yaw:0});await w(1.8)},
  bath:async(w,w2)=>{const who=['silver','gray'].filter(k=>S.birds[k].clean<CFG.full),W={silver:w,gray:w2};show(C.tub,true);view.care={b:['silver','gray'],w:2.5,h:2.3,up:.36};say('水浴びの用意ができました');
    const wash=async k=>{const a=A[k],q=W[k],sv=k==='silver',x=sv?-.36:.36;await q(sv?.8:.6);
      if(!who.includes(k)){a.set({hy:sv?-1:1});return}
      if(!sv){a.spot={id:'c',on:'f',x:1.22,y:.07,z:.5};await a.leap(q,a.spot,true);a.set({yaw:-1.3,hp:.4});if(who.length>1)say(`${nm(k)}は少し様子を見ています`);await q(1.6)}
      a.spot={id:'c',on:'f',x,y:.1,z:.66};await a.leap(q,a.spot,true);splash(a.b.pos,sv?34:14);a.set({wet:1,yaw:sv?.5:-.5});say(sv?`${nm(k)}が勢いよく飛び込みました`:`${nm(k)}も入りました`);await q(.4);
      for(let i=0;i<(sv?6:4);i++){a.set({hp:1.1,tilt:.35,crouch:1,open:.35});a.b.shake=.8;splash(a.b.pos,sv?16:7);await q(.5);a.set({hp:-.2,tilt:-.05,crouch:.3,open:.15});a.b.shake=.25;await q(.38)}
      a.b.shake=0;a.calm();a.set({wet:1});a.spot=spot(sv?'a1':'a2');await a.leap(q,a.spot,true);a.set({yaw:0});a.b.shake=1;sfx('shake',a.k);splash(a.b.pos,12);await q(.9);a.b.shake=0;a.set({wet:0,fluff:1.3,shut:.7})};
    await both(wash('silver'),wash('gray'));for(const k of who)give(k,CFG.effect.bath);if(who.length===2)grow('pair',CFG.bond.bath.pair);coin(who.length*COIN.bath||COIN.little);save();show(C.tub,false);
    say(!who.length?'2羽とも、今は入りたくないようです':'ふっくら、きれいになりました');await w(2.4)},
  hand:k=>async(w,w2)=>{const a=A[k],q=k==='silver'?w:w2,sv=k==='silver',tip=V(-.1,1.55,1.5);
    C.hand.position.copy(tip);show(C.hand,true);say(`${nm(k)}に手を差し出しました`);view.care={b:[k],w:2,h:2};await q(.9);
    const happy=S.birds[k].mood>=CFG.full;if(happy&&Math.random()<CFG.shy){a.set({hy:sv?-1.2:1.2});say(`${nm(k)}は、今はそこにいたいようです`);coin(COIN.little);save();voice(k,'kyuru');await q(2);return}
    const lv=S.birds[k].bond;if(!sv&&lv<50){a.set({yaw:0,hr:.4});say(`${nm(k)}は少し迷っています`);await q(1.1);a.set({hr:-.35});await q(.9)}
    a.spot={id:'c',on:'h',x:tip.x+.22,y:tip.y+.085,z:tip.z};await a.leap(q,a.spot,true);view.care={b:[k],w:1.5,h:1.5};a.set({yaw:-.25,hy:.1});say(sv?`${nm(k)}がすぐに飛び乗りました`:`${nm(k)}がそっと乗りました`);voice(k,sv?'pi':'chi');await q(1.3);
    give(k,CFG.effect.hand);grow(k,CFG.bond.hand.own);coin(happy?COIN.handFull:COIN.hand);save();a.set({hr:.35});await q(.9);
    const o=a.o,ow=sv?w2:w,join=S.birds[o.k].bond>=50;
    if(join){o.spot={id:'c',on:'h',x:tip.x+.8,y:tip.y+.09,z:tip.z};view.care={b:['silver','gray'],w:2.1,h:1.8};await o.leap(ow,o.spot,true);o.set({yaw:-.4});say(`${nm(o.k)}も自分から乗ってきました`);await q(1.5)}
    if(sv){a.set({hr:0});say('指を軽くつついています');await peck(a,q,3,{tilt:.35,hp:1.2})}
    if(lv>=100){a.set({shut:1,roll:.2,hp:.75,hr:.5,hy:-.35,tilt:.2});say(`${nm(k)}が指に頬をすり寄せています`);await q(2.6);a.set({roll:0,tilt:0,hy:0})}
    if(join)o.set({fluff:1.1,shut:1,hp:.15});
    a.set({fluff:1.1,shut:1,hr:.1,hp:.15,crouch:lv>=80?1:0});say(lv>=80?`${nm(k)}は手の上で眠ってしまいました`:sv?'手の上でくつろいでいます':'手のぬくもりで、うとうとしています');await q(lv>=80?6:3.4);a.calm();view.care=null;const back=[a.leap(q,spot(sv?'a1':'a2'),true)];if(join){o.calm();back.push(ow(.3).then(()=>o.leap(ow,spot(sv?'a2':'a1'),true)))}await both(...back);show(C.hand,false);await q(.5)}
};
// --- 触ったとき ---
function touch(k){
  if(busy)return;if(isNight()){say(`${nm(k)}はぐっすり眠っています`);return}
  const a=A[k],w=a.tools();a.calm();view.care={b:[k]};
  guard((async()=>{if(!a.on)await a.leap(w,openSpots(a,s=>s.on==='a')[0],true);
    a.set({yaw:0,hy:0});if(k==='silver'){say(`${nm(k)}が「ピッ」と鳴きました`);await w(.3);for(let i=0;i<2;i++){sfx('pi',a.k);a.set({gape:1,hp:-.15,crouch:.4});await w(.16);a.set({gape:0,hp:0,crouch:0});await w(.3)}a.set({hr:.4});await w(1.6)}
    else{voice(k,'yobu');a.set({hr:-.42});say(`${nm(k)}がじっと見ています`);await w(2.2)}view.care=null;a.live()})())}
function stroke(k){
  if(busy||isNight()||!A[k].on)return;const a=A[k],w=a.tools();a.calm();view.care={b:[k]};
  guard((async()=>{a.set({yaw:0,shut:1,fluff:1.2,hp:.25,hr:.15});say(`${nm(k)}は気持ちよさそうに目を閉じました`);voice(k,'ku');if(!today().stroke[k]){S.today.stroke[k]=true;grow(k,CFG.bond.stroke.own);coin(COIN.stroke);save()}await w(3);view.care=null;a.live();reveal()})())}
function splash(p,n){sfx('splash');if(calm.matches)n=Math.ceil(n/3);for(const d of C.dl){if(n<=0)break;if(d.l>0)continue;n--;d.l=rnd(.5,1);d.p.set(p.x+rnd(-.2,.2),p.y+rnd(.2,.4),p.z+rnd(-.1,.2));d.v.set(rnd(-1.4,1.4),rnd(1.2,3.2),rnd(-.6,1.3))}}

/* ===== 6. 毎フレームの更新 ===== */
const O=new THREE.Object3D();
function step(dt){
  clock+=dt;for(let i=timers.length-1;i>=0;i--)if(timers[i].t<=clock){const t=timers.splice(i,1)[0];t.f()}
  swing.v+=(-9*swing.a-.55*swing.v)*dt;swing.a+=swing.v*dt;swing.a=clamp(swing.a,-.3,.3);C.swing.rotation.x=swing.a*.6;C.swing.updateMatrixWorld();
  if(dream)dreamTick(dt);if(walk)walkTick(dt);if(bean)beanTick(dt);if(mame)mameTick(dt);if(film)filmTick(dt);if(tant)tantTick(dt);if(race)raceTick(dt);if(high)highTick(dt);gameMsg();if(cl)cleanTick(dt);messTick(dt);
  for(const a of ACT2){const b=a.b,m=a.move;
    if(m){m.t=Math.min(m.T,m.t+dt);const t=m.t/m.T,e=m.fly?sstep(0,1,t)*.6+t*.4:t;b.pos.lerpVectors(m.p0,m.p1,e);b.pos.y+=Math.sin(Math.PI*t)*m.h;if(m.fly)b.pos.z+=Math.sin(Math.PI*t)*.22;b.air=Math.min(1,Math.sin(Math.PI*t)*3)*(m.fly?1:.4);if(m.fly){b.flap+=dt*70;if(t>.72)a.set({tilt:-.25,hp:.1})}}
    else if(a.on==='s'){const x=b.pos.x-.74,L=CAGE.H-(2.42-.02+.32*Math.pow(Math.abs(x)/.6,3)),r=swing.a*.6;b.pos.y=CAGE.H-L*Math.cos(r);b.pos.z=.1-L*Math.sin(r)}
    b.update(dt)}
  for(const p of C.props){const u=p.userData;u.k=clamp(u.k+(u.on?dt*2.6:-dt*3.4));const e=1-Math.pow(1-u.k,3);p.visible=u.k>0;if(p===C.hand)p.position.x=-.1+(1-e)*3.4;else{p.scale.set(e,e,e*(p===C.tub?.72:1));if(!e)p.visible=false}}
  C.dl.forEach((d,i)=>{if(d.l>0){d.l-=dt;d.v.y-=9*dt;d.p.addScaledVector(d.v,dt)}O.position.copy(d.p);O.scale.setScalar(d.l>0?1:0);O.updateMatrix();C.drops.setMatrixAt(i,O.matrix)});C.drops.instanceMatrix.needsUpdate=true;
  if(C.tub.visible){C.water.position.y=.215+Math.sin(clock*9)*.004}
  sky(1-Math.exp(-(dream||walk||bean||mame||tant||race||high||film||cl?9:1.6)*dt));fcam?applyFcam():cl?cutCam(cl.t):camera(dt);placeBubble();soundTick();
}
const draw=()=>{if(cl&&cl.t>11.3&&cl.t<22)mirror();if(POST.on)POST.render();else R.render(scene,cam)};
// 重い端末では、解像度と羽毛の層を減らして滑らかさを保つ
let last=0,slow=0,seen=0;
function frame(t){requestAnimationFrame(frame);if(document.hidden){last=0;return}
  const dt=last?Math.min(.05,(t-last)/1000):.016,raw=last?t-last:16;last=t;step(dt);draw();
  if(raw<400){seen++;if(raw>27)slow++}
  if(seen>=90){if(slow>50){if(ratio>1.1){ratio=Math.max(1,ratio*.75);size()}else for(const k in B)for(const s of B[k].shells)s.count=Math.max(7,s.count-3)}seen=slow=0}}
const P3=V(0,0,0);
function screen(v){P3.copy(v).project(cam);const m=$('main');return[(P3.x+1)/2*m.clientWidth,(1-P3.y)/2*m.clientHeight]}
let want=null;
function placeBubble(){const e=$('#bubble');placeDream();if(!want){e.hidden=true;return}const [x,y]=screen(B[want.k].headPoint()),m=$('main').clientWidth;e.hidden=busy||!$('#dream').hidden;e.style.transform=`translate(${clamp(x,76,m-76)}px,${Math.max(100,y-8)}px) translate(-50%,-100%)`}
function bubble(){want=null;if(!isNight())for(const k in S.birds)for(const s in LABEL){const v=S.birds[k][s];if(v<CFG.low&&(!want||v<want.v))want={k,s,v}}if(want)$('#bubble').textContent=WANT[want.s];else if(!isNight()&&S.mess.length>=MESS.dirty){want={k:'gray'};$('#bubble').textContent='掃除してほしい'}}
function lock(){for(const b of document.querySelectorAll('#acts button'))b.disabled=busy}
// 2羽がくっついて眠っている間は、夢の入り口を出す
let nap=0,napT=0;
function placeDream(){const e=$('#dream'),[a,b]=ACT2,p=a.b.pos,q=b.b.pos,on=!busy&&$('#choice').hidden&&a.b.want.shut===1&&b.b.want.shut===1&&!a.move&&!b.move&&Math.abs(p.x-q.x)<.75&&Math.abs(p.y-q.y)<.2&&Math.abs(p.z-q.z)<.3;
  nap=on?nap+clock-napT:0;napT=clock;e.hidden=nap<1;if(e.hidden)return;const [x,y]=screen(V((p.x+q.x)/2,p.y+1.02,p.z)),m=$('main').clientWidth;e.style.transform=`translate(${clamp(x,96,m-96)}px,${Math.max(118,y-14)}px) translate(-50%,-100%)`}
