/* 「豆キャッチ」の見た目、音合わせ、進行、操作。規則と譜面は mame.js。台と背景は「豆苗キャッチ」（bean-view.js の NS）を借りる
   拍のずれを防ぐため、時計は1つだけ持つ（mameClock）。音が鳴っている間は音の装置の時計に合わせ、
   曲の音も豆の到着も、同じ時刻の表（rule.bars）から決める。画面の描画が遅れても、曲と豆はずれない。 */
let mame=null,MS=null;
/* 置き場所。受け止める鳥は奥の台（MBZ）の上でこちらを向き、手前に背中を向けて並ぶ3羽が、左、真ん中、右から豆を投げる */
const MX=3.3,MBZ=-1.2,MBIG=1.2,MY=2.14,MZ=MBZ+.5;                      // 左右の鳥の横の位置、台の奥行き、受け止める鳥の大きさ、口の高さと奥行き
const MTHROW=[[-MX,.35,2.1],[0,.75,Math.PI],[MX,.35,-2.1]];             // 投げる3羽の横、奥行き、体の向き
const MFROM=[[-MX+.2,1.0,.2],[0,1.0,.75],[MX-.2,1.0,.2]],MTO=[-.16,0,.16],MARC=[1.25,1.2,1.25],MSWAY=1.2;   // 豆の出どころ、口の中心からの寄り、弧の高さ、真ん中の豆が横へふくらむ幅
function buildMame(){const g=new THREE.Group();g.visible=false;scene.add(g);
  const std=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.5,...o}),mesh=(geo,m,x=0,y=0,z=0,to=g)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;to.add(q);return q},lat=(p,m,x,y,z,to)=>mesh(new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),48),m,x,y,z,to);
  // 3色の豆、金の豆、小石。豆は色だけでなく形も変え、色の見分けにくい人にも伝わるようにする
  const ball=new THREE.SphereGeometry(.2,30,22),eye=new THREE.SphereGeometry(.05,14,10),shade=(a,b)=>{const c=lerpC(a,b);return(x,y)=>c(.5+y*2.3)},vm=o=>new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.2,clearcoat:1,...o});
  const shape=[[1.28,.86,.9],[1,1,1],[1.12,1,.98]],tint=[shade('#8d1024','#ea4156'),shade('#4c8a25','#a9dc5a'),shade('#d3931a','#ffdc6b')],hil=['#fff3e4','#d8efaa','#5a3713'];
  const geo=shape.map((s,i)=>fuse([[ball,at3(0,0,0,0,0,0,...s),tint[i]],[eye,at3(0,0,.2*s[2]-.006,0,0,0,1.5,.55,.32),hil[i]],...(i===1?[[new THREE.TorusGeometry(.045,.011,6,18),at3(.03,.19,.03,Math.PI/2-.2),'#4f8426']]:[])]));
  const gold=shape.map(s=>fuse([[ball,at3(0,0,0,0,0,0,...s),'#ffffff'],[eye,at3(0,0,.2*s[2]-.006,0,0,0,1.5,.55,.32),'#ffffff']]));
  const rock=fuse([[sculpt((x,y,z)=>Math.max(ell(x,y,z,[0,0,0],[.25,.19,.21]),x*.7+y*.6-.17,-x*.5+y*.75-.155,x*.3-y*.8-.15)-.012,[-.3,-.26,-.28],[.3,.26,.28],.028),at3(),(x,y,z)=>lerpC('#4b4a52','#a5a3a8')(.5+y*1.6+.14*Math.sin(x*51+y*37)*Math.sin(z*43))]]);
  const sw=(q,m,n)=>{const s=new Swarm(q,m,n,g);s.m.castShadow=false;s.m.receiveShadow=false;s.at=(x,y,z,k,rx=0,ry=0,rz=0,sy=1)=>{if(s.i>=n)return;O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.set(k,k*sy,k);O.updateMatrix();s.m.setMatrixAt(s.i++,O.matrix)};return s},basic=o=>new THREE.MeshBasicMaterial({toneMapped:false,transparent:true,depthWrite:false,...o}),plane=new THREE.PlaneGeometry(1,1);
  const ringT=canvasTex(128,128,c=>{c.strokeStyle='#fff';c.lineWidth=11;c.beginPath();c.arc(64,64,54,0,7);c.stroke()});
  const gm=new THREE.MeshPhysicalMaterial({color:lin('#ffc934'),metalness:.6,roughness:.2,clearcoat:1,emissive:lin('#c98a10'),emissiveIntensity:.5});
  const M={bean:geo.map(q=>sw(q,vm(),16)),gold:gold.map(q=>sw(q,gm,4)),stone:sw(rock,vm({roughness:.75,clearcoat:.1}),26),ring:MAME.bean.map(b=>{const s=sw(plane,basic({map:ringT,color:lin(b.c),depthTest:false}),14);s.m.renderOrder=7;return s}),aim:sw(plane,basic({map:ringT,color:0xffffff,opacity:.8,depthTest:false}),3)};M.aim.m.renderOrder=6;
  // 豆を投げる3羽の座布団（豆と同じ色）と、受け止める鳥の座布団。拍に合わせて弾む
  const pad=[...MAME.bean,{c:'#f4e6cf'}].map((b,i)=>{const p=new THREE.Group();p.position.set(...[[-MX,0,.3],[0,0,.7],[MX,0,.3],[0,1.07,MBZ]][i]);p.userData.k=i===3?.78:i===1?.8:.92;g.add(p);lat([[0,0],[.66,0],[.76,.03],[.78,.07],[.74,.11],[.6,.125],[0,.115]],std(b.c,{roughness:.85}),0,0,0,p);const e=mesh(new THREE.TorusGeometry(.72,.02,8,48),std('#fff3da',{roughness:.7}),0,.112,0,p);e.rotation.x=Math.PI/2;return p});
  // 受け止める鳥が乗る台と、豆の入った小鉢
  const wood=std('#ffffff',{map:WOOD('#dcb27a','#9a6a38',[1,1]),roughness:.55}),box=new THREE.Group();box.position.set(0,0,MBZ);g.add(box);mesh(rbox(1.9,1.0,1.1,.05),wood,0,.5,0,box);mesh(rbox(2.02,.1,1.22,.03),wood,0,1.02,0,box);
  for(const s of [-1,1]){const d=new THREE.Group();d.position.set(s*.78,1.07,.2);box.add(d);lat([[0,.02],[.14,.02],[.24,.14],[.26,.2],[.235,.2],[.13,.05],[0,.05]],std('#f7f3ea',{roughness:.2,clearcoat:1,side:THREE.DoubleSide}),0,0,0,d);for(let i=0;i<9;i++){const a=i*2.4,r=.045*Math.sqrt(i),q=mesh(geo[i%3],M.bean[0].m.material,Math.cos(a)*r,.17+.02*(i%3),Math.sin(a)*r,d);q.scale.setScalar(.36);q.rotation.set(a,a*2,0);q.castShadow=false}}
  // 左右から投げる、友だちの2羽
  const pals=['cinnamon','cream'].map(k=>{const b=new Bird(k,g);b.root.traverse(o=>{if(o.isMesh)o.castShadow=false});b.lean.children[0].castShadow=true;for(const q of b.shells)q.count=9;return b});
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1;
  return{g,M,pad,box,pals}}
function mameStage(on){beanStage(on);if(on&&!MS)MS=buildMame();MS.g.visible=on;NS.pot.visible=!on;document.body.classList.remove('catching');document.body.classList.toggle('maming',on);
  if(on)for(const s of [...Object.values(NS.it),NS.mark,NS.alert,NS.glow,NS.foot,NS.shade,NS.bit,NS.fly,NS.steam]){s.begin();s.end()}size()}

/* ---- 時計と曲 ---- */
// 画面の時計で進めながら、音の時計とのずれを少しずつ埋める。大きくずれたとき（音を切る、画面を離れる）は、曲のほうを今の場所から鳴らし直す
function mameClock(q){const now=performance.now(),d=(now-q.at)/1000;q.at=now;if(q.hold>0){q.hold-=Math.min(d,.05);q.s=null;return}
  if(d>.5){q.s=null;q.hold=1.1;banner('つづきから');return}
  q.T+=d;const s=snd.s,c=s?.c;if(!snd.on||!awake()){q.s=null;return}
  const heard=c.currentTime-Math.min(.25,c.outputLatency||c.baseLatency||0);
  if(q.s!==s){q.s=s;q.base=heard-q.T;q.next=q.T+.06}
  const e=heard-q.base-q.T;if(Math.abs(e)>.15){q.base=heard-q.T;q.next=q.T+.06}else q.T+=e*.08}
// 曲の音を、少し先の分まで予約する（soundTick から毎回呼ばれる）
function mameSong(p){if(p.n!==null)p.set(null);const q=mame,s=snd.s;if(q.stop||q.s!==s||q.hold>0)return;const u=q.rule,g=SONGS[u.L.song],lat=Math.min(.25,s.c.outputLatency||s.c.baseLatency||0),to=s.bgm;
  while(q.next<q.T+.3){const b=u.bars.find(b=>q.next<b.t0+b.st*7.99);if(!b)return;const k=Math.max(0,Math.ceil((q.next-b.t0)/b.st-.01)),T=b.t0+k*b.st,t=Math.max(s.c.currentTime,q.base+T+lat);q.next=T+b.st*.5;
    if(u.end&&(u.endless||T>u.len-.01))return;
    if(!b.i){if(k%2===0)s.play(k===6?'meet':'tick','',t);continue}
    const i=((b.i-1)*8+k)%g.m.length;s.beat(g,i,t);
    if(k%4===0)s.tone(t,[[0,150],[.08,52]],.5,{d:.12,to});if(k%4===2)s.noise(t,1900,.8,.16,{d:.07,to});s.noise(t,7800,.9,k%2?.07:.035,{d:.025,to})}}
// 受け止めた音。その時の和音の中から、置き場所ごとに高さを選ぶので、うまく取るほど曲に重なる
function mameTone(lane,just,gold){const u=mame.rule,s=snd.s;if(!snd.on||!awake())return;const b=u.bars.find(b=>u.now<b.t0+b.st*8)||u.bars[0],g=SONGS[u.L.song],c=g.c[Math.max(0,b.i-1)%g.c.length],t=s.c.currentTime+.003,f=f0([c[1],c[2],c[1]+12][lane]+12);
  s.noise(t,3400,3,.14,{d:.02});s.tone(t,[[0,f]],just?.17:.1,{type:'triangle',d:just?.3:.16,wet:.4});if(just)s.tone(t,[[0,f*2]],.06,{d:.22,wet:.4});if(gold)s.play('coin')}

/* ---- 毎フレーム ---- */
const mameAt=(i,u)=>{const e=clamp(u,0,1),a=MFROM[i.lane],d=MTO[i.lane];return[mixN(a[0],d,e)+(i.lane===1?i.side*MSWAY*4*e*(1-e):0),mixN(a[1],MY,e)+4*MARC[i.lane]*e*(1-e),mixN(a[2],MZ,e)]};
function mameTick(dt){const q=mame,u=q.rule,F=MS.M,c=q.who,o=c==='silver'?'gray':'silver';if(!q.stop){mameClock(q);u.step(q.T)}
  for(const [e,a,b,v,d] of u.ev.splice(0)){const x=a?.id?(a.lane-1)*.95:0;
    if(e==='throw'){q.toss[a.lane]=1;if(a.kind==='gold')sfx('seed')}
    if(e==='hit'){mameTone(a.lane,b,a.kind==='gold');q.eat=.2;crumb(x*.3,MY+.1,b?12:6,a.kind==='gold'?'#ffd84f':MAME.bean[a.lane].c,b?3:2);pop(b?'ぴったり':'よし',x*1.15,x?MY+.1:MY+.95,a.kind==='gold'?'gold':b?'big':'');q.glow[a.lane]=b?1:.5;q.fl=b?'':d<0?'少しはやい':'少しおそい'}
    if(e==='rain'){sfx('alarm');banner('連打すると石が飛んでくる','来る方向のボタンだけを押しましょう')}
    if(e==='mult'){sfx('power');banner('×'+a,`${u.chain}粒つづけてキャッチ`)}
    if(e==='miss'){sfx('plop');pop('おとした',x*1.15,x?MY-.3:MY+.95,'ng');q.sad=.5}
    if(e==='bonk'){sfx('clack');sfx('hurt',c);q.shake=.25;q.sad=.7;crumb(x*.3,MY,9,'#9a98a0',2.4);pop(a.rain?'石 -'+MAME.rain.pt:'小石',x*1.15,x?MY+.1:MY+.95,'ng')}
    if(e==='air')sfx('swish');if(e==='snap'&&a>=10)say(`${a}粒つづいたところで、とぎれました`);
    if(e==='win'){sfx('clear');banner('ごちそうさま','★'.repeat(u.stars)+'☆'.repeat(3-u.stars));for(let i=0;i<5;i++)crumb(rnd(-3,3),rnd(1.5,3),10,MAME.bean[i%3].c,3.4)}
    if(e==='lose'){sfx('over');banner('あと少し')}if(e==='out'){sfx('over');banner('ここまで',`${u.got}粒キャッチ`)}
    if(e==='end'){q.stop=true;q.done()}}
  // 拍の強さ（1で打った瞬間）
  const bar=u.bars.find(b=>u.now<b.t0+b.st*8)||u.bars[u.bars.length-1],ph=((u.now-bar.t0)/(bar.st*2))%1,beat=calm.matches||u.end?0:Math.pow(1-clamp(ph<0?0:ph),2);
  for(const n of ['eat','sad','shake'])q[n]=Math.max(0,q[n]-dt);for(let n=0;n<3;n++)q.toss[n]=Math.max(0,q.toss[n]-dt*4);q.hop=Math.min(1,q.hop+dt*9);
  if(!bar.i&&!q.stop){const n=3-Math.floor((u.now-bar.t0)/(bar.st*2));if(n!==q.cnt&&q.hold<=0){q.cnt=n;if(n>0)banner(String(n));else banner('はじめ')}}
  // 受け止める1羽。真ん中にいて、押した向きへ首をのばして口をあける。小石を見送るときは、身をかがめる
  const W=B[c],won=u.end&&u.stars>0&&!u.endless,nx=u.items.find(i=>i.st==='fly'&&i.kind!=='stone'),duck=u.items.some(i=>i.kind==='stone'&&(i.st==='fly'||i.st==='fall')&&Math.abs(u.now-i.t)<.16),side=q.press>0||q.eat>0?q.lane-1:nx?nx.lane-1:0,act=q.press>0||q.eat>0;
  q.x=mixN(q.x,act?side*.13:0,1-Math.exp(-28*dt));W.root.scale.setScalar(MBIG);W.pos.set(q.x,1.17+Math.sin(Math.PI*q.hop)*.07,MBZ);W.air=0;W.nib=q.eat>0?.7:0;W.shake=q.sad>.5?.6:0;
  const still={open:0,shut:0,fluff:.15,gape:0,tail:0,tilt:0,roll:0,hr:0};
  A[c].set(won?{...still,yaw:0,hy:.3*Math.sin(clock*5),hp:-.1,hr:.3*Math.sin(clock*7),shut:1,fluff:1,crouch:beat*.5}:q.sad>0?{...still,yaw:0,hy:.3*Math.sin(clock*22),hp:.3,open:.2,fluff:.7,crouch:.4}:duck&&!act?{...still,yaw:0,hy:0,hp:.5,shut:1,crouch:1}:
    {...still,yaw:side*(act?.7:.3),hy:side*(act?.6:.45),hp:act?-.1:.05,roll:act?-side*.1:0,open:act?.25:0,crouch:act?0:beat*.35,gape:q.press>0?1:0});q.press=Math.max(0,q.press-dt);
  // 豆を投げる3羽。投げる瞬間に伸び上がる
  [MS.pals[0],B[o],MS.pals[1]].forEach((b,n)=>{const t=q.toss[n],w={...still,yaw:MTHROW[n][2],hy:0,hp:t>.5?.35:-.25,hr:won?.3*Math.sin(clock*7+n):0,open:t>.55?.45:0,shut:won?1:0,fluff:won?1:.2,crouch:beat*.3,gape:t>.6?.8:0};b.pos.set(MTHROW[n][0],.115+Math.sin(Math.PI*t)*.14,MTHROW[n][1]);b.air=0;b.root.scale.setScalar(1);if(n===1)A[o].set(w);else{Object.assign(b.want,w);b.update(dt)}});
  // 豆
  for(const s of [...F.bean,...F.gold,F.stone,...F.ring,F.aim,NS.bit,NS.shade,NS.glow,NS.mark])s.begin();
  for(const [x,z] of MTHROW)NS.shade.at(x,.13,z,.8,-Math.PI/2,0,0,.62);NS.shade.at(q.x,1.195,MBZ,.9,-Math.PI/2,0,0,.62);
  MS.pad.forEach((p,n)=>{const g=n<3?q.glow[n]=Math.max(0,q.glow[n]-dt*3):0,k=p.userData.k*(1+beat*.03+g*.06);p.scale.set(k,1-beat*.15,k);if(g)NS.glow.at(MTO[n],MY,MZ-.1,2.6*g,0,0,0)});if(!u.end)F.aim.at(0,MY,MZ+.2,.66);
  for(const i of u.items){if(i.st==='wait')continue;const T=i.t-i.from,k=(u.now-i.from)/T;let [x,y,z]=mameAt(i,k),s=1.12;const S=i.kind==='stone'?F.stone:F[i.kind][i.lane];
    if(i.st==='hit'){const h=(u.now-i.at)/.09;if(i.kind==='stone'){const a=u.now-i.at;x+=(i.lane?i.lane-1:-1)*a*3.4;y=MY+a*3.4-a*a*9;s=1.12}else{if(h>=1)continue;x=mixN(x,q.x+(i.lane-1)*.12,h);y=mixN(y,MY-.05,h);z=mixN(z,MZ,h);s*=1-.6*h}}
    else if(k>1){const a=u.now-i.t,f=.42,d=i.lane-1;y=a<f?mixN(y,.27,(a/f)**1.6):.27+Math.abs(Math.sin((a-f)*9))*.22*Math.max(0,1-(a-f)*2);x+=(i.kind==='stone'?-d*3.2:d*1.5)*a;z=MZ+Math.min(a,.5)*(d?1.9:1.6);if(i.st==='fall'&&u.now-i.at>.75)continue}   // 小石は通り過ぎ、落とした豆は手前へはねる
    S.at(x,y,z,s,u.now*5+i.id,i.id*1.3,u.now*3.1);if(i.kind==='stone'&&i.st==='fly')NS.mark.at(x,y,z+.3,.3,0,0,0);if(i.kind==='gold')NS.glow.at(x,y,z-.15,1.3,0,0,0);
    if(i.st==='fly'&&i.kind!=='stone'&&k>.25){const r=clamp((1-k)/.75);F.ring[i.lane].at(0,MY,MZ+.22,.66+1.7*r)}}
  crumbs(dt,NS);for(const s of [...F.bean,...F.gold,F.stone,...F.ring,F.aim,NS.bit,NS.shade,NS.glow,NS.mark])s.end();
  // カメラと表示
  const m=$('main'),as=m.clientWidth/m.clientHeight,h=Math.max(5.1,(MX*2+1.9)/as),j=calm.matches?0:q.shake*.2;view.fixed={c:V(Math.sin(clock*71)*j,h/2-1.4+Math.cos(clock*63)*j,0),w:1,h,up:.07,flat:true};
  put('#mPt',String(u.score));put('#mCh',String(u.chain));put('#mMu','×'+u.mult);$('#mMu').classList.toggle('hot',u.mult>1);put('#mHp','●'.repeat(Math.max(0,u.hp))+'○'.repeat(Math.max(0,u.lives-u.hp)));put('#mBar',Math.round(u.k*100)+'%','width');put('#mFl',q.fl)}
// 1回遊ぶ。途中でやめた場合は null を返す
function playMame(who,n){return new Promise(ok=>{const L=MAME.stage[n],day=S.birds;for(const k in NS.T)NS.T[k].visible=k===L.look;$('#mLife').hidden=!!L.bars;$('#mProg').hidden=!L.bars;
  mame={rule:new MameRule({n,who,lives:MAME.lives+(day.silver.food>=70&&day.gray.food>=70?1:0)}),who,look:L.look,T:0,at:performance.now(),s:null,base:0,next:0,hold:.5,lane:1,x:0,hop:1,press:0,eat:0,sad:0,toss:[0,0,0],shake:0,glow:[0,0,0],cnt:9,fl:'',stop:false,
    done(){const u=this.rule;ok({score:u.score,win:!!u.win,star:u.win?u.stars:0,chain:u.best,got:u.got,total:u.total,just:u.just,effect:{mood:30,pair:u.win?u.stars>=2?3:2:L.bars?1:u.got>=40?3:1}})},quit(){this.stop=true;ok(null)}};
  mameKeys(null);sky(1);camera(-1)})}

/* ---- 操作 ----
   画面の下の3つのボタン。その真上の広い範囲も同じボタンとして受け付けるので、目を離しても外しにくい。
   押した時刻は、画面を描いた時ではなく、指が触れた時刻（timeStamp）で測る */
const mameKeys=(()=>{const P=$('#mpad'),K={ArrowLeft:0,a:0,'1':0,j:0,ArrowDown:1,ArrowUp:1,s:1,'2':1,k:1,' ':1,ArrowRight:2,d:2,'3':2,l:2},on=new Map(),id=e=>e.key.length===1?e.key.toLowerCase():e.key;
  const light=()=>P.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',[...on.values()].includes(i)));
  const hit=(n,e)=>{const q=mame;if(!q||q.stop||q.hold>0||q.rule.end)return;const late=clamp((performance.now()-e.timeStamp)/1000,0,.1),ago=clamp((performance.now()-q.at)/1000,0,.1);q.lane=n;q.hop=0;q.press=.16;q.rule.press(n,q.T+ago-late)};
  P.onpointerdown=e=>{e.preventDefault();const x=loc(e).x/$('main').clientWidth,n=x<.32?0:x<.68?1:2;on.set(e.pointerId,n);try{P.setPointerCapture(e.pointerId)}catch{}light();hit(n,e)};
  P.onpointerup=P.onpointercancel=e=>{on.delete(e.pointerId);light()};P.oncontextmenu=e=>e.preventDefault();
  addEventListener('keydown',e=>{if(!mame||mame.stop)return;const n=K[id(e)];if(n===undefined)return;e.preventDefault();if(e.repeat)return;on.set(id(e),n);light();hit(n,e)});
  addEventListener('keyup',e=>{if(mame&&K[id(e)]!==undefined&&!mame.stop)e.preventDefault();if(on.delete(id(e)))light()});addEventListener('blur',()=>{on.clear();light()});
  $('#mQ').onclick=()=>mame&&!mame.stop&&mame.quit();return()=>{on.clear();light()}})();
