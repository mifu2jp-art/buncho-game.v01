/* 「文鳥レース」の見た目と進行。規則、倍率、払い戻しは race.js
   流れ: 下見と賭け（raceBet） → 出走 → 着順と払い戻し（raceOver） → 次のレース */
let race=null,RS=null;
SKY.rday={sun:'#fff4de',i:1.7,room:'#ffffff',ex:1.02,env:.95};SKY.reve={sun:'#ffbe82',i:1.7,room:'#ffffff',ex:1,env:.7};SKY.rnight={sun:'#c9d6ff',i:1.05,room:'#ffffff',ex:1.05,env:.5};
const RLOOK=[['day','昼'],['eve','夕方'],['night','夜']];
// 枠の色。帽子、番号札、画面の表示に共通で使う
const RCOL=[['#f7f4ec','#33251d'],['#2b2a30','#ffffff'],['#d3122f','#ffffff'],['#2563c9','#ffffff'],['#f2c21d','#33251d'],['#2f9442','#ffffff']];
const laneZ=i=>-1.75+i*.7;                       // 枠ごとの奥行き。1番がいちばん奥
const RN=i=>RUNNERS[i].name||nm(RUNNERS[i].k);
function coinShow(){$('#coinN').textContent=S.coin.toLocaleString()}
// コインを増減する唯一の入口。稼いだときは枚数を浮かべる
function coin(n,quiet){S.coin=clamp(Math.round(S.coin+n),0,COIN.max);coinShow();if(quiet||!n)return;const e=$('#coinUp');e.textContent=(n>0?'+':'')+n;e.className='';void e.offsetWidth;e.className='on';sfx('coin')}

$('#coinUp').onanimationend=e=>{e.target.className=''};
/* ---- 庭のレース場 ---- */
function buildRace(){const g=new THREE.Group();g.visible=false;scene.add(g);let sd=77;const R1=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+R1()*(b-a);
  const std=(c,o={})=>new THREE.MeshStandardMaterial({color:lin(c),roughness:.7,...o}),basic=o=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),mesh=(geo,m,to=g,x=0,y=0,z=0,sh=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=sh;to.add(q);return q};
  const LEN=150,X0=-22,mid=X0+LEN/2;
  // 遠くの景色。カメラについてくる
  const back=(top,low,hill,extra)=>canvasTex(1024,256,(c,w,h)=>{const s=document.createElement('canvas');s.width=256;s.height=64;const k=s.getContext('2d'),q=k.createLinearGradient(0,0,0,64);q.addColorStop(0,top);q.addColorStop(.72,low);k.fillStyle=q;k.fillRect(0,0,256,64);extra?.(k,R1);
      for(let j=0;j<3;j++)for(let i=0;i<34;i++){k.fillStyle=hill[(i+j)%hill.length];const x=R1()*270-7;k.beginPath();k.ellipse(x,50+j*5+R1()*3,5+R1()*8,5+R1()*6-j,0,0,7);k.fill()}
      c.imageSmoothingQuality='high';c.drawImage(s,0,0,w,h);c.globalAlpha=.25;for(const [x,y] of [[-5,0],[5,0],[0,-5],[0,5]])c.drawImage(s,x,y,w,h)});
  const cloud=(col,n)=>(k,r)=>{k.fillStyle=col;for(let i=0;i<n;i++){const x=r()*256,y=6+r()*20;for(let j=0;j<5;j++){k.beginPath();k.ellipse(x+j*5-10,y+Math.abs(j-2)*1.3,6,3.6,0,0,7);k.fill()}}};
  const sky={day:back('#7cc4ee','#e6f3ea',['#5f9a48','#7fb65a','#4d8540','#93c46c'],cloud('rgba(255,255,255,.75)',5)),eve:back('#5d76b8','#ffc58a',['#5c6b3f','#7a7d45','#4a5a3c','#8c7a48'],(k,r)=>{k.fillStyle='#fff1c4';k.beginPath();k.arc(196,37,6,0,7);k.fill();cloud('rgba(255,196,160,.6)',5)(k,r)}),night:back('#101a40','#3f4f86',['#24402f','#2f4d38','#1c3428','#375a40'],(k,r)=>{for(let i=0;i<70;i++){k.fillStyle=`rgba(255,250,225,${.3+r()*.7})`;k.fillRect(r()*256,r()*40,1,1)}k.fillStyle='#fff6d6';k.beginPath();k.arc(60,14,5,0,7);k.fill()})};
  const wall=mesh(new THREE.PlaneGeometry(64,16),basic({map:sky.day}),g,0,5.4,-17,false);wall.renderOrder=-9;
  // 芝、走る道、白い柵
  const grass=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#6fa44b';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.strokeStyle=['#5d9140','#83b75c','#779f45','#94c26b'][i%4];c.globalAlpha=.5;const x=R1()*w,y=R1()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+rr(-3,3),y-rr(3,9));c.stroke()}c.globalAlpha=1},[34,7]);
  const lawn=mesh(new THREE.PlaneGeometry(LEN+60,44),std('#ffffff',{map:grass,roughness:1}),g,mid,-.02,-1,false);lawn.rotation.x=-Math.PI/2;lawn.receiveShadow=true;
  const dirt=canvasTex(1024,512,(c,w,h)=>{c.fillStyle='#d9b98c';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=['#c8a473','#e6cba3','#bd966a','#f0dcb8'][i%4];c.globalAlpha=.4;c.fillRect(R1()*w,R1()*h,1+R1()*5,1+R1()*2)}c.globalAlpha=.75;c.fillStyle='#fffaf0';for(let i=1;i<6;i++)c.fillRect(0,h*i/6-2.5,w,5);c.globalAlpha=1},[LEN/9,1]);
  const road=mesh(new THREE.PlaneGeometry(LEN,4.2),std('#ffffff',{map:dirt,roughness:.95}),g,mid,0,0,false);road.rotation.x=-Math.PI/2;road.receiveShadow=true;
  const many=(geo,m,list,sh=true)=>{const q=new THREE.InstancedMesh(geo,m,list.length);list.forEach((f,i)=>q.setMatrixAt(i,f));q.castShadow=sh;q.receiveShadow=true;q.frustumCulled=false;g.add(q);return q};
  const white=std('#fbf8f0',{roughness:.45}),red=std('#c2152f',{roughness:.45});
  {const P=[];for(let x=X0;x<X0+LEN;x+=1.5)P.push(at3(x,.32,-2.35));many(rbox(.09,.64,.09,.03),white,P);const F=[];for(let x=X0;x<X0+LEN;x+=1.5)F.push(at3(x,.13,2.35));many(rbox(.08,.26,.08,.03),white,F)}
  for(const [y,z,r] of [[.6,-2.35,.045],[.34,-2.35,.032],[.25,2.35,.035]]){const b=mesh(new THREE.CylinderGeometry(r,r,LEN,8),white,g,mid,y,z);b.rotation.z=Math.PI/2}
  // 生け垣、花、草むら
  const leaf=new THREE.SphereGeometry(1,20,13);{const p=leaf.attributes.position;for(let i=0;i<p.count;i++){const v=V(0,0,0).fromBufferAttribute(p,i),k=1+.13*Math.sin(v.x*9+v.y*5)*Math.sin(v.z*8+v.y*6);p.setXYZ(i,v.x*k,v.y*k,v.z*k)}leaf.computeVertexNormals();const n=leaf.attributes.normal,a=V(0,0,0),b=V(0,0,0);for(let j=0;j<14;j++){const i=j*21,k=i+20;a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,k)).normalize();n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(k,a.x,a.y,a.z)}}   // 継ぎ目が線に見えないよう、両端の向きをそろえる
  const tint=(q,cs)=>{const c=cs.map(lin);for(let i=0;i<q.count;i++)q.setColorAt(i,c[i%c.length]);q.instanceColor.needsUpdate=true};
  {const L=[];for(let x=X0;x<X0+LEN;x+=.95)L.push(at3(x+rr(-.2,.2),rr(.45,.7),-7.2+rr(-.3,.3),0,rr(0,6),0,rr(.9,1.25)));tint(many(leaf,std('#ffffff',{roughness:1}),L,false),['#4f8a3c','#5f9b47','#457c36','#6ca851'])}
  {const L=[];for(let i=0;i<34;i++)L.push(at3(X0+i*4.5+rr(-1,1),rr(2.4,3.6),-11+rr(-1.5,1),0,rr(0,6),0,rr(1.6,2.5)));tint(many(leaf,std('#ffffff',{roughness:1}),L,false),['#6fa855','#5b9548','#86b865','#e9a9b6'])}
  {const f=fuse([...Array.from({length:6},(_,i)=>[new THREE.SphereGeometry(.05,6,4),at3(Math.cos(i*1.047)*.06,.3,Math.sin(i*1.047)*.06,0,0,0,1,.5,1),'#ffffff']),[new THREE.SphereGeometry(.035,8,6),at3(0,.315,0),'#f2c21d']]),st=new THREE.CylinderGeometry(.01,.012,.3,5),L=[],M=[];for(let i=0;i<260;i++){const x=X0+R1()*LEN,near=i%4===0,z=near?rr(2.7,3.6):rr(-6.3,-5.6),s=rr(.7,1.3);L.push(at3(x,0,z,rr(-.2,.2),rr(0,6),0,s));M.push(at3(x,.15*s,z,0,0,0,s))}tint(many(f,std('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),L,false),['#ffffff','#f6a8ba','#f8d96a','#c7a4e6','#ff8f7a']);many(st,std('#5a8f3e'),M,false)}
  {const L=[];for(let i=0;i<420;i++){const near=i%3===0;L.push(at3(X0+R1()*LEN,0,near?rr(2.5,4.2):rr(-6.6,-2.6),rr(-.3,.3),rr(0,6),0,rr(.18,.4)))}many(PEALEAF,std('#6da64a',{side:THREE.DoubleSide}),L,false)}
  // 観客席。段の上で、文鳥の絵を並べて応援させる
  const wood=std('#ffffff',{map:WOOD('#cf9f68','#7a4d24',[8,1]),roughness:.7}),stand=new THREE.Group();g.add(stand);[0,1].forEach(i=>mesh(rbox(27,.42+i*.42,.75,.04),wood,stand,0,.21+i*.21,-3.75-i*.75));
  // 小枝、たね、スタートの門、ゴール
  const twig=fuse([[new THREE.CylinderGeometry(.055,.07,4.1,8),at3(0,.07,0,Math.PI/2),'#8a5f38'],[new THREE.CylinderGeometry(.02,.03,.5,6),at3(-.12,.16,.9,.3,0,.9),'#8a5f38'],[new THREE.CylinderGeometry(.02,.03,.45,6),at3(.12,.15,-1,-.3,0,-.9),'#8a5f38'],[PEALEAF,at3(-.32,.3,.98,.6,1,0,.3),'#6faf4a'],[PEALEAF,at3(.3,.28,-1.08,.6,4,0,.3),'#6faf4a']]),tw=[0,1,2].map(()=>mesh(twig,std('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),g));
  const seeds=RUNNERS.map(()=>{const q=new THREE.InstancedMesh(new THREE.SphereGeometry(.035,7,5),std('#e3b04a'),14);for(let i=0;i<14;i++)q.setMatrixAt(i,at3(rr(-.16,.16),.03,rr(-.14,.14),0,0,0,rr(.8,1.3)));q.visible=false;q.frustumCulled=false;g.add(q);return q});
  const gate=new THREE.Group();g.add(gate);for(let i=0;i<=6;i++)mesh(rbox(.08,1.35,.07,.02),white,gate,.45,.67,-2.1+i*.7);mesh(rbox(.16,.2,4.4,.04),red,gate,.45,1.4,0);const bar=[0,1,2,3,4,5].map(i=>mesh(rbox(.05,.09,.6,.02),red,gate,.45,.45,laneZ(i)));
  const goal=new THREE.Group();g.add(goal);const chk=canvasTex(128,512,(c,w,h)=>{for(let i=0;i<4;i++)for(let j=0;j<16;j++){c.fillStyle=(i+j)%2?'#26201d':'#ffffff';c.fillRect(i*32,j*32,32,32)}}),line=mesh(new THREE.PlaneGeometry(.7,4.2),std('#ffffff',{map:chk}),goal,.35,.006,0,false);line.rotation.x=-Math.PI/2;line.receiveShadow=true;
  for(const z of [-2.55,2.55])mesh(new THREE.CylinderGeometry(.07,.08,2.8,12),white,goal,.35,1.4,z);
  const sign=canvasTex(1024,192,(c,w,h)=>{c.fillStyle='#c2152f';c.fillRect(0,0,w,h);c.strokeStyle='#ffe9b8';c.lineWidth=10;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#fff8ec';c.font='bold 118px "Zen Maru Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('ゴール',w/2,h/2+6)});
  const sg=mesh(rbox(.1,.75,5.3,.03),red,goal,.35,2.6,0);const sf=mesh(new THREE.PlaneGeometry(3.6,.675),new THREE.MeshBasicMaterial({map:sign,toneMapped:false}),goal,-1.2,2.3,-2.5,false);sf.rotation.y=.25;
  // 旗の飾り
  {const f=new THREE.Shape();f.moveTo(-.16,0);f.lineTo(.16,0);f.lineTo(0,-.34);const L=[];for(let x=X0;x<X0+LEN;x+=.55){const u=((x-X0)%6)/6;L.push(at3(x,2.55-Math.sin(u*Math.PI)*.5,-5.3))}tint(many(new THREE.ShapeGeometry(f),std('#ffffff',{side:THREE.DoubleSide}),L,false),['#d3122f','#fbf8f0','#f2c21d','#2f9442','#fbf8f0','#2563c9']);const P=[];for(let x=X0;x<X0+LEN;x+=6)P.push(at3(x,1.28,-5.3));many(new THREE.CylinderGeometry(.04,.05,2.6,8),white,P,false)}
  // 夜の明かり
  const lamp=new Swarm(new THREE.PlaneGeometry(1,1),basic({map:glowTex(),color:0xffd890,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),60,g);lamp.m.renderOrder=3;
  // 表彰台
  const pod=new THREE.Group();g.add(pod);const num=(t,bg,fg)=>canvasTex(128,128,c=>{c.fillStyle=bg;c.beginPath();c.arc(64,64,60,0,7);c.fill();c.lineWidth=6;c.strokeStyle=bg==='#f7f4ec'?'#c9b89c':'#fffaf0';c.beginPath();c.arc(64,64,57,0,7);c.stroke();c.fillStyle=fg;c.font='bold 84px "Zen Maru Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,64,69)});
  [[0,.75,'#e2a93f'],[-1.15,.5,'#b9c0c9'],[1.15,.32,'#c07a45']].forEach(([x,h,c],i)=>{mesh(rbox(1.1,h,1,.05),std(c,{metalness:.35,roughness:.4}),pod,x,h/2,0);mesh(new THREE.PlaneGeometry(.3,.3),basic({map:num(i+1,'#fffaf0','#8f0c20'),transparent:true}),pod,x,h/2,.51,false)});
  // 6羽。2羽は鳥かごの子、残りはここで作る。羽毛の層を減らして軽くする
  const birds=RUNNERS.map(q=>{if(B[q.k])return B[q.k];const b=new Bird(q.k,scene);b.root.visible=false;b.root.traverse(o=>{if(o.isMesh)o.castShadow=false});b.lean.children[0].castShadow=true;for(const s of b.shells)s.count=7;b.extra=true;return b});
  const caps=birds.map((b,i)=>{const h=new THREE.Group(),m=std('#ffffff',{roughness:.55,side:THREE.DoubleSide});mesh(new THREE.SphereGeometry(.2,24,10,0,6.284,0,1.12),m,h);const v=mesh(new THREE.CircleGeometry(.12,20,Math.PI,Math.PI),m,h,0,.085,.165,false);v.rotation.x=-Math.PI/2-.12;v.scale.y=.9;mesh(new THREE.SphereGeometry(.026,10,8),m,h,0,.205,0,false);h.position.set(0,.197,.035);h.rotation.x=-.16;h.visible=false;h.userData.m=m;b.head.add(h);return h});
  const tags=RCOL.map(([bg,fg],i)=>{const q=new THREE.Sprite(new THREE.SpriteMaterial({map:num(i+1,bg,fg),transparent:true,depthTest:false,toneMapped:false}));q.scale.setScalar(.34);q.renderOrder=8;q.visible=false;g.add(q);return q});
  const pick=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(128,128,c=>{c.fillStyle='#ffd23f';c.strokeStyle='#8f0c20';c.lineWidth=9;c.lineJoin='round';c.beginPath();c.moveTo(18,22);c.lineTo(110,22);c.lineTo(64,104);c.closePath();c.fill();c.stroke()}),transparent:true,depthTest:false,toneMapped:false}));pick.scale.setScalar(.3);pick.renderOrder=9;g.add(pick);
  // 紙ふぶきと土ぼこり
  const bit=new Swarm(new THREE.PlaneGeometry(.11,.07),basic({side:THREE.DoubleSide}),170,g);bit.m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(510),3);
  // 観客の絵。6羽を1羽ずつ描き、羽を閉じた姿と広げた姿を作る
  const s2=new THREE.Scene();s2.environment=scene.environment;const l2=new THREE.DirectionalLight(0xffffff,1.5);l2.position.set(-3,6,6);s2.add(l2,l2.target);const n=6,rt=new THREE.WebGLRenderTarget(256*n,512,{samples:4,type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),cm=new THREE.PerspectiveCamera(14,1,.5,30);cm.position.set(0,.62,7);cm.lookAt(0,.56,0);
  const old=new THREE.Color(),al=R.getClearAlpha();R.getClearColor(old);R.setClearColor(0,0);const crowd=[];
  birds.forEach((b,i)=>{const vis=b.root.visible,keep={p:{...b.p},w:{...b.want},pos:b.pos.clone(),f:b.flap,k:b.blink};s2.add(b.root);b.root.visible=true;for(let j=0;j<2;j++){for(const k in b.want)b.want[k]=b.p[k]=0;Object.assign(b.p,{yaw:.25,open:j,hp:j?-.35:0,gape:j});Object.assign(b.want,b.p);b.pos.set(0,0,0);b.flap=1.2;b.blink=9;b.update(0);rt.viewport.set(i*256,j*256,256,256);rt.scissor.set(i*256,j*256,256,256);rt.scissorTest=true;R.setRenderTarget(rt);R.render(s2,cm);
      const q=new THREE.PlaneGeometry(1.72,1.72),a=q.attributes.uv;q.translate(0,.56,0);for(let k=0;k<a.count;k++)a.setXY(k,(i+a.getX(k))/n,(j+a.getY(k))/2);const w=new Swarm(q,cutM(rt.texture),16,g);w.m.renderOrder=1;crowd.push(w)}
    scene.add(b.root);b.root.visible=vis;Object.assign(b.p,keep.p);Object.assign(b.want,keep.w);b.pos.copy(keep.pos);b.flap=keep.f;b.blink=keep.k});
  R.setRenderTarget(null);R.setClearColor(old,al);
  const reg=o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}};g.traverse(reg);for(const b of birds)b.root.traverse(reg);envNow=-1;
  return{g,wall,sky,stand,tw,seeds,gate,bar,goal,lamp,pod,birds,caps,tags,pick,bit,bits:[],crowd,seats:Array.from({length:46},(_,i)=>({x:-12.6+(i%23)*1.14+rr(-.12,.12),r:i<23?0:1,k:Math.floor(R1()*6),p:rr(0,6),s:rr(.62,.74)}))}}
function raceStage(on){if(on&&!RS)RS=buildRace();const T=RS;for(const o of [...C.cage,...C.roomSet])o.visible=on?false:!C.props.includes(o);T.g.visible=on;
  T.birds.forEach((b,i)=>{T.caps[i].visible=on;b.root.visible=on||!b.extra;b.root.scale.setScalar(1);b.air=b.run=b.nib=b.shake=0;if(!b.extra)for(const q of b.shells){if(on){q.userData.n??=q.count;q.count=Math.min(q.count,8)}else if(q.userData.n){q.count=q.userData.n;delete q.userData.n}}
    if(!b.extra)b.root.traverse(o=>{if(on){o.userData.cast??=o.castShadow;o.castShadow=o===b.lean.children[0]}else if('cast'in o.userData){o.castShadow=o.userData.cast;delete o.userData.cast}})});T.bits.length=0;   // 影は体だけにして軽くする。戻るときに元へ戻す
  sun.position.set(-3.4,6.2,5);sun.target.position.set(0,1.9,0);if(!on){view.fixed=null;$('#rbet').hidden=$('#rres').hidden=true}
  const s=sun.shadow.camera,k=on?8.5:3;Object.assign(s,{left:-k,right:k,top:on?6:3.4,bottom:on?-5:-3.2,far:on?28:16});s.updateProjectionMatrix();document.body.classList.toggle('racing',on);size()}
// カメラの向き。x,y=中心 h=見える高さ up=見下ろす強さ side=進む側から振り返る強さ。k=寄る速さ（1で即時）
function raceCam(q,x,y,h,up,side,k=1){const c=q.cam;for(const [n,v] of Object.entries({x,y,h,up,side}))c[n]=mixN(c[n]??v,v,k);view.fixed={c:V(c.x,c.y,0),w:1,h:c.h,up:c.up,side:c.side,flat:true};camera(-1);cam.updateMatrixWorld();
  RS.wall.position.x=c.x-c.side*17;sun.position.set(c.x-2.6,9,8);sun.target.position.set(c.x,.5,0)}

/* ---- 進行 ---- */
function playRace(){return new Promise(ok=>{let kept=null;try{kept=JSON.parse(localStorage.getItem('bunchou-ikusei-bet'))}catch{}
  const q=race={look:'day',st:'bet',runs:0,cam:{},t:0,slow:1,bet:{who:null,kind:kept?.kind==='place'?'place':'win',n:Number.isFinite(kept?.n)?clamp(Math.floor(kept.n),RACE.min,1000):RACE.min},
    out(to){if(q.stop)return;q.stop=true;race.goCare=to;ok({runs:q.runs,care:to,effect:{mood:q.runs?4:0,pair:q.runs?1:0}})}};raceNext(q)})}
function raceNext(q){const T=RS;q.st='bet';q.t=0;q.slow=1;q.runs0=S.race.n;const own=k=>(S.birds[k].food+S.birds[k].mood)/2;q.card=raceCard({silver:own('silver'),gray:own('gray')});q.look=RLOOK[S.race.n%3][0];q.bet.who=null;T.wall.material.map=T.sky[q.look];$('#rres').hidden=true;T.bits.length=0;fade();sky(1);
  q.card.lane.forEach((r,i)=>{T.caps[r].userData.m.color.copy(lin(RCOL[i][0]))});q.laneOf=q.card.lane.reduce((o,r,i)=>(o[r]=i,o),[]);T.birds.forEach(b=>{b.air=b.run=b.shake=b.nib=0});
  raceBet(q);say(S.coin<RACE.min?'コインが足りません。お世話をすると稼げます':'様子も見て、応援する子を選びましょう')}
// 賭けの画面
function raceBet(q){const c=q.card,b=q.bet,broke=S.coin<RACE.min;$('#rbet').hidden=false;$('#rN').textContent=`第${S.race.n+1}レース ${RACE.courses[c.course].name}・${RLOOK[S.race.n%3][1]}`;
  if(!broke)b.n=clamp(b.n,RACE.min,S.coin);
  $('#rcards').replaceChildren(...c.lane.map((r,i)=>{const e=document.createElement('button'),q1=RUNNERS[r],el=(t,x,k)=>{const n=document.createElement(t);n.textContent=x;if(k)n.className=k;return n},box=el('span','','c'),no=el('i',i+1);no.style.cssText=`background:${RCOL[i][0]};color:${RCOL[i][1]}`;const h=el('span','','n');h.append(no,el('b',RN(r)));
    box.append(h,el('small',q1.about),el('small','様子: '+CONDS[c.cond[r]+2],'m'),el('strong',''));e.type='button';e.dataset.r=r;e.append(box);e.onclick=()=>{b.who=b.who===r?null:r;const k=q1.k;sfx('pi',k==='gray'||r>3?'gray':'silver');upd()};return e}));
  const upd=()=>{for(const e of $('#rcards').children){const r=+e.dataset.r;e.setAttribute('aria-pressed',b.who===r);e.querySelector('strong').textContent=c[b.kind][r].toFixed(1)+'倍'}
    for(const e of document.querySelectorAll('#rkind button')){e.setAttribute('aria-pressed',e.dataset.k===b.kind);e.disabled=broke}
    for(const e of document.querySelectorAll('#rchip button')){const v=e.dataset.v==='all'?S.coin:+e.dataset.v;e.disabled=broke||v>S.coin;e.setAttribute('aria-pressed',!broke&&v===b.n)}
    const go=$('#rGo');go.disabled=!broke&&b.who===null;go.textContent=broke?'賭けずに見る':b.who===null?'文鳥を選ぶ':`${b.n}コイン賭けて出走`;$('#rWin').textContent=broke?'':b.who===null?'':`当たると ${Math.floor(b.n*c[b.kind][b.who]+1e-6)}コイン`;$('#rCare').hidden=!broke;$('#rkind').hidden=$('#rchip').hidden=broke};
  for(const e of document.querySelectorAll('#rkind button'))e.onclick=()=>{b.kind=e.dataset.k;upd()};for(const e of document.querySelectorAll('#rchip button'))e.onclick=()=>{b.n=e.dataset.v==='all'?S.coin:+e.dataset.v;upd()};
  $('#rCare').onclick=()=>q.out(true);$('#rGo').onclick=()=>raceStart(q);upd()}
function raceStart(q){if(q.st!=='bet')return;const c=q.card,b=q.bet,n=S.coin<RACE.min||b.who===null?0:b.n;
  // 結果は出走の時点で決まるので、ここで精算して保存する。途中で画面を閉じても、賭けたコインがどちらつかずにならない
  q.res=raceEnd(c.seed,c.d,c.cond);q.paid={...b,n};q.pay=racePay(c,q.paid,q.res.rank);q.from=S.coin;S.coin=clamp(S.coin-n+q.pay,0,COIN.max);S.race.n++;if(q.pay)S.race.hit++;S.race.top=Math.max(S.race.top,q.pay-n);if(n)try{localStorage.setItem('bunchou-ikusei-bet',JSON.stringify({kind:b.kind,n}))}catch{}save();q.runs++;
  q.show=q.from-n;$('#rbet').hidden=true;q.u=new RaceRule(c.seed,c.d,c.cond);q.acc=0;q.st='gate';q.t=0;q.cut=true;q.said=0;q.first=q.res.rank[0];q.photo=q.res.time[1]-q.res.time[0]<.1;
  const T=RS;T.tw.forEach((t,i)=>t.position.set(q.u.tw[i],0,0));T.goal.position.x=c.d;T.stand.position.x=c.d-7;T.gate.position.x=0;q.pod=c.d+12;T.pod.position.set(q.pod,0,.2);fade();sfx('fanfare');say('6羽がゲートに入りました')}
const RSAY={snack:n=>`${n}が道のたねを食べています`,trip:n=>`${n}が小枝につまずきました`,spurt:n=>`${n}が追い上げてきました`,lead:n=>`${n}が先頭に立ちました`};
const RPOSE=[{shut:.8,fluff:.9,hp:.3},{hy:1},{},{crouch:.3,tail:.2},{hp:-.22,gape:.2}];
function raceTick(dt){const q=race,T=RS,W=$('main').clientWidth,H=$('main').clientHeight;if(q.stop)return;q.t+=dt;const c=q.card,lane=q.laneOf;for(const s of T.crowd)s.begin();T.lamp.begin();
  const base={tilt:0,roll:0,crouch:0,hy:0,hp:0,hr:0,open:0,fluff:0,wet:0,shut:0,gape:0,tail:0};
  const inBet=q.st==='bet',run=q.st==='run',res=q.st==='result';T.gate.visible=!inBet&&!res;T.goal.visible=!inBet;T.pod.visible=res;T.stand.visible=!inBet;for(const t of T.tw)t.visible=!inBet&&!res;for(const s of T.seeds)s.visible=false;T.pick.visible=false;
  if(inBet){// 下見。カードの真上に1羽ずつ立たせる
    const el=$('#rcards').children,m=$('main').getBoundingClientRect(),off=e=>{let x=0,y=0;for(;e&&e!==$('main');e=e.offsetParent){x+=e.offsetLeft;y+=e.offsetTop}return[x,y]},b0=el[0]?.querySelector('.c');
    if(b0){const cw=el[0].offsetWidth,top=off(b0)[1],k=Math.max(20,Math.min((top-62)/1.42,cw/.86,230)),h=H/k-.3;raceCam(q,-14,(top-7-H/2)/k,h,.1,0);
      T.birds.forEach((b,r)=>{const e=el[lane[r]],x=-14+(off(e)[0]+cw/2-W/2)/k,cd=c.cond[r],w=clock*1.3+r*1.7,po={...base,...RPOSE[cd+2]};if(cd===-1)po.hy=Math.sin(w*.6)>0?1.1:-1.1;if(cd===0)po.hr=Math.sin(w*.7)>.7?.35:0;const hop=cd>0?Math.max(0,Math.sin(w*(cd>1?4.2:3)))*(cd>1?.09:.06):0;
        if(q.bet.who===r){po.open=.35+.25*Math.sin(clock*9);po.shut=0;po.gape=.4}Object.assign(b.want,po,{yaw:cd===2?0:.28*Math.sin(w*.3)});b.pos.set(x,hop,0);b.air=hop>.02?.4:0;b.run=0;const g=T.tags[lane[r]];g.visible=false;if(q.bet.who===r){T.pick.visible=true;T.pick.position.set(x,1.32+.04*Math.sin(clock*6),0)}})}}
  else{const u=q.u;
    if(q.st==='gate'){if(q.t>2.1){q.st='run';q.t=0;sfx('start');say(`${RACE.courses[c.course].name}、スタートしました`)}}
    if(run||q.st==='run'){// 写真判定になりそうなときと、1着が入る直前は、ゆっくり見せる
      const L=u.order()[0],near=!u.done&&c.d-L.x<1.6||u.done&&u.done<2&&q.photo;q.slow=mixN(q.slow,near?(q.photo?.28:.55):1,1-Math.exp(-9*dt));q.acc+=dt*q.slow;while(q.acc>=RACE.dt){q.acc-=RACE.dt;u.step()}
      for(const [e,i] of u.ev.splice(0)){if(e==='trip'){sfx('thud');const b=u.b[i];puff(b.x,.2,laneZ(lane[i]),8,'#cda574')}if(e==='snack')sfx('peck');if(c.d-L.x<9&&c.d-L.x>-9)continue;if(q.t-q.said>1.7&&(e!=='lead'||q.t-q.said>2.6)||i===q.paid.who&&e!=='lead'){q.said=q.t;say(RSAY[e](RN(i)))}}
      if(u.done&&!q.goal){q.goal=true;sfx('cheer');if(!calm.matches)for(let i=0;i<90;i++)T.bits.push({x:c.d+rnd(-4,5),y:rnd(3,6),z:rnd(-2,2),vx:rnd(-.6,.6),vy:rnd(-1.6,-.6),l:rnd(2.5,4.5),r:rnd(0,6),c:lin(RCOL[i%6][0]),g:0});
        if(q.photo&&q.res.time[1]-q.res.time[0]<.05)banner('写真判定');else banner('ゴール')}
      if(u.done===6&&(q.endT=(q.endT||0)+dt)>.9)raceOver(q)}
    const f=q.acc/RACE.dt,X=u.b.map(b=>mixN(b.px,b.x,f)),ord=u.order();
    T.birds.forEach((b,r)=>{const s=u.b[r],z=laneZ(lane[r]),x=X[r],po={...base};if(res)return;let y=0;const g=T.tags[lane[r]];
      if(q.st==='gate'){Object.assign(po,{yaw:Math.PI/2,tilt:.12,crouch:q.t>1.5?.8:0,hy:q.t<1.3?.5*Math.sin(clock*1.7+r*2):0});b.run=0}
      else{const v=s.v,snack=s.st==='snack',trip=s.st==='trip';b.run=snack?0:1;b.stride+=dt*q.slow*v*4.2;let jump=0;u.tw.forEach((w,j)=>{const k=1-Math.abs(x-w)/.85;if(k>0)jump=Math.max(jump,Math.sin(k*Math.PI/2)*(s.trip[j]?.16:.5))});
        const late=x/c.d>.72&&!s.end;Object.assign(po,{yaw:Math.PI/2,tilt:.42,hp:-.36,open:jump>.2?.9:late?.42+.18*Math.sin(clock*22+r):.1,tail:.35});b.flap+=dt*(late?34:26);if(snack){Object.assign(po,{tilt:.6,hp:1,open:0});b.nib=.7;T.seeds[r].visible=true;T.seeds[r].position.set(x+.42,0,z)}else b.nib=0;b.shake=trip?.7:0;if(trip)Object.assign(po,{tilt:.7,hp:.3,open:.6,shut:1});if(s.end)Object.assign(po,{tilt:.2,hp:-.1,open:.5});
        y=jump+(snack?0:Math.abs(Math.sin(b.stride))*.07);if(!snack&&v>2&&Math.random()<dt*2.2)puff(x-.2,.05,z,1,'#dcc096')}
      b.air=y>.2?.5:0;Object.assign(b.want,po);b.root.visible=true;b.pos.set(x,y,z);g.visible=true;g.position.set(x,y+1.2,z);
      if(q.paid.n&&q.paid.who===r){T.pick.visible=true;T.pick.position.set(x,y+1.55+.04*Math.sin(clock*8),z)}});
    if(q.st==='gate'){T.gate.position.y=0;raceCam(q,1.9-q.t*.35,1.35,4.1,.3,.42,q.cut?1:1);q.cut=false;T.bar.forEach(b=>b.position.y=.45)}
    else if(!res){T.bar.forEach(b=>b.position.y=Math.min(1.5,.45+q.t*7));const as=W/H,lx=X[ord[0].i],mine=q.paid.n?X[q.paid.who]:X[ord[3].i],fin=u.done?c.d:Math.min(lx,c.d+.6),span=clamp(fin-Math.min(mine,X[ord[3].i])+3.4,6.6,10.5),h=clamp(span/as,4.1,6.2);raceCam(q,u.done?c.d-1.4:fin-span*.5+3.1,h*.31,h,.33,u.done||c.d-lx<9?.12:.34,1-Math.exp(-3.4*dt))}
    if(!res){// 観客
      const hot=u.done||c.d-X[ord[0].i]<14;for(const s of T.seats){const h=Math.max(0,Math.sin(clock*(hot?9:3)+s.p));T.crowd[s.k*2+(hot&&h>.45?1:0)].put(T.stand.position.x+s.x,.42+s.r*.42+h*(hot?.2:.05),-3.7-s.r*.75,s.s)}
      put('#rLeft',u.done?'ゴール':`のこり ${Math.max(0,Math.ceil((c.d-X[ord[0].i])/2))}m`);[...$('#rmap').children].forEach((e,i)=>{const r=c.lane[i];e.style.left=clamp(X[r]/c.d)*100+'%';e.classList.toggle('me',!!q.paid.n&&q.paid.who===r)});put('#rTop',ord.slice(0,3).map(b=>lane[b.i]+1).join(' - '))}
    else{const w=q.res.rank;for(const g of T.tags)g.visible=false;T.birds.forEach((b,r)=>{const at=w.indexOf(r);b.nib=b.shake=0;b.run=0;b.root.visible=at<3;if(at>2)return;const [px,ph]=[[0,.75],[-1.15,.5],[1.15,.32]][at],h=at?0:Math.max(0,Math.sin(clock*4.6))*.16;b.pos.set(q.pod+px,ph+h,.2);b.air=h>.03?.4:0;b.flap+=dt*20;Object.assign(b.want,base,{yaw:-px*.2,hr:.25*Math.sin(clock*1.6+at),open:at?0:.55,gape:at?0:Math.sin(clock*7)>.6?.8:0,fluff:.1});const g=T.tags[lane[r]];g.visible=true;g.position.set(q.pod+px,ph+h+1.22,.2)});
      const h=4,vw=h*W/H;raceCam(q,q.pod-Math.min(vw*.25,2.9),1.32,h,.08,0);if(!calm.matches&&q.pay&&T.bits.length<120&&Math.random()<dt*26)T.bits.push({x:q.pod+rnd(-3,3),y:4,z:rnd(-.6,.8),vx:rnd(-.4,.4),vy:rnd(-1.4,-.7),l:4,r:rnd(0,6),c:lin(RCOL[Math.random()*6|0][0]),g:0});
      if(q.show!==S.coin){const was=q.show,to=S.coin;q.show=q.t<.8?q.show:Math.abs(to-was)<1.5?to:mixN(was,to,1-Math.exp(-5*dt));if(Math.round(was)!==Math.round(q.show))sfx('count')}}}
  if(q.look==='night'){const x0=Math.floor((view.fixed.c.x-14)/3)*3;for(let i=0;i<11;i++)T.lamp.put(x0+i*3,2.35,-5.2,1.3+.08*Math.sin(clock*3+i))}T.lamp.end();for(const s of T.crowd)s.end();
  for(let i=T.bits.length-1;i>=0;i--){const b=T.bits[i];b.l-=dt;if(b.l<=0||b.y<0){T.bits.splice(i,1);continue}b.x+=(b.vx+(b.g?0:Math.sin(clock*3+b.r)*.4))*dt;b.y+=b.vy*dt;b.vy-=b.g*dt}T.bit.begin();for(const b of T.bits){T.bit.m.setColorAt(Math.min(T.bit.i,169),b.c);T.bit.put(b.x,b.y,b.z,b.g?.8:1,b.r+clock*2,1,b.g?0:clock*3+b.r)}T.bit.end();T.bit.m.instanceColor.needsUpdate=true;
  put('#rCoin',Math.round(inBet?S.coin:q.show).toLocaleString());$('#rQ').textContent=q.st==='gate'||run?'結果へ':'やめる';$('#rLive').hidden=inBet||res;
  T.birds.forEach(b=>{if(b.extra)b.update(dt)})}
function puff(x,y,z,n,col){if(calm.matches)return;const c=lin(col);for(let i=0;i<n&&RS.bits.length<165;i++)RS.bits.push({x,y,z,vx:rnd(-1.2,.2),vy:rnd(.3,1.2),l:rnd(.25,.5),r:rnd(0,6),c,g:4})}
// 着順と払い戻し
function raceOver(q){if(q.st==='result'||q.st==='bet')return;const c=q.card,{rank,time}=q.res,p=q.paid;q.st='result';q.goal=false;q.endT=0;q.t=0;for(const b of RS.birds){b.shake=b.nib=0}fade();$('#ban').className='';
  $('#rrank').replaceChildren(...rank.map((r,i)=>{const e=document.createElement('li'),n=document.createElement('i'),b=document.createElement('b'),s=document.createElement('span');n.textContent=q.laneOf[r]+1;n.style.cssText=`background:${RCOL[q.laneOf[r]][0]};color:${RCOL[q.laneOf[r]][1]}`;b.textContent=RN(r);s.textContent=i?`+${(time[i]-time[0]).toFixed(2)}秒`:`${time[0].toFixed(2)}秒`;e.append(`${i+1}着`,n,b,s);if(p.n&&p.who===r)e.className='me';return e}));
  const w=p.who===null?'':RN(p.who),k=p.kind==='win'?'1着':'3着まで';$('#rpay').textContent=!p.n?'今回は賭けずに見ました':q.pay?`当たり！ ${w}の「${k}」 ${c[p.kind][p.who].toFixed(1)}倍で ${q.pay}コイン`:`はずれ。${w}は${rank.indexOf(p.who)+1}着でした`;$('#rpay').className=q.pay?'hit':'';
  const broke=S.coin<RACE.min;$('#rNext').textContent='次のレースへ';$('#rBack').textContent=broke?'お世話で稼ぐ':'かごにもどる';$('#rres').classList.toggle('broke',broke);$('#rBack').onclick=()=>q.out(broke);$('#rNext').onclick=()=>raceNext(q);$('#rres').hidden=false;
  sfx(q.pay?'clear':p.n?'over':'meet');say('')}
$('#rQ').onclick=()=>{const q=race;if(!q||q.stop)return;if(q.st==='gate'||q.st==='run')raceOver(q);else q.out(false)};
