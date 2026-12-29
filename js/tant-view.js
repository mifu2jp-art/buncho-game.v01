/* 「文鳥探偵団」の舞台と進行。規則は tant.js、短いゲームの中身は tant-games.js
   舞台、落ち葉、粒、光は「豆苗キャッチ」、容疑者は「夢の冒険」と「夢のさんぽ道」の物を借りる */
let tant=null,TS=null;
SKY.tmorning=SKY.bmorning;SKY.tnoon=SKY.bnoon;SKY.tnight=SKY.bnight;
// 時刻はすべてミリ秒で、画面の描画と指の操作に共通の時計を使う
const tnow=()=>window.__still?clock*1000:last||performance.now();
const CALK='bunchou-ikusei-cal';let tcal=0;try{const v=+localStorage.getItem(CALK);if(Number.isFinite(v))tcal=clamp(v,-120,120)}catch{}
const TICON={
  shut:'<rect x="5" y="12" width="38" height="25" rx="5" fill="#4a3a32"/><path d="M16 12l3-6h10l3 6z" fill="#4a3a32"/><circle cx="24" cy="25" r="9" fill="#fff8ec"/><circle cx="24" cy="25" r="6" fill="#3f8fb3"/><circle cx="36" cy="17" r="2" fill="#ffd45a"/>',
  egg:'<path d="M24 3c8 0 14 12 14 21a14 14 0 0 1-28 0C10 15 16 3 24 3z" fill="#fdf3df" stroke="#cbb08a" stroke-width="2"/><path d="M17 20l5-5 4 4 5-3 1 8-5 6-6-2-5 1z" fill="#6b4a33"/><path d="M36 33l5-3 4 5-4 4-5-1z" fill="#fdf3df" stroke="#cbb08a" stroke-width="1.6"/>',
  count:'<path d="M24 4L43 18H5z" fill="#c2152f"/><path d="M9 18h30v19H9z" fill="#d9ab6b"/><circle cx="24" cy="26" r="6" fill="#4a2f1c"/><path d="M2 31c3-4 6-4 8-1M38 30c2-3 5-3 8 1" stroke="#77706a" stroke-width="3" fill="none" stroke-linecap="round"/>',
  nest:'<path d="M9 19c0-9 6-14 15-14s15 5 15 14c0 11-6 18-15 18S9 30 9 19z" fill="#c99a4e"/><ellipse cx="24" cy="18" rx="9" ry="7" fill="#4a2f1c"/><circle cx="24" cy="20" r="5" fill="#77706a"/><path d="M22 20l2 3 2-3z" fill="#ea6f84"/><path d="M4 33l-2-4M44 33l2-4" stroke="#c2152f" stroke-width="2.6" stroke-linecap="round"/>',
  eat:'<path d="M24 4c6 5 8 11 7 18s-4 12-7 13c-3-1-6-6-7-13S18 9 24 4z" fill="#e3b04a"/><g fill="#f5d687"><circle cx="21" cy="13" r="2.4"/><circle cx="27" cy="13" r="2.4"/><circle cx="24" cy="19" r="2.4"/><circle cx="20" cy="24" r="2.4"/><circle cx="28" cy="24" r="2.4"/><circle cx="24" cy="29" r="2.4"/></g><path d="M4 20h8M36 20h8M6 28h5M37 28h5" stroke="#c2152f" stroke-width="3" stroke-linecap="round"/>',
  odd:'<g fill="#a89a8c"><circle cx="10" cy="13" r="6"/><circle cx="24" cy="13" r="6"/><circle cx="38" cy="13" r="6"/><circle cx="10" cy="29" r="6"/><circle cx="38" cy="29" r="6"/></g><circle cx="24" cy="29" r="6" fill="#ead9c3"/><circle cx="24" cy="29" r="9" fill="none" stroke="#c2152f" stroke-width="3"/><path d="M30 35l6 5" stroke="#c2152f" stroke-width="4" stroke-linecap="round"/>',
  nap:'<path d="M31 5a16 16 0 1 0 11 25A17 17 0 0 1 31 5z" fill="#7d86bb"/><path d="M12 21q3 3 6 0M22 21q3 3 6 0" stroke="#fff8ec" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M35 8h7l-7 8h7" stroke="#d6a746" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'};
const TINFO={shut:['決定的瞬間','すき間の真ん中を通る瞬間に、シャッターを切ります'],egg:['たまごのかけら','穴にぴったり合うかけらを選びます'],count:['何羽のこった','小屋に入った子と出た子を数えます'],nest:['つぼ巣シャッフル','目をはなさず、いる巣を当てます'],eat:['粟の穂の早食い','左右のボタンを連打します'],odd:['ちがう子さがし','1羽だけちがう子に触ります'],nap:['いっしょにおやすみ','2羽とも目を閉じた瞬間に、明かりを消します']};
/* ---- 舞台の道具 ---- */
function buildTant(){if(!NS)NS=buildBean();const g=new THREE.Group();g.visible=false;scene.add(g);
  const std=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.55,...o}),basic=o=>new THREE.MeshBasicMaterial({toneMapped:false,...o}),mesh=(geo,m,to=g,x=0,y=0,z=0,sh=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=sh;to.add(q);return q},lat=(pts,m,to,x=0,y=0,z=0,n=40)=>mesh(new THREE.LatheGeometry(pts.map(a=>new THREE.Vector2(...a)),n),m,to,x,y,z),grp=(v=false)=>{const q=new THREE.Group();q.visible=v;g.add(q);return q};
  // 探偵の帽子。シルバー文鳥は鹿撃ち帽、灰色文鳥はハンチング
  const plaid=(a,b,c)=>canvasTex(128,128,(x,w,h)=>{x.fillStyle=a;x.fillRect(0,0,w,h);x.globalAlpha=.5;x.fillStyle=b;for(let i=0;i<4;i++){x.fillRect(i*32,0,13,h);x.fillRect(0,i*32,w,13)}x.globalAlpha=.8;x.fillStyle=c;for(let i=0;i<4;i++){x.fillRect(i*32+21,0,2,h);x.fillRect(0,i*32+21,w,2)}x.globalAlpha=.12;for(let i=0;i<1500;i++){x.fillStyle=i%2?'#fff':'#000';x.fillRect(Math.random()*w,Math.random()*h,2,1)}},[2,1]);
  const hats={};{const h=hats.silver=new THREE.Group(),m=std('#ffffff',{map:plaid('#a5794c','#6d4a2c','#f0ddb8'),roughness:.95,side:THREE.DoubleSide}),rib=std('#7a1526',{roughness:.7});
      const dome=mesh(new THREE.SphereGeometry(.205,28,14,0,Math.PI*2,0,Math.PI*.5),m,h,0,.0,0);dome.scale.set(1,.72,1.06);mesh(new THREE.TorusGeometry(.203,.017,8,36),rib,h).rotation.x=Math.PI/2;
      for(const s of [1,-1]){const b=mesh(new THREE.CircleGeometry(.17,24,0,Math.PI),m,h,0,-.012,s*.12);b.rotation.set(s>0?Math.PI/2+.22:-Math.PI/2-.22,0,0);b.scale.y=1.05}
      for(const s of [1,-1]){const f=mesh(new THREE.SphereGeometry(.09,16,12),m,h,s*.12,.135,0);f.scale.set(1.15,.42,.8);f.rotation.z=-s*.5}for(const s of [1,-1]){const b=mesh(new THREE.ConeGeometry(.034,.075,10),rib,h,s*.034,.172,0);b.rotation.z=s*Math.PI/2}mesh(new THREE.SphereGeometry(.018,10,8),rib,h,0,.172,0)}
    {const h=hats.gray=new THREE.Group(),m=std('#ffffff',{map:plaid('#4d5f6e','#2e3b47','#c9d3d6'),roughness:.95,side:THREE.DoubleSide}),d=mesh(new THREE.SphereGeometry(.23,28,14,0,Math.PI*2,0,Math.PI*.5),m,h,0,.0,.01);d.scale.set(1.02,.5,1.12);d.rotation.x=.1;const b=mesh(new THREE.CircleGeometry(.16,24,0,Math.PI),std('#33424f',{roughness:.8,side:THREE.DoubleSide}),h,0,-.005,.17);b.rotation.x=Math.PI/2+.25;b.scale.y=.95;mesh(new THREE.SphereGeometry(.026,12,8),std('#c2152f'),h,0,.113,.0)}
  for(const k in B){const h=hats[k];h.position.set(0,k==='silver'?.292:.29,.03);h.rotation.x=-.16;h.visible=false;B[k].head.add(h)}
  // すき間のある戸（よろい戸）と、中央の目印
  const door=grp(),doorM=NSvm({roughness:.5,clearcoat:.25}),doors=[1,-1].map(()=>mesh(new THREE.BufferGeometry(),doorM,door)),tape=mesh(new THREE.PlaneGeometry(.035,1.5),basic({color:lin('#e8203f')}),door,0,.012,.75,false);tape.rotation.x=-Math.PI/2;const tri=mesh(new THREE.CircleGeometry(.11,3,Math.PI/2),basic({color:lin('#e8203f')}),door,0,.016,1.42,false);tri.rotation.x=-Math.PI/2;
  // つぼ巣
  const pots=[0,1,2,3,4].map(()=>{const p=grp(),m=WS.nest.children[0],q=mesh(m.geometry,m.material,p);q.scale.setScalar(.62);return p});
  // 小屋
  const hut=grp(),wd=std('#ffffff',{map:WOOD('#dcb27a','#8a5a2c',[.7,.7]),roughness:.6}),hole=basic({color:lin('#22130b')});mesh(rbox(3,2,1.3,.05),wd,hut,0,1,-.5);for(let i=1;i<6;i++)mesh(rbox(3.01,.018,1.31,.004),std('#8a5a2c'),hut,0,i*.34,-.5,false);const roof=new THREE.Group();roof.position.set(0,2,-.5);hut.add(roof);
  {const sh=new THREE.Shape();sh.moveTo(-1.5,0);sh.lineTo(1.5,0);sh.lineTo(0,.95);sh.closePath();const e=new THREE.ExtrudeGeometry(sh,{depth:1.26,bevelEnabled:false});e.translate(0,0,-.63);mesh(e,std('#e5c190'),roof);for(const s of [1,-1]){const a=Math.atan2(.95,1.5),r=mesh(rbox(2.05,.12,1.65,.04),std('#b51c33',{roughness:.45,clearcoat:.5}),roof,s*.8,.5,0);r.rotation.z=-s*a;for(let i=0;i<5;i++){const l=mesh(rbox(.035,.05,1.66,.01),std('#8f1226'),roof,s*(.12+i*.36),.985-(.12+i*.36)*.633+.03,0,false);l.rotation.z=-s*a}}}
  for(const s of [-1,1]){const r=mesh(new THREE.TorusGeometry(.43,.06,12,36),std('#a8763d',{roughness:.5}),hut,s*.78,1.18,.16);mesh(new THREE.CircleGeometry(.42,32),hole,hut,s*.78,1.18,.158,false);const p=mesh(new THREE.CylinderGeometry(.04,.04,.42,10),std('#a8763d'),hut,s*.78,.6,.32);p.rotation.x=Math.PI/2}
  // 粟の穂。粒を1つずつ消せるようにする
  const EARN=420,grain=new THREE.SphereGeometry(.052,8,6),ears=[-1,1].map(s=>{const e=grp(),im=new THREE.InstancedMesh(grain,std('#ffffff',{roughness:.5,emissive:lin('#7a4c08'),emissiveIntensity:.16}),EARN);im.castShadow=true;im.frustumCulled=false;e.add(im);const L=[],cs=['#e9bd5a','#d9a43c','#f3d284','#c98f2c'].map(lin);
    for(let i=0;i<EARN;i++){const t=(i+.5)/EARN,a=i*2.4,w=(.2*Math.pow(Math.sin(Math.PI*Math.min(1,.1+t*.88)),.7)+.03)*(.75+.35*Math.random());L.push({x:Math.cos(a)*w,y:2.95-t*2.35,z:Math.sin(a)*w,s:.8+Math.random()*.5,o:-t+Math.random()*.9});im.setColorAt(i,cs[i%4])}L.sort((a,b)=>a.o-b.o);
    mesh(new THREE.CylinderGeometry(.018,.012,3.2,7),std('#a8a15e'),e,0,2.2,0);const c=mesh(new THREE.TorusGeometry(.06,.02,8,16),std('#c2152f'),e,0,3,0);c.rotation.x=Math.PI/2;return{e,im,L}});
  // ひな壇
  const steps=grp(),red=std('#76152a',{roughness:1}),tr0=[0,1,2].map(i=>{const q=mesh(rbox(11,1,1,.03),red,steps,0,0,0);mesh(rbox(11.02,.05,.05,.02),std('#d9a94e',{metalness:.7,roughness:.35}),q,0,.49,.49,false);return q});
  // たまごと、かけらの皿
  const egg=grp(),back=mesh(new THREE.LatheGeometry(Array.from({length:25},(_,i)=>{const y=-1.27*Math.cos(i/24*Math.PI);return new THREE.Vector2(eggW(y)*.95,y*.96)}),48),std('#6b4c34',{roughness:1,side:THREE.BackSide}),egg,0,1.62,0,false);back.scale.z=.9;lat([[0,.0],[.62,.0],[.66,.05],[.42,.16],[.4,.24],[.62,.42],[.6,.44],[.34,.26],[0,.24]],std('#f7f3ea',{roughness:.2,clearcoat:1,side:THREE.DoubleSide}),egg);
  const eggT=[0,1,2,3].map(v=>canvasTex(512,512,(c,w,h)=>{const bg=['#e4efe9','#f6e8cf','#fbe3e0','#e6e6f4'][v],q=c.createRadialGradient(w*.4,h*.32,20,w/2,h/2,w*.62);q.addColorStop(0,'#ffffff');q.addColorStop(.35,bg);q.addColorStop(1,bg);c.fillStyle=q;c.fillRect(0,0,w,h);
      if(v===0)for(let i=0;i<360;i++){c.fillStyle=['#7fa99b','#5f8a7e','#a8c6ba'][i%3];c.globalAlpha=.75;c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,1.5+Math.random()*5,1.5+Math.random()*4,Math.random()*3,0,7);c.fill()}
      if(v===1)for(let i=0;i<240;i++){c.fillStyle=['#a5713c','#c79055','#7d5128'][i%3];c.globalAlpha=.7;c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,2+Math.random()*7,2+Math.random()*5,Math.random()*3,0,7);c.fill()}
      if(v>1){c.lineWidth=15;c.lineJoin='round';for(let j=0;j<6;j++){c.strokeStyle=(v===2?['#d9566c','#f0a6a8','#c2152f']:['#5c6fb0','#a7b2dc','#d6a746'])[j%3];c.beginPath();for(let i=0;i<=16;i++)c.lineTo(i*32,50+j*84+(i%2?16:-16));c.stroke()}}c.globalAlpha=1})),eggM=eggT.map(t=>std('#ffffff',{map:t,roughness:.42,clearcoat:.35})),rim=std('#fffaf0',{roughness:.7,side:THREE.DoubleSide}),plate=std('#fffdf6',{roughness:.3,clearcoat:.8});
  const numT=[1,2,3,4].map(n=>canvasTex(64,64,c=>{c.fillStyle='#c2152f';c.beginPath();c.arc(32,32,30,0,7);c.fill();c.fillStyle='#fff';c.font='bold 40px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(n,32,35)})),plates=[0,1,2,3].map(i=>{const p=grp(),d=mesh(new THREE.CylinderGeometry(.86,.86,.06,48),plate,p,0,0,-.12);d.rotation.x=Math.PI/2;const r=mesh(new THREE.TorusGeometry(.84,.025,8,56),std('#d9a94e',{metalness:.6,roughness:.35}),p,0,0,-.08,false);mesh(new THREE.PlaneGeometry(.34,.34),basic({map:numT[i],transparent:true,depthWrite:false}),p,-.72,.62,.12,false);return{p,r}});
  // 止まり木と電球
  const nap=grp(),bark=WS.bark,pr=mesh(new THREE.CylinderGeometry(.075,.075,5,16),bark,nap,0,.72,0);pr.rotation.z=Math.PI/2;for(const s of [-1,1])mesh(rbox(.16,.95,.16,.04),std('#7b5434'),nap,s*2.2,.4,0);const bulb=mesh(new THREE.SphereGeometry(.13,20,16),basic({color:0xffe9b0}),nap,0,2.12,-.5,false);mesh(new THREE.CylinderGeometry(.05,.06,.12,14),std('#33312f'),nap,0,2.28,-.5,false);mesh(new THREE.CylinderGeometry(.01,.01,2,5),std('#33312f'),nap,0,3.3,-.5,false);
  // 注目の光。容疑者と、選ばれた物の後ろに置く
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});for(const k in hats)hats[k].traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1;
  return{g,hats,door,doors,tape,tri,pots,hut,roof,ears,steps,tr0,egg,eggM,rim,plates,nap,bulb,std,mesh,made:[],booth:null}}
const NSvm=o=>new THREE.MeshPhysicalMaterial({vertexColors:true,...o});
/* 大勢の文鳥。本物の立体モデルを別の場所で描いて絵にし、板に貼って並べる。何羽いても重くならない */
function booth(){if(TS.booth)return TS.booth;const s=new THREE.Scene();s.environment=scene.environment;const l=new THREE.DirectionalLight(0xffffff,1.55);l.position.set(-3,6,6);s.add(l,l.target);const b={};for(const k of ['silver','gray'])b[k]=[new Bird(k,s),new Bird(k,s)];for(const k in b)for(const q of b[k])q.root.visible=false;
  const rt=(w,h)=>new THREE.WebGLRenderTarget(w,h,{samples:4,type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}),live=rt(1024,512),deck=rt(2560,1024),c=new THREE.PerspectiveCamera(14,1,.5,30);c.position.set(0,.62,7);c.lookAt(0,.56,0);
  const cell=(t,u,v,w,h,n)=>{const g=new THREE.PlaneGeometry(1.72,1.72),a=g.attributes.uv;g.translate(0,.56,0);for(let i=0;i<a.count;i++)a.setXY(i,(u+a.getX(i))*w,(v+a.getY(i))*h);const q=new Swarm(g,cutM(t.texture),24,TS.g);q.m.renderOrder=4;q.begin();q.end();return q};
  const old=new THREE.Color(),shoot=(t,n,x,y,sz,bird)=>{for(const k in b)for(const q of b[k])q.root.visible=q===bird;R.getClearColor(old);const al=R.getClearAlpha();t.viewport.set(x*sz,y*sz,sz,sz);t.scissor.set(x*sz,y*sz,sz,sz);t.scissorTest=true;R.setRenderTarget(t);R.setClearColor(0,0);R.render(s,c);R.setRenderTarget(null);R.setClearColor(old,al)};
  const S2={live:[cell(live,0,0,.5,1),cell(live,1,0,.5,1)],deck:{}};
  ['silver','gray'].forEach((k,j)=>{const q=b[k][0];S2.deck[k]=[];for(let i=0;i<5;i++){Object.assign(q.want,i<4?{yaw:Math.PI/2,tilt:1.05,hp:-.85,open:1,tail:.2,fluff:0}:{yaw:.25,tilt:0,hp:0,open:0,tail:0,hy:0});for(const p in q.want)q.p[p]=q.want[p];q.flap=i<4?[1.3,.2,-.9,-1.6][i]:0;q.air=i<4?1:0;q.blink=9;q.pos.set(0,i<4?.12:0,0);q.update(0);shoot(deck,1,i,j,512,q);S2.deck[k].push(cell(deck,i,j,.2,.5))}for(const p in q.want)q.want[p]=q.p[p]=0;q.pos.set(0,0,0);q.air=0});
  return TS.booth={b,rt:live,shoot,...S2}}
// 描いた絵のふちは背景の黒と混ざっているので、透け具合で割って元の色に戻す
function cutM(map){const m=new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.03,side:THREE.DoubleSide,depthWrite:false});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb/=max(diffuseColor.a,.01);')};return m}
const allCells=()=>TS.booth?[...TS.booth.live,...TS.booth.deck.silver,...TS.booth.deck.gray]:[];

function tantStage(on){if(on&&!TS)TS=buildTant();for(const o of [...C.cage,...C.roomSet])o.visible=on?false:!C.props.includes(o);NS.g.visible=TS.g.visible=on;borrow(DS.g,on);borrow(WS.g,on);if(on)DS.g.position.set(0,0,0);for(const k in TS.hats)TS.hats[k].visible=on;
  tClear();if(!on){for(const k in B)B[k].run=0;for(const c of DS.crows){c.root.visible=false;c.root.scale.setScalar(.92)}for(const r of WS.robos)r.r.visible=false;sun.position.set(-3.4,6.2,5);sun.target.position.set(0,1.9,0);view.fixed=null;for(const m of TS.made)m.geometry.dispose();for(const m of TS.made)m.parent?.remove(m);TS.made.length=0}
  else{sun.position.set(-3.6,8.5,6.5);sun.target.position.set(0,1.2,-.4);for(const k in NS.it){NS.it[k].begin();NS.it[k].end()}for(const k of ['mark','alert','glow','foot','shade','bit','fly','steam']){NS[k].begin();NS[k].end()}
    NS.seedsP.forEach((p,i)=>{O.position.set(p.x,.66,p.z);O.rotation.set(p.a,p.r,p.a);O.scale.set(.95,.8*p.s,.95);O.updateMatrix();NS.plant.setMatrixAt(i,O.matrix)});NS.plant.instanceMatrix.needsUpdate=true}
  const s=sun.shadow.camera,k=on?7.6:3;Object.assign(s,{left:-k,right:k,top:on?5.4:3.4,bottom:on?-4.6:-3.2,far:on?26:16});s.updateProjectionMatrix();NS.bits.length=0;$('#pops').replaceChildren();
  for(const q in B){B[q].root.visible=true;B[q].air=0;B[q].root.scale.setScalar(1)}document.body.classList.toggle('tantei',on);size()}
// 道具をすべて片づけて、次のゲームの準備をする
function tClear(){const T=TS;for(const o of [T.door,T.hut,T.steps,T.egg,T.nap,...T.pots,...T.ears.map(e=>e.e),...T.plates.map(p=>p.p)])o.visible=false;T.roof.position.y=2;T.roof.rotation.z=0;for(const c of allCells()){c.begin();c.end()}NS.pot.visible=true;
  for(const m of T.made){m.parent?.remove(m);m.geometry.dispose()}T.made.length=0;WS.robos[0].r.visible=false;DS.crows[0].root.visible=false;DS.vac.visible=false;DS.vac.position.set(0,0,0);DS.vac.scale.setScalar(1);DS.vac.rotation.set(0,0,0);
  for(const k in B){const b=B[k];b.root.visible=false;b.root.scale.setScalar(1);b.run=0;b.air=0;b.shake=b.nib=0;A[k].calm();A[k].set({yaw:0,hy:0});}
  $('#tphoto').className='';$('#twheel').hidden=$('#tcard').hidden=true;$('#tdark').className='';tKeys([]);document.body.classList.remove('tshut')}
/* ---- 操作 ---- 画面のどこを触っても届く。左右の端のボタンは tKeys で並べる。q.tap に {t:時刻, x,y:位置, i:ボタンの番号, side} を渡す */
const tstamp=e=>{const p=performance.now();return window.__still?clock*1000:Math.abs(e.timeStamp-p)<1000?e.timeStamp:p};
function tKeys(list,cls=''){const w=$('#tkeys');w.className=cls;w.replaceChildren(...list.map((q,i)=>{const b=document.createElement('button');b.type='button';b.dataset.i=i;b.className='k'+(q.s??(i%2?'r':'l'))+(q.up?' up':'');b.append(q.t,...(q.d!==undefined?[Object.assign(document.createElement('small'),{textContent:q.d})]:[]));return b}))}
const tKey=i=>$('#tkeys').children[i];
const TGO=(t,d)=>[{t,d,s:'l'},{t,d,s:'r'}];
function tTap(o){const q=tant;if(!q||q.stop)return;q.tap?.(o)}
{const P=$('#tpad'),down=new Set();P.onpointerdown=e=>{if(!tant||e.pointerType==='mouse'&&e.button)return;const t=tstamp(e);e.preventDefault();const b=e.target.closest('button'),p=loc(e),m=$('main');if(b){b.classList.add('on');setTimeout(()=>b.classList.remove('on'),90)}tTap({t,x:p.x,y:p.y,i:b?+b.dataset.i:null,side:p.x<m.clientWidth/2?'silver':'gray'})};P.oncontextmenu=e=>e.preventDefault();
  P.onclick=e=>{const b=e.target.closest('button');if(b&&e.detail===0)tTap({t:tstamp(e),x:-1,y:-1,i:+b.dataset.i,side:+b.dataset.i%2?'gray':'silver'})};
  addEventListener('keydown',e=>{if(!tant||tant.stop||!$('#choice').hidden||!$('#prep').hidden)return;if(e.target.closest?.('#tkeys')&&(e.key===' '||e.key==='Enter')||e.target.id==='tQ')return;const n='1234'.indexOf(e.key),k=e.key.toLowerCase(),side={a:'silver',arrowleft:'silver',l:'gray',arrowright:'gray'}[k],go=k===' '||k==='enter';if(!go&&n<0&&!side)return;e.preventDefault();if(e.repeat||down.has(k))return;down.add(k);
    const c=$('#tkeys').children,i=go?0:n>=0?n:side==='silver'?0:1;const b=c[Math.min(i,c.length-1)];if(b){b.classList.add('on');setTimeout(()=>b.classList.remove('on'),90)}tTap({t:tstamp(e),x:-1,y:-1,i:i,n,go,side:side||'silver'})});addEventListener('keyup',e=>down.delete(e.key.toLowerCase()));addEventListener('blur',()=>down.clear());
  $('#tQ').onclick=()=>tant&&!tant.stop&&tant.quit()}
// 画面上の位置が、世界のどこに近いか
function tNear(o,list,rad){let best=-1,bd=1;list.forEach((v,i)=>{if(!v)return;const [x,y]=screen(v),[x2]=screen(V(v.x+rad,v.y,v.z)),d=Math.hypot(o.x-x,o.y-y)/Math.abs(x2-x);if(d<bd){bd=d;best=i}});return best}

/* ---- 毎フレーム ---- */
function tantTick(dt){const q=tant,F=NS;q.now=tnow();if(q.prev&&q.now-q.prev>400){q.gap=q.now-q.prev;q.onGap?.(q.gap)}q.prev=q.now;
  for(const k of ['mark','alert','glow','foot','shade','bit','steam'])F[k].begin();for(const c of allCells())c.begin();
  if(!q.stop&&q.tm&&q.tm.on){const was=q.tm.t;q.tm.t=Math.max(0,q.tm.t-dt);if(q.tm.t<3&&Math.ceil(was)!==Math.ceil(q.tm.t)&&q.tm.t>0)sfx('tick')}
  for(const k in B)B[k].blink=q.noBlink?9:B[k].blink;
  // カメラは、場面ごとの広さへなめらかに寄る
  const m=$('main'),as=m.clientWidth/m.clientHeight,h=Math.max(q.cam.h,q.cam.w/as),k=q.cut?1:1-Math.exp(-5*dt);q.cut=false;q.vh=mixN(q.vh||h,h,k);q.vy=mixN(q.vy??q.cam.y,q.cam.y+(h-q.cam.h)*.36,k);q.vw=q.vh*as;q.shake=Math.max(0,q.shake-dt);const j=calm.matches?0:q.shake*.15;view.fixed={c:V(Math.sin(clock*71)*j,q.vy+Math.cos(clock*63)*j,0),w:1,h:q.vh,up:.05,flat:true};camera(-1);
  q.tick?.(dt);
  for(let i=F.bits.length-1;i>=0;i--){const b=F.bits[i];b.l-=dt;if(b.l<=0){F.bits.splice(i,1);continue}b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=1-1.6*dt;b.vy-=6*dt}F.bits.forEach((b,i)=>{F.bit.m.setColorAt(i,b.c);F.bit.at(b.x,b.y,b.z,b.s*Math.min(1,b.l*2.5),0,0,0)});F.bit.m.instanceColor.needsUpdate=true;
  const K=F.T[q.look];for(const [i,l] of (K.userData.lamp||[]).entries())l.rotation.z=calm.matches?0:Math.sin(clock*.9+i)*.015;if(K.userData.flame){const n=1+.1*Math.sin(clock*19)+.06*Math.sin(clock*31);K.userData.flame[0].scale.set(1,2.1*n,1);K.userData.flame[1].scale.setScalar(2.2*n)}if(!q.clo||clock-q.clo>.05){q.clo=clock;for(const c of K.userData.cloth||[]){const p=c.geometry.attributes.position,o=c.userData.p;for(let i=0;i<p.count;i++){const x=o[i*3],t=-o[i*3+1]/6.4;p.setZ(i,Math.sin(x*7+Math.sin(clock*.8+t*2)*.5)*.14+(calm.matches?0:Math.sin(clock*1.6+t*4+x)*.06*t));p.setX(i,x+Math.sin(clock*1.1+t*2)*.05*t)}p.needsUpdate=true;c.geometry.computeVertexNormals()}}
  for(const k of ['mark','alert','glow','foot','shade','bit','steam'])F[k].end();for(const c of allCells())c.end();
  // 表示
  put('#tHp','●'.repeat(Math.max(0,q.lives))+'○'.repeat(Math.max(0,TANT.lives-q.lives)));put('#tPt',String(q.score));put('#tNm',q.rec?`${q.shotN||0}/${TANT.rec.length}枚`:q.final?`証拠 ${q.proof||0}/${TANT.chase}`:`手がかり ${q.got}/${q.need}`);$('#tAv').hidden=!q.rec;$('#tHp').parentNode.hidden=q.rec;if(q.rec)put('#tAv',q.photos.length?`平均 ${secs(recMean(q.photos))}秒`:'平均 --');
  $('#tBox').hidden=!q.tm;if(q.tm){put('#tBar',(q.tm.t/q.tm.max*100).toFixed(1)+'%','width');$('#tBar').classList.toggle('hot',q.tm.t<3)}
  if(q.stop)return;for(let i=q.wants.length-1;i>=0;i--)if(q.wants[i].f()){const w=q.wants.splice(i,1)[0];w.ok()}}
const tShade=(x,y,s,z=0)=>NS.shade.at(x,.012,z,s*(.35+.75*clamp(1-y/5.2,.12,1)),-Math.PI/2,0,0,.62);
/* 影絵のように走る役者たち。kind は silver, gray, robo, crow, vac */
function tActor(kind,x,dir,dt,o={}){const z=o.z??-.05,go=o.go!==false,sc=o.s||1;
  if(kind==='silver'||kind==='gray'){const b=B[kind];b.root.visible=true;b.root.scale.setScalar(sc);b.run=go?1:0;b.stride=(b.stride||0)+(go?dt*(o.v||5)*4.6:0);const hop=go?Math.abs(Math.sin(b.stride))*.07:0;b.pos.set(x-(go?dir*.1:0),(o.y||0)+hop,z);A[kind].set(go?{yaw:dir*Math.PI/2,tilt:.42,hp:-.36,hy:0,hr:0,open:.12,crouch:0,tail:.35,fluff:0,shut:0,roll:0}:{});if(o.fix){B[kind].p.yaw=dir*Math.PI/2;B[kind].p.tilt=.42;B[kind].p.hp=-.36;B[kind].p.open=.12}tShade(x,0,.85,z)}
  if(kind==='robo'){const r=WS.robos[0];r.r.visible=true;r.r.position.set(x,o.y||0,z);r.r.rotation.y=o.yaw??(dir>0?0:Math.PI);r.r.scale.setScalar(sc);r.br.rotation.y=clock*14;r.lamp.color.set(o.calm?0x8ad8ff:0xff4a3a)}
  if(kind==='crow'){const b=DS.crows[0];b.root.visible=true;b.root.scale.setScalar(sc*.98);b.run=go?1:0;b.stride=(b.stride||0)+(go?dt*(o.v||5)*4.2:0);b.air=0;b.pos.set(x,(o.y||0)+(go?Math.abs(Math.sin(b.stride))*.08:0),z);Object.assign(b.want,{yaw:o.yaw??dir*Math.PI/2,tilt:go?.45:0,hp:go?-.4:o.hp||0,open:go?.18:0,gape:o.gape||0,shut:0});if(o.fix)for(const k of ['yaw','tilt','hp','open'])b.p[k]=b.want[k];b.update(dt);tShade(x,0,.9,z)}
  if(kind==='vac'){const D=DS,v=D.vac,s=.56*sc;v.visible=true;v.position.set(x,(o.y||0)+.52*sc+(go?Math.abs(Math.sin(clock*21))*.03:0),z);v.scale.set(dir>0?-s:s,s,s);D.body.position.set(.25,0,-.1);D.body.rotation.set(0,-.35,0);D.noz.position.set(-1.25,-.42,.25);D.glow.visible=false;D.red.emissive.setRGB(0,0,0);for(const e of D.eyes)e.position.set(-.06,-.02,.01);
    if(!D.vacT){D.vacT=true;D.hose.geometry.dispose();D.hose.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.9,-.42,.25),V(-.55,-.38,.35),V(-.6,.5,.4),V(-.1,.62,.15)]),26,.12,9)}tShade(x,0,1.4,z)}else if(DS.vacT&&!DS.vac.visible)DS.vacT=false}
// 走っていないときの2羽。o は姿勢の目標
function tBird(k,x,y,z,o={},s=1){const b=B[k];b.root.visible=true;b.root.scale.setScalar(s);b.run=0;b.pos.set(x,y,z);A[k].set(o)}
/* ---- 進行 ---- */
function playTant(n){return new Promise(ok=>{const L=TANT.cases[n];for(const k in NS.T)NS.T[k].visible=k===L.look;
  const q=tant={n,look:L.look,rec:!!L.rec,need:L.need||0,got:0,lives:TANT.lives,missed:0,score:0,photos:[],shots:[],done:[],clues:[],wants:[],shake:0,cam:{y:2,h:4.6,w:9.6},cut:true,tm:null,stop:false,r:Math.random,
    wait:s=>new Promise(r=>{const t=clock+s;q.wants.push({f:()=>clock>=t,ok:r})}),until:f=>new Promise(r=>q.wants.push({f,ok:r})),
    press:()=>new Promise(r=>{q.tap=o=>{q.tap=null;r(o)}}),
    limit(s){q.tm={t:s,max:s,on:true}},add(p){q.score+=Math.round(p)},end(r){if(q.stop)return;q.stop=true;q.tm=null;tClear();ok(r)},quit(){q.stop=true;if(!$('#choice').hidden)choose(null);ok(null)}};
  q.foe=tpick(q.r,['robo','crow','vac']);tClear();(q.rec?recFlow(q):caseFlow(q)).catch(e=>{console.error(e);q.end(null)});sky(1);camera(-1)})}
const tflash=()=>{if(calm.matches)return;const e=$('#tflash');e.className='';void e.offsetWidth;e.className='on'};
function scene2(q,cam,tick){tClear();q.tick=tick||null;q.tap=null;q.noBlink=false;q.onGap=null;q.cam=cam;q.cut=true;fade()}
// 2羽の探偵が立っている場面
const duoTick=(q,pose=()=>({}),at)=>dt=>{const x=at?q.vw/2*at:Math.min(3.6,q.vw/2-1.05);for(const [k,s] of [['silver',-1],['gray',1]]){const h=Math.max(0,Math.sin(clock*3.1+(s>0?1.2:0)));tBird(k,s*x,h>.86?(h-.86)*.9:0,.2,{yaw:-s*.55,hy:-s*.25,hr:Math.sin(clock*.9+s)*.22,fluff:.1,...pose(k,s)});tShade(s*x,0,.85,.2)}};
async function caseFlow(q){const L=TANT.cases[q.n];q.miss=0;scene2(q,{y:1.75,h:4.3,w:8.6},dt=>{duoTick(q)(dt);const y=1.5+Math.sin(clock*1.7)*.05;NS.glow.at(0,y,-1,3.4,0,0,0)});
  sfx('case');tCard(`事件 ${q.n+1}`,L.name,'おやつが消えました。手がかりを集めて、犯人を探しましょう',L.item);await Promise.race([q.wait(4),q.press()]);
  while(q.got<L.need){const id=await tWheel(q),d=mixN(L.d[0],L.d[1],q.got/Math.max(1,L.need-1));q.done.push(id);const ok=await tRun(q,id,d);
    if(ok){const c=TANT.clue[q.foe][Math.round(q.got*(5/(L.need-1)))];q.clues.push(c);q.got++;await tClue(q,c)}
    else{q.lives--;q.missed++;if(q.lives<=0){q.end(tResult(q,false));return}}}
  await tAccuse(q);if(!await tChase(q,L)){q.end(tResult(q,false));return}
  await tEnding(q,L);q.end(tResult(q,true))}
const tResult=(q,win)=>({score:q.score,win,star:win?tstar(q.missed):0,foe:q.foe,got:q.got,best:q.shots.length?Math.min(...q.shots.map(Math.abs)):null,effect:{mood:30,pair:win?q.missed?2:3:1}});
// 1つのゲームを遊ぶ。{ok, note} が返る
async function tRun(q,id,d){const [name,how]=TINFO[id];q.tm=null;const G=TPLAY[id];scene2(q,{y:2,h:4.6,w:9.6});say('');const run=G(q,d,async(t=1.5,txt)=>{banner(name,txt||how);await q.wait(t)});const r=await run;const left=q.tm?q.tm.t/q.tm.max:0;if(q.tm)q.tm.on=false;q.tap=null;
  if(r.ok){const p=r.pts??TANT.start+TANT.speed*left;q.add(p);sfx('right');banner(r.head||'成功',`+${Math.round(p)}点`);for(let i=0;i<4;i++)crumb(rnd(-3,3),rnd(1.6,3.4),9,i%2?'#ffe08a':'#ff9aa8',3)}
  else{sfx('wrong');q.shake=.3;banner(r.head||'失敗',r.note||(q.tm&&q.tm.t<=0?'時間切れです':''))}
  await q.wait(r.ok?1.35:1.9);q.tm=null;return r.ok}
function tCard(a,b,c,item){const e=$('#tcard');e.hidden=false;e.replaceChildren(Object.assign(document.createElement('small'),{textContent:a}),Object.assign(document.createElement('b'),{textContent:b}),Object.assign(document.createElement('span'),{textContent:c}))}
async function tClue(q,c){scene2(q,{y:1.75,h:4.3,w:8.6},duoTick(q,(k,s)=>({hp:.35,hy:-s*.4,yaw:-s*.7})));tCard(`手がかり ${q.got}`,c,q.got<q.need?`あと${q.need-q.got}つ集めます`:'手がかりがそろいました');sfx('clue');voice('silver','chi');await Promise.race([q.wait(2.6),(async()=>{await q.wait(.5);await q.press()})()])}
// ルーレット。光っているカードを、押した瞬間に止める
async function tWheel(q){const l=wheelPick(q.r,q.done);scene2(q,{y:1.75,h:4.3,w:8.6},duoTick(q,undefined,.565));const w=$('#twheel');w.replaceChildren(...l.map(id=>{const e=document.createElement('div');e.innerHTML=`<svg viewBox="0 0 48 42" aria-hidden="true">${TICON[id]}</svg>`;e.append(TINFO[id][0]);return e}));w.hidden=false;w.className='';tKeys(TGO('とめる'));say('光っているゲームで止めましょう');
  let i=0,t=clock,done=false;const gap=[.2,.16,.13][q.n]||.16;const lit=()=>[...w.children].forEach((e,j)=>e.classList.toggle('on',j===i));lit();const duo=q.tick;q.tick=dt=>{duo(dt);if(!done&&clock-t>gap){t=clock;i=(i+1)%4;lit();sfx('tick')}};await q.wait(.35);await q.press();done=true;sfx('pickup');w.className='set';for(const k in B)A[k].set({hp:-.2});await q.wait(1);return l[i]}
