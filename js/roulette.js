/* 「文鳥レース」のごほうびルーレット。賭けた子が1着になると1回まわせて、止まったマスのコインがもらえる。
   当たる確率は、マスの幅そのもの。止まる角度を一様な乱数で1つ選び、そこにあるマスを当たりにする。
   結果は出走の時点（raceStart）で決めて精算し、保存する。途中で画面を閉じても、コインはなくならない */
const ROU={
  // [コイン, 出る確率（％。合計100）, 何マスに分けるか, 色, 文字の色]。平均は1回50コイン
  prize:[[10,40,4,'#fff3dc','#5a3a22'],[20,28,4,'#8fbf6a','#23350f'],[50,18,3,'#3f7fc4','#ffffff'],[100,9,2,'#7a3fa0','#ffffff'],[300,4,2,'#d3122f','#ffffff'],[1000,1,1,'#241733','#ffd75a']],
  // マスの並び。上の番号（0〜5）で書く。出てくる数は prize の「何マス」と合わせる
  order:[5,0,4,1,2,0,3,1,0,4,2,1,3,0,2,1],
  time:7, laps:6};                                     // 回る時間（秒）と周の数
const SLOTS=(()=>{let a=0;return ROU.order.map(k=>{const w=ROU.prize[k][1]/ROU.prize[k][2]/100,s={k,n:ROU.prize[k][0],a,w};a+=w;return s})})();
const slotAt=u=>SLOTS.find(s=>u<s.a+s.w)||SLOTS[SLOTS.length-1];
// 1回分の抽選。at は1周を1とした止まる場所。どちらのマスか迷わないよう、境目からは少しだけ離す
function rouDraw(r=Math.random()){const s=slotAt(r);return{s,n:s.n,at:s.a+s.w*clamp((r-s.a)/s.w,.1,.9)}}
const rouGets=(paid,rank)=>paid.n>0&&rank[0]===paid.who;

/* ---- 見た目 ---- */
let RW3=null;
function buildRou(){const g=new THREE.Group(),TAU=Math.PI*2,RR=1.72;g.visible=false;RS.g.add(g);
  const std=(c,o={})=>new THREE.MeshPhysicalMaterial({color:lin(c),roughness:.4,...o}),mesh=(geo,m,to,x=0,y=0,z=0,sh=true)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=sh;to.add(q);return q};
  const gold=std('#e2a93f',{metalness:.9,roughness:.28,envMapIntensity:1.5}),red=std('#a30f28',{roughness:.3,clearcoat:1,clearcoatRoughness:.15});
  const W=new THREE.Group();W.position.y=2.62;g.add(W);const spin=new THREE.Group();W.add(spin);
  const cv=document.createElement('canvas');cv.width=cv.height=1024;const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;
  mesh(new THREE.CircleGeometry(RR,96),std('#ffffff',{map:tex,roughness:.35,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:.5}),spin,0,0,.1,false);
  mesh(new THREE.CylinderGeometry(RR+.1,RR+.1,.2,64),red,spin,0,0,-.02).rotation.x=Math.PI/2;
  mesh(new THREE.TorusGeometry(RR+.1,.15,16,96),gold,W,0,0,.04);mesh(new THREE.TorusGeometry(RR+.27,.05,10,96),red,W,0,0,.02);
  const hub=mesh(new THREE.SphereGeometry(.3,36,18,0,TAU,0,Math.PI/2),gold,spin,0,0,.12);hub.rotation.x=Math.PI/2;hub.scale.y=.55;mesh(new THREE.TorusGeometry(.32,.04,10,40),red,spin,0,0,.12);
  // マスの境目の金の玉。針がここを通るたびに音が鳴る
  const peg=new THREE.InstancedMesh(new THREE.SphereGeometry(.036,14,10),gold,SLOTS.length);peg.frustumCulled=false;spin.add(peg);
  SLOTS.forEach((s,i)=>{const a=Math.PI/2+s.a*TAU;peg.setMatrixAt(i,at3(Math.cos(a)*(RR-.05),Math.sin(a)*(RR-.05),.14))});
  const N=28,bulb=new THREE.InstancedMesh(new THREE.SphereGeometry(.05,12,9),new THREE.MeshBasicMaterial({toneMapped:false}),N),col=new THREE.Color();bulb.frustumCulled=false;W.add(bulb);
  for(let i=0;i<N;i++){const a=(i+.5)/N*TAU+Math.PI/2;bulb.setMatrixAt(i,at3(Math.cos(a)*(RR+.1),Math.sin(a)*(RR+.1),.19));bulb.setColorAt(i,col)}
  const ptr=new THREE.Group();ptr.position.set(0,RR+.4,.26);W.add(ptr);{const s=new THREE.Shape();s.moveTo(0,-.5);s.quadraticCurveTo(.17,-.05,.16,.08);s.absarc(0,.08,.16,0,Math.PI);s.quadraticCurveTo(-.17,-.05,0,-.5);mesh(new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:3}),red,ptr,0,0,-.03);mesh(new THREE.SphereGeometry(.07,18,14),gold,ptr,0,.08,.07)}
  for(const s of [-1,1])mesh(rbox(.2,2.9,.2,.05),red,W,s*1.1,-1.35,-.28).rotation.z=s*.3;
  mesh(rbox(3.7,.3,.95,.08),red,W,0,-2.45,-.1);mesh(rbox(3.76,.06,1,.02),gold,W,0,-2.29,-.1);
  function paint(){const x=cv.getContext('2d'),C=512,R0=508;x.clearRect(0,0,1024,1024);
    for(const s of SLOTS){const [n,,,c,f]=ROU.prize[s.k],a1=-Math.PI/2-s.a*TAU,a0=a1-s.w*TAU,m=(a0+a1)/2,k=new THREE.Color(c),q=x.createRadialGradient(C,C,60,C,C,R0);
      q.addColorStop(0,'#'+k.clone().multiplyScalar(.68).getHexString());q.addColorStop(.6,c);q.addColorStop(1,'#'+k.clone().lerp(new THREE.Color('#fff'),.14).getHexString());
      x.beginPath();x.moveTo(C,C);x.arc(C,C,R0,a0,a1);x.closePath();x.fillStyle=q;x.fill();x.strokeStyle='#c98d2c';x.lineWidth=s.w<.03?2.5:5;x.stroke();
      // 広いマスは横書き、狭いマスは中心へ向けて縦に入れる
      x.save();x.translate(C,C);x.rotate(m+Math.PI/2);x.fillStyle=f;x.textAlign='center';x.textBaseline='middle';const wide=s.w*TAU*R0*.8,F=v=>x.font=`700 ${v}px "Zen Maru Gothic",sans-serif`;
      if(s.w>=.055){F(s.w>.08?84:76);x.fillText(n,0,-R0*.78,wide*.86)}
      else{x.translate(0,-R0*.68);x.rotate(-Math.PI/2);F(Math.min(74,s.w*TAU*R0*.68*(s.w<.02?1.15:.92)));x.fillText(n,R0*.04,3)}
      x.restore()}
    tex.needsUpdate=true}
  g.traverse(o=>{const m=o.material;if(m&&'envMapIntensity'in m&&!mats.has(m)){m.userData.e=m.envMapIntensity;mats.add(m)}});envNow=-1;
  return RW3={g,spin,ptr,bulb,N,col,paint,ang:0,flick:0}}

/* ---- 進行 ---- */
function rouOpen(q){if(q.st!=='result'||!q.spin||q.spun)return;const T=RW3||buildRou();T.paint();fontReady().then(()=>T.paint());
  q.st='wheel';q.t=0;q.w={st:'wait',t:0};T.g.visible=true;RS.wall.rotation.y=Math.PI/4;/* 背景の絵の継ぎ目を、画面の外へ回す */T.g.position.set(PX,0,PZ-.3);T.ang=.6*Math.PI*2;T.flick=0;RS.bits.length=0;fade();sfx('meet');
  $('#rres').hidden=true;$('#rprize').replaceChildren(...[...ROU.prize].reverse().map(([n,p,,c])=>{const e=document.createElement('li'),i=document.createElement('i'),b=document.createElement('b'),s=document.createElement('span');i.style.background=c;b.textContent=`${n.toLocaleString()}コイン`;s.textContent=p+'%';e.dataset.n=n;e.append(i,b,s);return e}));
  $('#rspin').textContent=`${RN(q.paid.who)}が1着！\n1回まわせます`;$('#rspin').className='';$('#rwBack').hidden=true;const go=$('#rwGo');go.disabled=false;go.textContent='回す';go.onclick=()=>rouSpin(q);$('#rwheel').hidden=false;go.focus({preventScroll:true});say('')}
function rouSpin(q){const w=q.w;if(w.st!=='wait')return;const T=RW3,TAU=Math.PI*2;w.st='spin';w.t=0;w.a=T.ang;w.to=(Math.ceil(T.ang/TAU)+ROU.laps+q.spin.at)*TAU;w.T=calm.matches?3:ROU.time;w.slot=null;$('#rwGo').disabled=true;$('#rwGo').textContent='回っています';$('#rspin').textContent='どこに止まるでしょう';sfx('pickup')}
function rouDone(q){const w=q.w,n=q.spin.n,big=n>=100;w.st='done';w.t=0;q.spun=true;const e=$('#rspin');e.textContent=`${n.toLocaleString()}コイン\nもらいました`;e.className='hit';for(const l of $('#rprize').children)l.classList.toggle('me',+l.dataset.n===n);
  sfx(big?'solve':'clear');if(big)sfx('cheer');if(!calm.matches)for(let i=0;i<(big?120:30);i++){const s=i%2?1:-1;RS.bits.push({x:PX+s*2.3,y:.8,z:PZ+.6,vx:-s*rnd(.2,2),vy:rnd(3,7.5),l:rnd(2,3.4),r:rnd(0,6),c:lin(RCOL[i%6][0]),g:5})}
  $('#rwBack').hidden=false;$('#rwBack').onclick=()=>q.out(false);const go=$('#rwGo');go.disabled=false;go.textContent='次のレースへ';go.onclick=()=>raceNext(q)}
function rouOff(){if(RW3)RW3.g.visible=false;if(RS)RS.wall.rotation.y=0;$('#rwheel').hidden=true}
function rouTick(q,dt,W,H,base){const T=RW3,w=q.w,TAU=Math.PI*2;w.t+=dt;const was=slotAt((T.ang/TAU)%1);
  if(w.st==='wait')T.ang+=dt*.35;if(w.st==='spin'){const x=Math.min(1,w.t/w.T);T.ang=w.a+(w.to-w.a)*(1-Math.pow(1-x,3))}
  const now=slotAt((T.ang/TAU)%1);if(now!==was){if(w.st==='spin')sfx('tick');T.flick=1}if(w.st==='spin')for(const l of $('#rprize').children)l.classList.toggle('me',+l.dataset.n===now.n);
  T.flick=Math.max(0,T.flick-dt*7);T.ptr.rotation.z=-.32*T.flick;T.spin.rotation.z=-T.ang;
  for(let i=0;i<T.N;i++){const k=w.st==='done'?(calm.matches||Math.sin(clock*16)>0?1:.25):i%2===Math.floor(clock*(w.st==='spin'?7:3))%2?1:.3;T.bulb.setColorAt(i,T.col.setRGB(k,k*.78,k*.36))}T.bulb.instanceColor.needsUpdate=true;
  if(w.st==='spin'&&w.t>=w.T)rouDone(q);
  // 賭けた子が右、飼っている2羽のうちの1羽が左で見守る
  const me=q.paid.who,pal=me===0?1:0,win=w.st==='done';RS.birds.forEach((b,r)=>{const on=r===me||r===pal;b.root.visible=on;if(!on)return;const s=r===me?1:-1,h=win?Math.abs(Math.sin(clock*7+s))*.2:0;b.nib=b.shake=b.run=0;b.air=h>.03?.4:0;b.flap+=dt*20;b.pos.set(PX+s*2.2,h,PZ+.85);
    Object.assign(b.want,base,{yaw:win?-s*.2:-s*.75,hy:win?0:-s*.25,hp:win?-.05:-.3,hr:.15*Math.sin(clock*(w.st==='spin'?6:1.4)+s),open:h>.06?.6:0,gape:win&&Math.sin(clock*9+s)>.3?.8:0,fluff:.1})});
  // 左の表に隠れない所へ、ルーレットを寄せて映す
  const h=Math.max(5.5,9.6*H/W),near=w.st==='spin'&&!calm.matches?ezo(clamp((w.t-w.T*.55)/(w.T*.4))):win?Math.max(0,1-w.t*1.4)*(calm.matches?0:1):0,vh=h*(1-.16*near);raceFront(q,PX-Math.min(vh*W/H*.19,2.5),2.42+.35*near,vh,.06)}
