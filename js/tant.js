/* ミニゲーム集「文鳥探偵団」の規則。画面とは切り離してあり、単独で試せる（見た目は tant-view.js、各ゲームは tant-games.js）
   事件ごとに、ルーレットで選んだ短いゲームをこなして手がかりを集め、最後に犯人を撮影する。
   d は難しさで、0がいちばん易しく1がいちばん難しい。r は 0〜1 の乱数を返す関数。 */
const TANT={
  lives:3, start:500, speed:300,                                      // 失敗できる回数、クリアの点、残り時間の点（最大）
  // 事件。need=集める手がかり、d=難しさの範囲、item=消えたおやつ、look=舞台（豆苗キャッチと同じ物を使う）
  cases:[{name:'消えた粟の穂',tag:'粟の穂',look:'morning',item:'awa',need:4,d:[0,.34]},{name:'消えた豆苗',tag:'豆苗',look:'noon',item:'sprout',need:5,d:[.3,.66]},{name:'消えた金の豆苗',tag:'金の豆苗',look:'night',item:'gold',need:6,d:[.6,1]},
    {name:'シャッター記録会',tag:'記録会',look:'noon',rec:true}],
  // 記録会の10枚。[走る速さ, すき間の幅]。文鳥の背の高さが1。許される誤差は「幅÷2÷速さ」秒で、0.13秒から0.016秒まで狭まる
  rec:[[5.6,1.5],[6,1.25],[6.4,1.05],[6.8,.9],[7.2,.76],[7.6,.64],[8,.54],[8.4,.45],[8.8,.37],[9.2,.3]],
  miss:200,                                                          // 写らなかった写真は、この誤差（ミリ秒）として平均に入れる
  chase:3,                                                           // 犯人との対決で必要な証拠写真
  // 容疑者と手がかり。前の物ほどあいまいで、後ろの物ほど決め手になる
  who:{robo:{name:'お掃除ロボット',say:'おやつも、ゴミだと思ったそうです'},crow:{name:'からす',say:'おいしそうで、つい持っていったそうです'},vac:{name:'掃除機',say:'吸ってみたら、止まらなかったそうです'}},
  clue:{robo:['羽は1枚も落ちていません','床に、丸いタイヤのあとがあります','高い棚の物は、手つかずです','低いすき間をくぐったようです','「ピピッ」という音を聞いた子がいます','平たくて、丸い影を見た子がいます'],
    crow:['床はほこりだらけのままです','タイヤのあとは、ありません','高い棚の物まで、なくなっています','窓が少し開いています','「カア」という声を聞いた子がいます','黒い羽が1枚、落ちています'],
    vac:['羽は1枚も落ちていません','床に、丸いタイヤのあとがあります','ほこりまで、きれいに消えています','高い棚の物も、なくなっています','「ゴーッ」という音を聞いた子がいます','長いホースのあとがあります']}
};
const TGAMES=['shut','egg','count','nest','eat','odd','nap'];
const tr=(r,a,b)=>a+r()*(b-a),ti=(r,a,b)=>Math.floor(tr(r,a,b+1)),tpick=(r,a)=>a[Math.floor(r()*a.length)],tmix=(r,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// ルーレットの4枚。まだ遊んでいない物を先に出し、同じ物が続かないようにする
function wheelPick(r,done){const n=g=>done.filter(x=>x===g).length,last=done[done.length-1],l=tmix(r,TGAMES.filter(g=>g!==last)).sort((a,b)=>n(a)-n(b)).slice(0,4);
  if(!done.includes('shut')&&!l.includes('shut'))l[3]='shut';return tmix(r,l)}

/* ---- シャッター ----
   走る道すじは、中央(x=0)を通る瞬間を0秒として逆向きに組み立てる。p=[[速さ, 進む長さ], [0, 止まる秒数], …]。最後の要素はどこまでも続く。
   位置が時刻の式で決まるので、画面の描画間隔より細かく誤差を測れる */
function pathX(p,s){if(s>=0)return s*p[0][0];let x=0,t=-s;for(let i=0;i<p.length;i++){const [v,d]=p[i],T=v?d/v:d;if(i===p.length-1||t<=T)return x-(v?v*t:0);x-=v?d:0;t-=T}return x}
function pathT(p,x){let at=0,t=0;for(let i=0;i<p.length;i++){const [v,d]=p[i];if(!v){t+=d;continue}if(i===p.length-1||at+d>=x)return -(t+(x-at)/v);at+=d;t+=d/v}return -t}   // 左へ x だけ手前にいる時刻
const shotTol=(v,w)=>w/2/v*1000;                                      // 許される誤差（ミリ秒）
function judgeShot(e,v,w){const x=Math.abs(e)*v/1000,a=Math.abs(e);return{e,ok:x<=w/2+1e-9,part:x<w/2+.34,rank:x>w/2+1e-9?x<w/2+.34?'はしだけ写りました':'写っていません':a<5?'決定的瞬間':a<15?'お見事':a<35?'すばらしい':a<70?'いい写真':'写りました',pts:x<=w/2+1e-9?Math.max(60,Math.round(500-a*4)):0}}
const secs=e=>(Math.round(Math.abs(e)/10)/100).toFixed(2);           // 0.01秒きざみの表示
const early=e=>Math.abs(e)<5?'ぴったり':e<0?'早い':'遅い';
const recMean=l=>l.length?l.reduce((s,q)=>s+(q.ok?Math.abs(q.e):Math.max(TANT.miss,q.e===null?0:Math.min(500,Math.abs(q.e)))),0)/l.length:0;
function shutSet(r,d,i){const v=5+2.6*d+tr(r,-.4,.4)+i*.25,w=mixN(1.45,.5,d)*(1-.08*i);return{v,w,cover:mixN(.7,1.9,d),dir:r()<.5?1:-1,who:(i+(r()<.5?1:0))%2?'gray':'silver',path:[[v,99]]}}
// 犯人との対決。無関係な子も走ってくる。犯人は、かげで止まったり、急に速さを変えたりする
function chaseSet(r,d,past){const last=past.slice(-2),foe=!(past.length===0)&&(last.length>1&&last.every(q=>q!=='foe')||r()<.62)||past.length===1&&past[0]!=='foe',who=foe?'foe':r()<.5?'silver':'gray',v=mixN(3.7,5.6,d)+tr(r,-.3,.3),w=mixN(1.5,1.05,d),cover=1.7;
  let kind='plain';if(foe&&past.filter(q=>q==='foe').length>0)kind=tpick(r,d<.3?['plain','stop']:['stop','dash','slow']);const peek=w/2+.5;
  const path=kind==='stop'?[[v,peek],[0,tr(r,.35,1.1)],[v,99]]:kind==='dash'?[[v*1.35,w/2+cover*.55],[v*.7,99]]:kind==='slow'?[[v*.62,w/2+cover*.7],[v*1.15,99]]:[[v,99]];return{who,v:path[0][0],w,cover,dir:r()<.5?1:-1,kind,path}}

/* ---- たまごのかけら ---- 形は、中心から外周までの距離を EN 方向ぶん並べた物で表す */
const EN=96;
function shard(c){const R=new Array(EN),n=c.length,P=c.map(([a,q])=>[a,q*Math.cos(a/EN*2*Math.PI),q*Math.sin(a/EN*2*Math.PI)]);
  for(let k=0;k<n;k++){const A=P[k],B=P[(k+1)%n],m=(B[0]-A[0]+EN)%EN||EN;for(let i=0;i<m;i++){const h=(A[0]+i)/EN*2*Math.PI,ux=Math.cos(h),uy=Math.sin(h),dx=B[1]-A[1],dy=B[2]-A[2],q=ux*dy-uy*dx;R[(A[0]+i)%EN]=i?(A[1]*dy-A[2]*dx)/q:Math.hypot(A[1],A[2])}}return R}
function apart(A,B,turn){let best=9;for(let s=0;s<(turn?EN:1);s++){let d=0;for(let i=0;i<EN;i++)d+=Math.abs(A[i]-B[(i+s)%EN]);best=Math.min(best,d/EN)}return best}
function eggSet(r,d){const turn=d>.3,K=d<.5?8:10,st=EN/K,newC=()=>{let hi=r()<.5;return Array.from({length:K},(_,i)=>{hi=r()<.72?!hi:hi;return[Math.round(i*st+tr(r,-.22,.22)*st+EN)%EN,hi?tr(r,.56,.7):tr(r,.33,.45)]})},C=newC(),right=shard(C),all=[right],need=mixN(.075,.036,d);
  let n=0;while(all.length<4&&n++<400){let c;const m=r();if(d<.2||n>300)c=newC();else if(d>.45&&m<.25)c=C.map(([a,q])=>[(EN-a)%EN,q]).reverse();
    else{c=C.map(q=>q.slice());for(const i of tmix(r,[...c.keys()]).slice(0,d<.45?3:2))c[i][1]=c[i][1]>.5?tr(r,.33,.43):tr(r,.57,.7)}
    const R=shard(c);if(R.every(Number.isFinite)&&all.every(q=>apart(q,R,turn)>need))all.push(R)}
  const o=tmix(r,[0,1,2,3].slice(0,all.length));return{hole:right,parts:o.map(i=>({R:all[i],rot:turn?tr(r,.5,5.8):0,ok:i===0})),answer:o.indexOf(0),look:ti(r,0,3)}}

/* ---- 何羽のこった ---- ev=[{t, k:どちらの鳥か, in:入るか, s:左右}] */
function countSet(r,d){const n=Math.round(mixN(5,12,d)),gap=mixN(1.02,.52,d),ev=[],now={silver:0,gray:0};let t=.4;
  for(let i=0;i<n;i++){const tot=now.silver+now.gray,can=['silver','gray'].filter(k=>now[k]>0),out=tot>0&&(tot>=7||i>1&&r()<.42),k=out?tpick(r,can):r()<.5?'silver':'gray';now[k]+=out?-1:1;ev.push({t,k,in:!out,s:r()<.5?-1:1});t+=d>.45&&r()<.3?gap*.38:gap*tr(r,.85,1.2)}
  const ask=d>.5?tpick(r,['silver','gray','all']):'all',ans=ask==='all'?now.silver+now.gray:now[ask],lo=Math.max(0,ans-ti(r,0,3));return{ev,end:t+.7,fly:mixN(1.05,.75,d),ask,ans,now,opts:[0,1,2,3].map(i=>lo+i)}}

/* ---- つぼ巣シャッフル ---- at[k]=その子がいる巣の番号、steps=[[場所a, 場所b, 見せかけか],…]を順に入れ替える */
function nestSet(r,d){const n=d<.35?3:d<.75?4:5,steps=[],m=Math.round(mixN(5,11,d)),two=d>.5,start=tmix(r,[...Array(n).keys()]).slice(0,2),slot=[...Array(n).keys()];let last='';
  for(let i=0;i<m;i++){let a,b;do{a=ti(r,0,n-1);b=ti(r,0,n-1)}while(a===b||[a,b].sort().join()===last);last=[a,b].sort().join();const fake=d>.4&&r()<.14;steps.push([a,b,fake]);if(!fake)[slot[a],slot[b]]=[slot[b],slot[a]]}
  const ask=two?tpick(r,['silver','gray']):'gray',at={gray:start[0],...(two?{silver:start[1]}:{})};return{n,at,steps,sec:mixN(.62,.27,d),ask,ans:slot.indexOf(at[ask]),slot}}

/* ---- 粟の穂の早食い ---- 左右の親指で1羽ずつ。×の札が出ている間は食べてはいけない */
class EatRule{constructor(r,d){this.r=r;this.d=d;this.T=11;this.t=0;this.need=Math.round(mixN(22,34,d));this.b={};for(const [k,o] of [['silver',0],['gray',1.7]])this.b[k]={n:0,stun:0,bad:0,warn:0,next:d>.25?2.2+o+r()*1.2:99};this.ev=[]}
  tap(k){const b=this.b[k];if(b.stun>0||b.n>=this.need)return;if(b.bad>0){b.stun=.9;b.n=Math.max(0,b.n-2);this.ev.push(['bad',k]);return}b.n++;this.ev.push([b.n>=this.need?'full':'eat',k])}
  step(dt){this.t+=dt;for(const k in this.b){const b=this.b[k];b.stun=Math.max(0,b.stun-dt);b.bad=Math.max(0,b.bad-dt);if(b.warn>0){b.warn-=dt;if(b.warn<=0){b.warn=0;b.bad=mixN(.8,1.05,this.d)}}if((b.next-=dt)<=0&&b.n<this.need){b.warn=.3;b.next=tr(this.r,3.2,4.6);this.ev.push(['warn',k])}}}
  get win(){return this.b.silver.n>=this.need&&this.b.gray.n>=this.need}}

/* ---- ちがう子さがし ---- lv=選ばれ始める難しさ */
const ODD=[{k:'open',lv:0,hi:.2,t:'羽を広げている'},{k:'back',lv:0,hi:.45,t:'よそを向いている'},{k:'sleep',lv:0,hi:.6,t:'目を閉じている'},{k:'other',lv:.1,hi:.6,t:'逆にかたむいている'},{k:'beak',lv:.2,hi:.8,t:'くちばしが黄色い'},{k:'gape',lv:.3,hi:1,t:'口を開けている'},{k:'fluff',lv:.4,hi:1,t:'ふくらんでいる'},{k:'small',lv:.45,hi:1,t:'少し小さい'},{k:'cap',lv:.5,hi:1.1,t:'頭の色がちがう'},{k:'late',lv:.55,hi:1.1,t:'動きが遅れている'}];
function oddSet(r,d,used=[]){const l=ODD.filter(o=>o.lv<=d+.05&&o.hi>=d&&!used.includes(o.k)),o=tpick(r,l),[c,w]=d<.3?[4,2]:d<.6?[5,2]:d<.85?[5,3]:[6,3];return{kind:o.k,text:o.t,cols:c,rows:w,n:c*w,ans:ti(r,0,c*w-1),who:r()<.5?'silver':'gray'}}

/* ---- いっしょにおやすみ ---- 目を閉じている時間帯を並べる。両方が閉じている間だけが正解 */
function napSet(r,d){const L={silver:[],gray:[]},len=mixN(.95,.46,d);let t=1,first=true,dry=0;while(t<26){const both=dry>=2||!first&&r()<.45;first=false;
    if(both){dry=0;const a=tr(r,-.22,.22);L.silver.push([t+Math.max(0,a),t+Math.max(0,a)+len+tr(r,0,.2)]);L.gray.push([t+Math.max(0,-a),t+Math.max(0,-a)+len+tr(r,0,.2)])}
    else{dry++;const k=r()<.5?'silver':'gray',o=k==='silver'?'gray':'silver',c=len*tr(r,.6,1);L[k].push([t,t+c]);if(r()<.4+d*.4)L[o].push([t+c+.12,t+c+.12+len*.6])}
    t+=len*1.7+tr(r,.35,.8)}
  return{L,T:17,need:d<.4?2:3}}
const napShut=(l,t)=>l.some(([a,b])=>t>=a&&t<b);
const napOk=(s,t)=>['silver','gray'].every(k=>s.L[k].some(([a,b])=>t>=a+.03&&t<b+.14));   // 開き始めた直後までは正解にする
const tstar=miss=>miss===0?3:miss===1?2:1;
