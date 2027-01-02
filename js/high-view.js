/* 「ハイ&ロー」の見た目と進行。規則と数値は high.js。
   札はHTMLの部品として並べ、絵は cardFace がその場で描く。絵札（J、Q、K）の顔は、文鳥の立体モデルを1羽ずつ写した絵 */
let high=null,HS=null;
SKY.hlounge={sun:'#ffdcb0',i:1.5,room:'#ffffff',ex:1.02,env:.5};
// 絵柄4種（通常のトランプと同じ）。強さには関係しない
const SUITS=[{name:'スペード',c:'#1d1c22',bg:'#e9dcc4'},{name:'ハート',c:'#cf1733',bg:'#f8d5db'},{name:'ダイヤ',c:'#cf1733',bg:'#f6e3bd'},{name:'クラブ',c:'#1d1c22',bg:'#cfe0d4'}];
// 絵札の顔ぶれ。飼っている2羽は、絵柄によって Q と K を入れ替わりでつとめる
const COURT={J:['sakura','white','cinnamon','cream'],Q:['gray','silver','gray','silver'],K:['silver','gray','silver','gray']};
const cardName=c=>`${SUITS[suitOf(c)].name}の${RANK[rankOf(c)]}`;

/* ---- 札の絵 ---- */
const CW=320,CH=448;
// 絵柄を (x,y) を中心に、半径 s の大きさで描く
function pip(g,k,x,y,s,flip){g.save();g.translate(x,y);if(flip)g.rotate(Math.PI);g.scale(s,s);g.fillStyle=g.strokeStyle=SUITS[k].c;g.lineCap=g.lineJoin='round';
  const el=(a,b,rx,ry,r=0)=>{g.beginPath();g.ellipse(a,b,rx,ry,r,0,7);g.fill()};
  const stem=()=>{g.beginPath();g.moveTo(0,.2);g.quadraticCurveTo(-.04,.8,-.36,.96);g.lineTo(.36,.96);g.quadraticCurveTo(.04,.8,0,.2);g.fill()};
  if(k===0){g.beginPath();g.moveTo(0,-.98);g.bezierCurveTo(.2,-.56,.88,-.22,.88,.26);g.bezierCurveTo(.88,.74,.26,.82,0,.36);g.bezierCurveTo(-.26,.82,-.88,.74,-.88,.26);g.bezierCurveTo(-.88,-.22,-.2,-.56,0,-.98);g.fill();stem()}
  if(k===1){g.beginPath();g.moveTo(0,.96);g.bezierCurveTo(-.2,.52,-.92,.1,-.92,-.4);g.bezierCurveTo(-.92,-.96,-.2,-1.02,0,-.46);g.bezierCurveTo(.2,-1.02,.92,-.96,.92,-.4);g.bezierCurveTo(.92,.1,.2,.52,0,.96);g.fill()}
  if(k===2){g.beginPath();g.moveTo(0,-1);g.quadraticCurveTo(.3,-.42,.76,0);g.quadraticCurveTo(.3,.42,0,1);g.quadraticCurveTo(-.3,.42,-.76,0);g.quadraticCurveTo(-.3,-.42,0,-1);g.fill()}
  if(k===3){el(0,-.5,.43,.43);el(-.47,.2,.43,.43);el(.47,.2,.43,.43);el(0,0,.24,.3);stem()}
  g.restore()}
// 数札の絵柄の並び。[横, 縦]。縦が0より下のものは上下を返して描く
const SPOT=(()=>{const L=-1,T=1,c=[[0,0]],two=[[0,-1],[0,1]],four=[[L,-1],[T,-1],[L,1],[T,1]],six=[...four,[L,0],[T,0]],eight=[...four,[L,-.333],[T,-.333],[L,.333],[T,.333]];
  return[two,[...two,...c],four,[...four,...c],six,[...six,[0,-.5]],[...six,[0,-.5],[0,.5]],[...eight,...c],[...eight,[0,-.667],[0,.667]]]})();
const faces=new Map();
function cardFace(c){let v=faces.get(c);if(v)return v;v=document.createElement('canvas');v.width=CW;v.height=CH;const g=v.getContext('2d'),k=suitOf(c),r=rankOf(c),col=SUITS[k].c;
  const q=g.createLinearGradient(0,0,CW,CH);q.addColorStop(0,'#fffefa');q.addColorStop(1,'#f7eedd');g.fillStyle=q;g.fillRect(0,0,CW,CH);
  const index=()=>{g.fillStyle=col;g.font='700 84px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(RANK[r],44,80,70);pip(g,k,44,122,26)};
  index();g.save();g.translate(CW,CH);g.rotate(Math.PI);index();g.restore();
  if(r<9)for(const [x,y] of SPOT[r])pip(g,k,CW/2+x*(r<2?0:47),CH/2+y*150,r<2?42:27,y>0);
  else if(r<12){const a=HS.face[RANK[r]+k],x=83,y=24,w=CW-166,h=CH-48;/* 本物の絵札と同じく、上下どちらからも見られるように2つ描く */for(const t of [0,1]){g.save();g.translate(CW/2,CH/2);g.rotate(t*Math.PI);g.drawImage(a,-w/2,-h/2,w,h/2);g.restore()}g.fillStyle='#d6a746';g.fillRect(x,CH/2-3,w,6);g.lineWidth=5;g.strokeStyle=col;g.strokeRect(x,y,w,h);g.lineWidth=2;g.strokeStyle='#d6a746';g.strokeRect(x+7,y+7,w-14,h-14)}
  else{g.strokeStyle='#d6a746';g.lineWidth=5;g.beginPath();g.arc(CW/2,CH/2,98,0,7);g.stroke();g.lineWidth=2;g.beginPath();g.arc(CW/2,CH/2,108,0,7);g.stroke();pip(g,k,CW/2,CH/2,74);for(const s of [-1,1])for(let i=-2;i<3;i++){g.fillStyle='#d6a746';g.beginPath();g.ellipse(CW/2+i*24,CH/2+s*(134-Math.abs(i)*5),5,10,i*s*-.3,0,7);g.fill()}}
  faces.set(c,v);return v}
// 裏の絵。赤地に斜めの格子と、文鳥の顔
// 裏の絵のまん中に入れる、文鳥の顔
function crest(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);const el=(a,b,rx,ry,r=0)=>{g.beginPath();g.ellipse(a,b,rx,ry,r,0,7);g.fill()};g.fillStyle='#2b2a30';el(0,0,.94,.92);g.fillStyle='#fffaf0';for(const d of [-1,1])el(d*.52,.3,.34,.4,d*.3);g.fillStyle='#e2405e';g.beginPath();g.moveTo(-.36,.02);g.quadraticCurveTo(0,-.34,.36,.02);g.quadraticCurveTo(.2,.52,0,.7);g.quadraticCurveTo(-.2,.52,-.36,.02);g.fill();for(const d of [-1,1]){g.fillStyle='#e2405e';el(d*.5,-.18,.17,.17);g.fillStyle='#120a08';el(d*.5,-.18,.115,.115)}g.restore()}
function cardBack(){const v=document.createElement('canvas');v.width=CW;v.height=CH;const g=v.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,CW,CH);g.beginPath();g.rect(18,18,CW-36,CH-36);g.clip();g.fillStyle='#a5142d';g.fillRect(0,0,CW,CH);
  g.strokeStyle='#d8566a';g.lineWidth=3;for(let i=-CH;i<CW+CH;i+=46){g.beginPath();g.moveTo(i,0);g.lineTo(i+CH,CH);g.moveTo(i,0);g.lineTo(i-CH,CH);g.stroke()}
  g.fillStyle='#a5142d';g.beginPath();g.arc(CW/2,CH/2,92,0,7);g.fill();g.strokeStyle='#e9c06a';g.lineWidth=6;g.stroke();crest(g,CW/2,CH/2+2,62);g.lineWidth=5;g.strokeRect(30,30,CW-60,CH-60);return v.toDataURL()}
// 絵札の顔。色違いの文鳥に冠などをのせて、1羽ずつ写す
function shootCourt(){const s=new THREE.Scene();s.environment=scene.environment;const l=new THREE.DirectionalLight(0xfff2dd,1.5);l.position.set(-3,5,6);s.add(l,l.target);
  const gold=new THREE.MeshPhysicalMaterial({color:lin('#e8b03c'),metalness:.85,roughness:.28,envMapIntensity:1.5}),gem=c=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.15,clearcoat:1}),add=(h,g,m,x,y,z)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);h.add(q);return q};
  const hat={K(h,c){const r=add(h,new THREE.CylinderGeometry(.15,.13,.075,32,1,true),gold,0,.035,0);r.material.side=THREE.DoubleSide;for(let i=0;i<7;i++){const a=i/7*Math.PI*2,x=Math.sin(a)*.15,z=Math.cos(a)*.15;const p=add(h,new THREE.ConeGeometry(.042,.11,10),gold,x,.115,z);p.rotation.set(Math.cos(a)*.15,0,-Math.sin(a)*.15);add(h,new THREE.SphereGeometry(.019,12,10),gem(c),x*1.06,.175,z*1.06)}add(h,new THREE.SphereGeometry(.024,14,10),gem('#d3122f'),0,.035,.145)},
    Q(h,c){const t=add(h,new THREE.TorusGeometry(.145,.013,10,40,Math.PI),gold,0,.005,.05);t.rotation.x=-.12;for(let i=-2;i<3;i++){const a=i*.42,y=Math.cos(a)*.145;add(h,new THREE.SphereGeometry(i?.02:.032,14,10),i%2?gold:gem(c),Math.sin(a)*.145,y+.03-(i?0:-.012),.05-y*.1)}},
    J(h,c){const m=new THREE.MeshStandardMaterial({color:lin(c),roughness:.85}),b=add(h,new THREE.SphereGeometry(.18,28,16),m,.03,.05,0);b.scale.set(1,.42,1);b.rotation.z=-.22;add(h,new THREE.SphereGeometry(.02,10,8),m,.05,.125,0);const f=add(h,new THREE.ConeGeometry(.03,.2,8),new THREE.MeshStandardMaterial({color:lin('#fff3dc'),roughness:.8}),.16,.12,0);f.scale.z=.3;f.rotation.z=-.7}};
  const cm=new THREE.PerspectiveCamera(8,.82,.5,30),H=Math.min(400,R.domElement.height),W=Math.round(H*.82),out={},pr=R.getPixelRatio();cm.position.set(0,.8,7);cm.lookAt(0,.74,0);const cw=R.domElement.width/pr,ch=R.domElement.height/pr,sh=R.shadowMap.enabled,ex=R.toneMappingExposure;R.toneMappingExposure=1;R.shadowMap.enabled=false;
  for(const key of Object.keys(PLUMAGE)){const b=new Bird(key,s);for(const r in COURT)COURT[r].forEach((w,k)=>{if(w!==key)return;const h=new THREE.Group();h.position.set(0,r==='Q'?.2:.222,.035);h.rotation.x=-.16;hat[r](h,['#7a3fa0','#cf1733','#e0862a','#2f7a48'][k]);b.head.add(h);
      Object.assign(b.want,{yaw:k%2?-.3:.3,hy:k%2?.12:-.12,hr:r==='J'?(k%2?-.14:.14):0,fluff:.15});Object.assign(b.p,b.want);b.blink=9;b.pos.set(0,0,0);b.update(0);s.background=lin(SUITS[k].bg);
      R.setRenderTarget(null);R.setViewport(0,0,W/pr,H/pr);R.setScissor(0,0,W/pr,H/pr);R.setScissorTest(true);R.render(s,cm);const v=document.createElement('canvas');v.width=W;v.height=H;v.getContext('2d').drawImage(R.domElement,0,R.domElement.height-H,W,H,0,0,W,H);out[r+k]=v;b.head.remove(h)});
    s.remove(b.root);b.root.traverse(o=>{if(o.isMesh)o.material.dispose()})}
  R.setScissorTest(false);R.setViewport(0,0,cw,ch);R.shadowMap.enabled=sh;R.toneMappingExposure=ex;return out}

/* ---- 舞台：緑の卓と、その向こうの2羽 ---- */
function buildHigh(){const g=new THREE.Group();g.visible=false;scene.add(g);const std=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.6,...o}),mesh=(geo,m,x=0,y=0,z=0,sh=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=sh;g.add(q);return q};
  const drape=canvasTex(512,256,(c,w,h)=>{for(let x=0;x<w;x++){const a=.5+.5*Math.sin(x/w*Math.PI*2*9+Math.sin(x/w*Math.PI*4)*.8);c.fillStyle=`rgb(${38+a*88},${8+a*10},${18+a*18})`;c.fillRect(x,0,1,h)}const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'#14060cbb');q.addColorStop(.6,'#14060c00');q.addColorStop(1,'#14060c88');c.fillStyle=q;c.fillRect(0,0,w,h)},[2,1]);
  mesh(new THREE.PlaneGeometry(26,7),new THREE.MeshBasicMaterial({map:drape,toneMapped:false}),0,2.6,-3.2,false);
  const felt=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#1f6b48';c.fillRect(0,0,w,h);for(let i=0;i<14000;i++){c.globalAlpha=.22;c.fillStyle=i%2?'#2b8059':'#17563a';c.fillRect(Math.random()*w,Math.random()*h,2,1)}c.globalAlpha=1},[9,5]);
  const top=mesh(new THREE.PlaneGeometry(26,11),std('#ffffff',{map:felt,roughness:1,envMapIntensity:.5}),0,0,4.5,false);top.rotation.x=-Math.PI/2;top.receiveShadow=true;
  const rail=mesh(new THREE.CylinderGeometry(.11,.11,26,20),std('#6e3a1d',{roughness:.3,clearcoat:.8}),0,.0,-1);rail.rotation.z=Math.PI/2;
  const line=mesh(new THREE.PlaneGeometry(26,.03),new THREE.MeshBasicMaterial({color:lin('#d6a746')}),0,.004,.62,false);line.rotation.x=-Math.PI/2;
  const glow=new Swarm(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowTex(),color:0xa87840,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}),10,g);glow.m.renderOrder=-1;
  const chips=new Swarm(new THREE.CylinderGeometry(.13,.13,.042,28),std('#eeb53a',{metalness:.75,roughness:.3,envMapIntensity:1.5}),96,g);chips.m.castShadow=chips.m.receiveShadow=true;
  const bit=new Swarm(new THREE.PlaneGeometry(.1,.065),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false}),150,g);bit.m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(450),3);bit.m.renderOrder=5;
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1;
  return{g,glow,chips,bit,bits:[],cn:0}}
function highStage(on){if(on&&!HS){HS=buildHigh();HS.face=shootCourt();$('#kt').style.setProperty('--back',`url(${cardBack()})`)}
  for(const o of [...C.cage,...C.roomSet])o.visible=on?false:!C.props.includes(o);HS.g.visible=on;HS.bits.length=0;HS.cn=0;for(const k in B){const b=B[k];b.air=b.run=b.nib=b.shake=0}
  if(!on){view.fixed=null;for(const e of ['#kt','#kbet'])$(e).hidden=true;$('#krow').replaceChildren()}
  sun.position.set(-3.4,6.2,5);sun.target.position.set(0,on?0:1.9,0);document.body.classList.toggle('carding',on);size()}

/* ---- 札の部品 ---- */
const el=(t,k,x)=>{const e=document.createElement(t);if(k)e.className=k;if(x!==undefined)e.textContent=x;return e};
const turnT=()=>calm.matches?.02:.15;
// 1枚分の場所。head=上に出す文字
function slot(head,sub,tag='div'){const e=el(tag,'ks'),h=el('span','kh');h.append(el('b','',head),el('small','',head.length>4?'':sub));const c=el('span','kc');c.append(el('span','kin'));e.append(h,c);if(tag==='button')e.type='button';e.in=c.firstChild;e.box=c;return e}
// 札を置く。c=null は裏向き
function lay(e,c,deal){e.in.replaceChildren();e.in.className=c===null?'kin back':'kin';if(c!==null)e.in.append(cardFace(c));e.box.classList.add('on');if(deal){e.box.classList.remove('deal');void e.box.offsetWidth;e.box.classList.add('deal');sfx('card')}}
async function flip(w,e,c){const t=turnT();e.in.style.transition=`transform ${t}s ease-in`;e.in.style.transform='scaleX(0)';await w(t);lay(e,c);e.in.style.transition=`transform ${t}s ease-out`;e.in.style.transform='';sfx('card');await w(t)}

/* ---- 進行 ---- */
function playHigh(){return new Promise(ok=>{const q=high={st:'bet',runs:0,bet:0,last:0,show:S.coin,t:0,mood:'idle',mt:0,w:s=>new Promise(r=>timers.push({t:clock+s,f:()=>{if(high===q&&!q.stop)r()}})),
  out(care){if(q.stop)return;q.stop=true;ok({runs:q.runs,care,effect:{mood:q.runs?4:0,pair:q.runs?1:0}})}};fontReady().then(()=>{faces.clear()});highBet(q)})}
const N=n=>n.toLocaleString();
function highMood(q,m){q.mood=m;q.mt=0}
// 下の左右と中央のボタン。null は隠す。wait=押しまちがいを防ぐため、押せるようになるまでの秒数
function keys(q,l,r,m,wait=0){const set=(s,o)=>{const b=$(s);b.hidden=!o;if(!o)return;b.replaceChildren(o[0]);if(o[1])b.append(el('small','',o[1]));b.className=o[3]||'';b.disabled=wait>0;b.onclick=()=>{if(high===q&&!q.stop&&!b.disabled)o[2]()}};set('#kLo',l);set('#kHi',r);set('#kTake',m);
  const id=q.kid=(q.kid||0)+1;if(wait)q.w(wait).then(()=>{if(q.kid===id)for(const s of ['#kLo','#kHi','#kTake'])$(s).disabled=false})}
const lock2=()=>{for(const s of ['#kLo','#kHi','#kTake'])$(s).disabled=true};
const tell=(t,k='')=>{const e=$('#kmsg');e.textContent=t;e.className=k};
// 賭けの画面
function highBet(q){q.st='bet';q.u=null;q.bet=0;highMood(q,'idle');$('#kt').hidden=true;$('#kbet').hidden=false;const broke=S.coin<HIGH.min;
  $('#klad').replaceChildren(...HIGH.pay.map((p,i)=>{const e=el('li');e.append(el('small','',`${i+1}枚`),el('b','',`${p}倍`),el('span'));return e}));
  const upd=()=>{for(const b of document.querySelectorAll('#kchip button')){const v=b.dataset.v;b.disabled=broke||(v==='0'?!q.bet:v==='last'?!q.last||q.last>S.coin||q.bet===q.last:v==='all'?q.bet===S.coin:q.bet+ +v>S.coin);if(v==='last')b.textContent=q.last?`前と同じ ${N(q.last)}`:'前と同じ'}
    $('#kSum b').textContent=N(q.bet);[...$('#klad').children].forEach((e,i)=>{e.lastChild.textContent=q.bet?N(prizeOf(q.bet,i)):''});const go=$('#kGo');go.disabled=!broke&&q.bet<HIGH.min;go.textContent=broke?'お世話で稼ぐ':q.bet?'配る':'賭け金を決める'};
  for(const b of document.querySelectorAll('#kchip button'))b.onclick=()=>{const v=b.dataset.v;q.bet=v==='0'?0:v==='all'?S.coin:v==='last'?q.last:Math.min(S.coin,q.bet+ +v);sfx(v==='0'?'tap':'count');upd()};
  $('#kRule').textContent=broke?'コインが足りません。お世話をすると稼げます':'次の札が、今の札より強い（ハイ）か弱い（ロー）かを当てます';$('#kGo').onclick=()=>broke?q.out(true):highStart(q);upd()}
// 賞金の表示を、今の状態に合わせる。k=色（ok 当たり、ng はずれ）、got=受け取った枚数
function highPot(q,k='',got=null){const u=q.u,e=$('#kPot'),v=got??(u.end?0:u.hit?u.prize:u.n),t=got!==null?'受け取り':u.end||u.hit?'今の賞金':'賭け金';q.seen={v:q.seen?.v??v,to:v};if(!u.hit&&!u.end&&got===null)q.seen.v=v;
  const nx=u.end||got!==null?'':!u.full?`次に当たると ${N(prizeOf(u.n,u.hit))}`:u.canDouble?`ダブルダウンで勝つと ${N(Math.min(COIN.max,u.prize*2))}`:'';
  e.children[0].textContent=t;e.children[2].textContent=nx;e.className='';void e.offsetWidth;e.className=k}
// 手もとの賞金を保存する。画面を閉じても、次に開いたときにコインへ戻る
const hold=q=>{S.high.keep=q.u.keep;save()};
async function highStart(q){if(q.st!=='bet'||q.bet<HIGH.min||q.bet>S.coin)return;q.st='busy';q.last=q.bet;const u=q.u=new HighRule(q.bet);S.coin-=q.bet;S.high.n++;hold(q);q.runs++;
  $('#kbet').hidden=true;$('#kt').hidden=false;$('#kt').className='';tell('');keys(q,null,null,null);q.seen=null;highPot(q);
  q.sl=[slot('はじめ',''),...HIGH.pay.map((p,i)=>slot(N(prizeOf(q.bet,i)),`${i+1}枚目`))];$('#krow').replaceChildren(...q.sl);$('#krow').className='';
  await q.w(.25);lay(q.sl[0],null,true);await q.w(.22);lay(q.sl[1],null,true);await q.w(.3);await flip(q.w,q.sl[0],u.now);highAsk(q)}
function highAsk(q,t){const u=q.u;q.st='ask';highMood(q,'look');q.sl.forEach((e,i)=>{e.classList.toggle('now',i===u.hit);e.classList.toggle('next',i===u.hit+1)});tell(t||`「${RANK[rankOf(u.now)]}」より強い？ 弱い？`);
  const r=rankOf(u.now);keys(q,['ロー',r?'弱い':'これより下はない',()=>highGuess(q,false),'lo'],['ハイ',r<12?'強い':'これより上はない',()=>highGuess(q,true),'hi'],u.hit?[`${N(u.prize)}コインを受け取って終わる`,'',()=>highTake(q)]:null,.12)}
async function highGuess(q,up){if(q.st!=='ask')return;q.st='busy';lock2();const u=q.u,e=q.sl[u.hit+1],was=q.sl[u.hit];tell(up?'ハイ…':'ロー…');sfx('pickup');highMood(q,'wait');const {c,res}=u.guess(up);hold(q);
  await q.w(calm.matches?.1:.4);await flip(q.w,e,c);
  if(res==='tie'){tell('同じ強さなので引き分け。もう1枚引きます','tie');sfx('meet');await q.w(1);e.box.classList.add('back1');await q.w(.3);lay(was,c);e.box.classList.remove('back1');lay(e,null,true);await q.w(.3);highAsk(q);return}
  if(res==='lose'){e.classList.add('ng');highPot(q,'ng');tell(`${cardName(c)}。はずれです`,'ng');sfx('wrong');highMood(q,'sad');await q.w(.9);highEnd(q,`はずれ。賭けた${N(u.n)}コインは戻りません`,'ng');return}
  e.classList.add('ok');highPot(q,'ok');highMood(q,'joy');if(!u.full){sfx('right');tell(`当たり！ 賞金 ${N(u.prize)}コイン`,'ok');await q.w(.75);lay(q.sl[u.hit+1],null,true);await q.w(.2);highAsk(q);return}
  S.high.hit++;save();sfx('solve');sfx('cheer');burst(110);tell(`${HIGH.pay.length}枚成功！ 賞金 ${N(u.prize)}コイン`,'ok');await q.w(1.5);highOffer(q)}
// 賞金を受け取るか、ダブルダウンで勝負するか
function highOffer(q){const u=q.u;q.st='offer';highMood(q,'idle');if(!u.canDouble){highTake(q);return}
  tell(`勝つと ${N(Math.min(COIN.max,u.prize*2))}コイン、負けると 0。${u.won?`いま${u.won}連勝、あと${HIGH.dbl-u.won}回まで`:`${HIGH.dbl}回まで続けられます`}`);
  keys(q,['受け取る',`${N(u.prize)}コイン`,()=>highTake(q),'get'],['ダブルダウン','賞金を2倍に',()=>highDouble(q),'dd'],null,.6)}
async function highDouble(q){if(q.st!=='offer')return;q.st='busy';lock2();const u=q.u.deal();hold(q);keys(q,null,null,null);tell('親の札は…');highMood(q,'wait');
  q.sl=[slot('親',''),...Array.from({length:HIGH.picks},(_,i)=>{const e=slot('',`${i+1}`,'button');e.disabled=true;e.setAttribute('aria-label',`伏せた札 ${i+1}枚目`);e.onclick=()=>highPick(q,i);return e})];$('#krow').replaceChildren(...q.sl);$('#krow').className='dbl';$('#kt').className='dbl';
  await q.w(.2);for(const e of q.sl){lay(e,null,true);await q.w(.13)}await q.w(.25);await flip(q.w,q.sl[0],u.boss);q.sl[0].classList.add('now');q.st='pick';highMood(q,'look');for(const e of q.sl.slice(1)){e.disabled=false;e.classList.add('can')}
  tell(`親は「${RANK[rankOf(u.boss)]}」。これより強い札を、${HIGH.picks}枚から1枚選んでください`)}
async function highPick(q,i){if(q.st!=='pick')return;q.st='busy';const u=q.u,was=u.prize,{c,res}=u.pick(i);if(res==='win')S.high.dbl=Math.max(S.high.dbl,u.won);hold(q);for(const e of q.sl.slice(1)){e.disabled=true;e.classList.remove('can')}const e=q.sl[i+1];e.classList.add('mine');sfx('pickup');highMood(q,'wait');tell('選ばなかった札は…');
  // 選ばなかった札を左から1枚ずつ開き、自分の札は最後に開く
  await q.w(.35);for(const [j,o] of q.sl.slice(1).entries())if(j!==i){o.classList.add('off');await flip(q.w,o,u.down[j]);o.setAttribute('aria-label',cardName(u.down[j]));await q.w(.12)}
  tell('あなたの札は…');if(!calm.matches)sfx('drum');await q.w(calm.matches?.2:.85);await flip(q.w,e,c);e.setAttribute('aria-label',cardName(c));
  if(res==='win'){e.classList.add('ok');sfx('solve');highMood(q,'joy');burst(50+u.won*20);tell(`勝ち！ ${N(was)} → ${N(u.prize)}コイン`,'ok')}
  if(res==='lose'){e.classList.add('ng');q.sl[0].classList.add('ok');sfx('wrong');highMood(q,'sad');tell('親の勝ち。賞金はなくなりました','ng')}
  if(res==='tie'){sfx('meet');tell('同じ強さなので引き分け。賞金はそのままです','tie')}
  highPot(q,res==='win'?'ok':res==='lose'?'ng':'');await q.w(1.5);
  if(res==='lose')highEnd(q,`ダブルダウンで負けました。受け取りは0コインです`,'ng');else highOffer(q)}
// 受け取り。足すのは、保存してある賞金
function highTake(q){if(q.st!=='ask'&&q.st!=='offer')return;q.st='busy';lock2();const u=q.u,n=S.high.keep;S.coin=clamp(S.coin+n,0,COIN.max);S.high.keep=0;S.high.top=Math.max(S.high.top,n);save();coinShow();sfx('coin');if(u.won||u.full)sfx('clear');highMood(q,'joy');burst(40);
  highPot(q,'ok',n);const d=n-u.n;highEnd(q,`${u.won===HIGH.dbl?`${HIGH.dbl}連勝達成！ `:''}${N(n)}コインを受け取りました（${d>=0?'+':''}${N(d)}）`,'ok')}
function highEnd(q,t,k){q.st='over';if(tire())save();else save();tell(t,k);const broke=S.coin<HIGH.min;keys(q,[broke?'お世話で稼ぐ':'かごにもどる','',()=>q.out(broke),'get'],['もう一度','',()=>{fade();highBet(q)},'hi'],null,.5)}
function burst(n){if(calm.matches)return;for(let i=0;i<n&&HS.bits.length<150;i++){const s=i%2?1:-1;HS.bits.push({x:s*rnd(1.8,3),y:.2,z:rnd(-.6,.4),vx:-s*rnd(.3,2.2),vy:rnd(2.6,5.4),l:rnd(1.4,2.6),r:rnd(0,6),c:lin(['#f2c21d','#d3122f','#fff8ec','#2f9442','#2563c9'][i%5])})}}

/* ---- 毎フレーム ---- */
function highTick(dt){const q=high,T=HS;if(q.stop)return;q.t+=dt;q.mt+=dt;const m=$('main'),W=m.clientWidth,H=m.clientHeight;
  if(q.W!==W||q.H!==H){q.W=W;q.H=H;const w=Math.min((W-28-5*12)/6.5,(H-52)*.36/1.4,190);$('#kt').style.setProperty('--cw',Math.floor(w)+'px')}
  const u=q.u,inHand=q.st!=='bet'&&q.st!=='over';$('#kQ').hidden=inHand;$('#kPot').hidden=!u||q.st==='bet';
  // 今の賞金を、2羽の間に大きく出す。めくり終わるまでは結果を見せない（q.seen は highPot が更新する）
  if(u&&q.seen){const e=$('#kPot'),p=q.seen;p.v=Math.abs(p.to-p.v)<1.5||calm.matches?p.to:mixN(p.v,p.to,1-Math.exp(-9*dt));const s=N(Math.round(p.v)),b=e.children[1].firstChild;if(b.textContent!==s)b.textContent=s}
  if(q.show!==S.coin){const was=q.show;q.show=Math.abs(S.coin-was)<1.5?S.coin:mixN(was,S.coin,1-Math.exp(-7*dt));if(S.coin>was&&Math.round(was)!==Math.round(q.show))sfx('count')}const c=N(Math.round(q.show));if($('#kCoin').textContent!==c)$('#kCoin').textContent=c;
  // 2羽は卓の向こうの左右。札を見つめ、当たると跳ね、はずれるとうつむく
  const sp=Math.min(2.5,1.05*W/H);for(const k in B){const b=B[k],s=k==='silver'?-1:1,joy=q.mood==='joy'&&q.mt<2.2,h=joy&&!calm.matches?Math.abs(Math.sin(clock*7+s))*.22:0;b.pos.set(s*sp,h,-.35);b.nib=b.shake=b.run=0;b.air=h>.03?.4:0;b.flap+=dt*24;
    const P={tilt:0,roll:0,crouch:0,wet:0,shut:0,tail:0,yaw:-s*.35,hy:-s*.2,hp:0,hr:.1*Math.sin(clock*.9+s*2),open:0,gape:0,fluff:.1};
    if(q.mood==='look')Object.assign(P,{hp:.38,hy:-s*.45,hr:.2*Math.sin(clock*1.3+s)});if(q.mood==='wait')Object.assign(P,{hp:.3,hy:-s*.5,crouch:.5,tilt:.16,fluff:0});if(joy)Object.assign(P,{open:h>.06?.7:0,hp:-.25,gape:Math.sin(clock*9+s)>.3?.8:0});if(q.mood==='sad')Object.assign(P,{hp:.55,hr:s*.2,shut:.45,fluff:.9,tail:-.3});Object.assign(b.want,P)}
  // 賞金の分だけ、コインの山が高くなる
  const pot=inHand&&u?q.seen?.to||0:0,to=pot?clamp(Math.round(5*Math.log2(pot/10+1)),3,80):0;T.cn+=clamp(to-T.cn,-dt*70,dt*40);T.chips.begin();{const n=Math.round(T.cn),p=[0,1,-1,2,-2,3,-3,4],per=n>40?10:7;for(let i=0;i<n;i++){const a=Math.floor(i/per),j=i%per;T.chips.put((p[a]??0)*.31+Math.sin(i*7.3)*.012,.021+j*.043,-.3+(a%2)*.1+Math.cos(i*5.1)*.012)}}T.chips.end();
  T.glow.begin();for(const s of [-1,1])T.glow.put(s*(sp+.2),1,-2.9,4.2,0);T.glow.put(0,1.3,-2.8,3+.1*Math.sin(clock*2));T.glow.end();
  T.bit.begin();for(let i=T.bits.length-1;i>=0;i--){const b=T.bits[i];b.l-=dt;if(b.l<=0){T.bits.splice(i,1);continue}b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy-=5*dt}for(const b of T.bits){T.bit.m.setColorAt(Math.min(T.bit.i,149),b.c);T.bit.put(b.x,b.y,b.z,1,b.r+clock*2,1,clock*3+b.r)}T.bit.end();T.bit.m.instanceColor.needsUpdate=true;
  // 2羽の足もとが、画面の上から3分の1ほどに来るように映す
  const vh=3.9,d=vh/2/Math.tan(cam.fov*Math.PI/360);view.fixed={free:{p:V(0,-.55+d*.3,d),t:V(0,-.55,0)}}}
$('#kQ').onclick=()=>{const q=high;if(q&&(q.st==='bet'||q.st==='over'))q.out(false)};
addEventListener('keydown',e=>{const q=high;if(!q||q.stop||e.repeat||$('#kt').hidden)return;const s={ArrowLeft:'#kLo',ArrowDown:'#kLo',ArrowRight:'#kHi',ArrowUp:'#kHi'}[e.key];if(s){e.preventDefault();const b=$(s);if(!b.hidden&&!b.disabled)b.click();return}if(q.st==='pick'&&/^[1-9]$/.test(e.key))q.sl[+e.key]?.click()});
