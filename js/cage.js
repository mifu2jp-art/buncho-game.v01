/* 部屋と鳥かご。幅3.4、奥行2.4、高さ4.4。原点はかごの床の中央、手前が +z。 */
const CAGE={W:3.4,D:2.4,H:4.4};
// 止まれる場所。perch: a=下の止まり木 b=奥の止まり木 s=ブランコ f=床
const SPOTS=[
 {id:'a0',on:'a',x:-1,y:1,z:0},{id:'a1',on:'a',x:-.38,y:1,z:0},{id:'a2',on:'a',x:.3,y:1,z:0},{id:'a3',on:'a',x:.98,y:1,z:0},
 {id:'b0',on:'b',x:-1.22,y:2.1,z:-.5},{id:'b1',on:'b',x:-.62,y:2.1,z:-.5},
 {id:'s0',on:'s',x:.46,y:2.42,z:.1},{id:'s1',on:'s',x:1.02,y:2.42,z:.1},
 {id:'f0',on:'f',x:-.95,y:.07,z:.72},{id:'f1',on:'f',x:0,y:.07,z:.75},{id:'f2',on:'f',x:.95,y:.07,z:.72}];
const rand=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();   // 小物の配置は毎回同じにする
const rr=(a,b)=>a+rand()*(b-a);

const WOOD=(base,line,rep)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<230;i++){const y=rand()*h,a=rr(2,14),k=rr(.004,.012),q=rand()*9;g.strokeStyle=line;g.globalAlpha=rr(.03,.2);g.lineWidth=rr(.6,3);g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x*k+q)*a);g.stroke()}g.globalAlpha=1},rep);
// 低解像度で描いて引き伸ばし、カメラのぼけた背景にする
function roomTex(){return canvasTex(160,100,(g,w,h)=>{
  const s=document.createElement('canvas');s.width=40;s.height=25;const c=s.getContext('2d');
  const bg=c.createLinearGradient(0,0,40,0);bg.addColorStop(0,'#efe9dd');bg.addColorStop(.55,'#d9cab4');bg.addColorStop(1,'#b59d83');c.fillStyle=bg;c.fillRect(0,0,40,25);
  c.fillStyle='#fffdf6';c.fillRect(3,1,13,17);c.fillStyle='#e8efe6';c.fillRect(3,11,13,7);c.fillStyle='#c9d8b8';c.fillRect(4,13,5,5);c.fillRect(11,12,4,6);c.fillStyle='#d8c7ae';c.fillRect(9,1,1,17);
  c.fillStyle='#f4ecdf';c.fillRect(0,0,4,21);c.fillRect(15,0,4,21);
  c.fillStyle='#9c8169';c.fillRect(27,3,11,22);c.fillStyle='#ae947b';c.fillRect(28,4,9,20);c.fillStyle='#7f9a62';c.fillRect(21,12,4,5);c.fillRect(20,10,3,4);c.fillStyle='#d9d2c6';c.fillRect(21,17,3,3);
  g.imageSmoothingQuality='high';g.imageSmoothingEnabled=true;g.drawImage(s,0,0,w,h);g.globalAlpha=.25;for(const [x,y] of [[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,2]])g.drawImage(s,x,y,w,h);g.globalAlpha=1})}

// 3本の縄をねじり合わせた編みロープ
function braid(cv,N,r,to,turn){const up=V(0,0,1);['#b88a56','#a5763f','#c49a68'].forEach((c,k)=>{const q=[];for(let i=0;i<=N;i++){const a=i/N*turn+k*2.094;q.push(cv.getPointAt(i/N).addScaledVector(up,Math.cos(a)*r*.48).addScaledVector(V().crossVectors(cv.getTangentAt(i/N),up).normalize(),Math.sin(a)*r*.48))}
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),N*3,r*.55,6),new THREE.MeshStandardMaterial({color:lin(c),roughness:.95}));m.castShadow=m.receiveShadow=true;to.add(m)})}

function buildCage(scene){
  const {W,D,H}=CAGE,out={};
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:lin(c),roughness:.6,...o});
  const add=(g,m,x=0,y=0,z=0,to=scene,cast=true)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);q.castShadow=cast;q.receiveShadow=true;to.add(q);return q};
  const many=(g,m,list,cast=true,to=scene)=>{const q=new THREE.InstancedMesh(g,m,list.length),o=new THREE.Object3D();list.forEach((f,i)=>{o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);f(o);o.updateMatrix();q.setMatrixAt(i,o.matrix)});q.castShadow=cast;q.receiveShadow=true;to.add(q);return q};
  const box=(w,h,d,r=.05)=>{const s=new THREE.Shape(),a=w/2-r,b=d/2-r;s.moveTo(-a,-d/2);s.lineTo(a,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-b);s.lineTo(w/2,b);s.quadraticCurveTo(w/2,d/2,a,d/2);s.lineTo(-a,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,b);s.lineTo(-w/2,-b);s.quadraticCurveTo(-w/2,-d/2,-a,-d/2);
    const g=new THREE.ExtrudeGeometry(s,{depth:h-.04,bevelSize:.02,bevelThickness:.02,bevelSegments:3,curveSegments:6});g.rotateX(-Math.PI/2);g.translate(0,.02,0);return g};
  // 部屋
  const room0=scene.children.length;
  const bg=add(new THREE.PlaneGeometry(34,21),new THREE.MeshBasicMaterial({map:roomTex(),toneMapped:false}),0,2.6,-9,scene,false);bg.receiveShadow=false;out.room=bg.material;
  add(new THREE.PlaneGeometry(30,16),M('#ffffff',{map:WOOD('#b98d62','#5d3a1c',[5,4]),roughness:.55}),0,-.32,2,scene,false).rotation.x=-Math.PI/2;
  // 底のトレー
  const first=scene.children.length;out.roomSet=scene.children.slice(room0);const white=M('#f4f1ea',{roughness:.35});// トレーは掃除のとき手前に引き出すので、ひとまとめにする。下には台枠が残る
  const tray=out.tray=new THREE.Group();scene.add(tray);add(box(W+.16,.3,D+.16,.12),white,0,-.31,0,tray);
  add(box(W+.2,.05,D+.2,.12),white,0,-.32,-.02);for(const s of [-1,1])add(box(.05,.36,D+.18,.02),white,s*(W/2+.105),-.32,-.02);add(box(W+.2,.36,.05,.02),white,0,-.32,-D/2-.12);
  for(const [w,d,x,z] of [[W+.16,.07,0,-D/2-.05],[.07,D+.1,W/2+.05,0],[.07,D+.1,-W/2-.05,0]])add(box(w,.2,d,.03),white,x,-.03,z,tray);
  const flap=out.flap=new THREE.Group();flap.position.set(0,-.02,D/2+.05);tray.add(flap);add(box(W+.16,.2,.07,.03),white,0,-.01,0,flap);
  add(new THREE.PlaneGeometry(W,D),M('#71897f',{roughness:.7}),0,.012,0,tray,false).rotation.x=-Math.PI/2;
  // 床の木くず。薄くそった、かんなくずの形。1枚ずつ動かせるよう、位置を持っておく
  const cols=['#e8cfa6','#d9b988','#f2e0bf','#cda674','#e0c193'].map(lin),NC=1900,cg=new THREE.PlaneGeometry(.14,.062,5,1);cg.rotateX(-Math.PI/2);{const p=cg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,x*x*4.2+z*x*.9)}cg.computeVertexNormals()}
  const chips=out.chips=new THREE.InstancedMesh(cg,M('#ffffff',{map:WOOD('#f3e4c8','#d0a670',[.25,.12]),roughness:.86,side:THREE.DoubleSide}),NC);chips.frustumCulled=false;chips.receiveShadow=true;tray.add(chips);
  const F=out.chipF=Array.from({length:NC},(_,i)=>({hx:rr(-W/2+.06,W/2-.06),hz:rr(-D/2+.06,D/2-.06),hr:rr(0,6.3),r:rand(),s:rr(.55,1.2),c:cols[i%5],sp:0,st:0,k:0})),co=new THREE.Object3D(),cc=new THREE.Color();
  out.chipDraw=()=>{let n=0;for(const f of F){if(f.st===3)continue;co.position.set(f.x,f.y,f.z);co.rotation.set(f.rx,f.ry,f.rz);co.scale.set(f.s,f.s,f.s);co.updateMatrix();chips.setMatrixAt(n,co.matrix);chips.setColorAt(n++,cc.copy(f.c).multiplyScalar(f.dk))}chips.count=n;chips.instanceMatrix.needsUpdate=true;if(chips.instanceColor)chips.instanceColor.needsUpdate=true};
  out.chipReset=()=>{for(const f of F)Object.assign(f,{x:f.hx,z:f.hz,y:.018+f.r*.036,rx:Math.sin(f.hr*9)*.28,ry:f.hr,rz:Math.cos(f.hr*7)*.28,dk:.76+.24*f.r,st:0,vx:0,vy:0,vz:0});out.chipDraw()};out.chipReset();
  const seedM=M('#e3bf73',{roughness:.5});
  // かごの針金。手前は扉を開けた状態
  const wire=M('#dfe1e0',{metalness:.85,roughness:.28,envMapIntensity:1.2}),L=[],st=.17,rod=(x,y,z,l,ax)=>L.push(o=>{o.position.set(x,y,z);if(ax==='x')o.rotation.z=Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;o.scale.y=l});
  for(let x=-W/2+st/2;x<W/2;x+=st){rod(x,H/2,-D/2,H,'y');rod(x,H,0,D,'z')}
  for(let z=-D/2+st/2;z<D/2;z+=st)for(const s of [-1,1])rod(s*W/2,H/2,z,H,'y');
  many(new THREE.CylinderGeometry(.0105,.0105,1,6),wire,L,false);   // 細い針金の影は文鳥に縞模様を作るため落とさない
  const T=[];for(const y of [.18,1.25,2.4,3.5,H]){T.push(o=>{o.position.set(0,y,-D/2);o.rotation.z=Math.PI/2;o.scale.y=W});for(const s of [-1,1])T.push(o=>{o.position.set(s*W/2,y,0);o.rotation.x=Math.PI/2;o.scale.y=D})}
  for(const s of [-1,1]){T.push(o=>{o.position.set(s*W/2,H/2,D/2);o.scale.y=H});T.push(o=>{o.position.set(s*W/2,H/2,-D/2);o.scale.y=H})}T.push(o=>{o.position.set(0,H,D/2);o.rotation.z=Math.PI/2;o.scale.y=W});
  many(new THREE.CylinderGeometry(.021,.021,1,10),wire,T);
  // 止まり木（自然木）
  const bark=M('#ffffff',{map:WOOD('#a9794c','#4d2d14',[1,3]),roughness:.85});
  const branch=(x0,x1,y,z,r)=>{const n=9,p=Array.from({length:n},(_,i)=>V(mixN(x0,x1,i/(n-1)),y-r+rr(-.006,.006),z+rr(-.012,.012)));const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),60,r,14),q=g.attributes.position;for(let i=0;i<q.count;i++){const k=1+.05*Math.sin(q.getX(i)*23)*Math.sin(q.getX(i)*9);q.setY(i,y-r+(q.getY(i)-y+r)*k)}g.computeVertexNormals();add(g,bark);
    for(const x of [x0,x1])if(Math.abs(x)>1.5){const c=add(new THREE.CylinderGeometry(r*1.5,r*1.5,.05,20),M('#c2152f',{roughness:.35}),x-Math.sign(x)*.03,y-r,z);c.rotation.z=Math.PI/2}};
  branch(-W/2,W/2,1,0,.052);branch(-W/2,-.28,2.1,-.5,.048);
  const br=add(new THREE.CylinderGeometry(.016,.016,.72,8),wire,-.34,2.05,-.85);br.rotation.x=Math.PI/2;
  // 動画の、赤い木の実と編みロープのブランコ
  const sw=out.swing=new THREE.Group();sw.position.set(.74,H,.1);scene.add(sw);
  const Y=2.42-H,pts=[V(-.62,0,0),V(-.63,-.9,0),V(-.6,Y+.42,0),V(-.44,Y+.06,0),V(-.15,Y-.045,0),V(.15,Y-.045,0),V(.44,Y+.06,0),V(.6,Y+.42,0),V(.63,-.9,0),V(.62,0,0)],cv=new THREE.CatmullRomCurve3(pts);
  braid(cv,420,.05,sw,150);
  const red=new THREE.MeshPhysicalMaterial({color:lin('#c4122f'),roughness:.28,clearcoat:.7,clearcoatRoughness:.2});
  for(const s of [-1,1])for(const [y,r] of [[-.5,.1],[-.72,.13],[-.94,.1]]){const b=add(new THREE.SphereGeometry(r,28,20),red,s*.628,y,0,sw);b.scale.y=.8}
  // 餌入れと水入れ
  const cup=(x,col)=>{const g=new THREE.Group();g.position.set(x,1.12,.0);scene.add(g);const pr=[[0,0],[.17,0],[.2,.03],[.235,.2],[.25,.21],[.235,.225],[.215,.2],[.185,.05],[0,.045]].map(p=>new THREE.Vector2(...p));
    add(new THREE.LatheGeometry(pr,36),new THREE.MeshPhysicalMaterial({color:lin(col),roughness:.3,clearcoat:.5,side:THREE.DoubleSide}),0,0,0,g);return g};
  const food=cup(-W/2+.27,'#fbf8f1'),seeds=(to,n,r,y)=>{const m=new THREE.InstancedMesh(new THREE.SphereGeometry(.019,8,6),M('#ffffff',{roughness:.5}),n),o=new THREE.Object3D(),cs=['#e8c77e','#cf9f4d','#f1dca6','#b98235'].map(lin);for(let i=0;i<n;i++){const a=rand()*6.3,q=Math.sqrt(rand())*r;o.position.set(Math.cos(a)*q,y+(1-q/r)*.035+rr(0,.012),Math.sin(a)*q);o.scale.set(1,.75,1.15);o.rotation.y=rand()*6;o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,cs[i%4])}m.receiveShadow=true;to.add(m)};
  seeds(food,260,.2,.15);const sd=add(new THREE.CylinderGeometry(.205,.18,.1,24),seedM,0,.1,0,food);sd.castShadow=false;
  const wat=new THREE.MeshPhysicalMaterial({color:lin('#a9d6e4'),roughness:.04,transparent:true,opacity:.72,envMapIntensity:1.6});
  const water=cup(W/2-.27,'#dcecf0');add(new THREE.CylinderGeometry(.215,.2,.02,30),wat,0,.165,0,water,false);
  out.cage=scene.children.slice(first);
  // --- お世話のときだけ現れる物 ---
  const prop=()=>{const g=new THREE.Group();g.visible=false;g.userData={k:0,on:false};scene.add(g);return g};
  const dish=out.dish=prop();dish.position.set(0,.03,.72);
  {const pr=[[0,0],[.2,0],[.26,.02],[.31,.1],[.325,.105],[.31,.12],[.27,.05],[0,.035]].map(p=>new THREE.Vector2(...p));add(new THREE.LatheGeometry(pr,44),new THREE.MeshPhysicalMaterial({color:lin('#c4122f'),roughness:.25,clearcoat:.6,side:THREE.DoubleSide}),0,0,0,dish);seeds(dish,330,.27,.06);add(new THREE.CylinderGeometry(.27,.22,.05,30),seedM,0,.045,0,dish)}
  const tub=out.tub=prop();tub.position.set(0,.03,.62);tub.scale.z=.72;
  {const pr=[[0,0],[.7,0],[.76,.04],[.84,.26],[.88,.27],[.86,.3],[.81,.28],[.72,.06],[0,.05]].map(p=>new THREE.Vector2(...p));add(new THREE.LatheGeometry(pr,64),new THREE.MeshPhysicalMaterial({color:lin('#f7fbfc'),roughness:.18,clearcoat:.8,side:THREE.DoubleSide}),0,0,0,tub);out.water=add(new THREE.CircleGeometry(.795,64),wat,0,.215,0,tub,false);out.water.rotation.x=-Math.PI/2}
  const leaf=out.leaf=prop();leaf.position.set(-.04,.96,.1);
  {const lt=canvasTex(128,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#3f8a35');q.addColorStop(1,'#5fa646');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#b9dc94';g.lineWidth=7;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();g.lineWidth=2.5;for(let y=20;y<h;y+=30)for(const s of [-1,1]){g.beginPath();g.moveTo(w/2,y);g.quadraticCurveTo(w/2+s*30,y+8,w/2+s*64,y+34);g.stroke()}});
   const lm=new THREE.MeshStandardMaterial({map:lt,roughness:.5,side:THREE.DoubleSide}),stem=M('#cfe3a8',{roughness:.45});
   for(let i=0;i<6;i++){const a=i/6*6.28+.4,out1=.1+.05*(i%3),top=.42+.1*(i%3),g=new THREE.PlaneGeometry(1,1,8,14),p=g.attributes.position;
     for(let v=0;v<p.count;v++){const t=p.getY(v)+.5,u=p.getX(v)*2,w=.15*Math.pow(Math.sin(Math.PI*Math.min(1,.06+t*.94)),.6);p.setXYZ(v,u*w,t*.42,.05*u*u+Math.sin(t*14+u*3)*.012*Math.abs(u)-t*t*.16)}g.computeVertexNormals();
     const h=new THREE.Group();h.rotation.y=a;leaf.add(h);const q=add(g,lm,0,top-.14,-out1,h);q.rotation.x=-.3;add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0,-.12,0),V(0,.1,-.01),V(0,top-.1,-out1)),10,.02,7),stem,0,0,0,h)}
   add(new THREE.BoxGeometry(.13,.1,.09),red,0,.02,0,leaf)}
  const hand=out.hand=prop();{
   const f=(x,y,z)=>{let d=cap(x,y,z,[0,0,0],[.42,.03,-.01],.072,.08);d=smin(d,cap(x,y,z,[.42,.03,-.01],[.82,-.02,0],.082,.1),.05);
     d=smin(d,ell(x,y,z,[1.05,-.13,.03],[.34,.2,.2]),.13);
     for(const [q,z0,l] of [[0,.05,.5],[1,.02,.56],[2,-.03,.66]]){const y0=-.17-q*.125;d=smin(d,cap(x,y,z,[l,y0,.13],[.95,y0+.02,.02],.068-q*.004,.085),.035);d=smin(d,cap(x,y,z,[l,y0,.13],[l+.2,y0-.01,.21],.066-q*.004,.06),.03)}
     d=smin(d,cap(x,y,z,[.5,-.07,.24],[.98,-.17,.17],.066,.1),.05);
     return smin(d,cap(x,y,z,[1.15,-.18,.02],[2.5,-.75,.35],.18,.2),.16)};
   const skin=new THREE.MeshPhysicalMaterial({color:lin('#e8b394'),roughness:.52,sheen:.4,sheenColor:new THREE.Color(.5,.16,.1),emissive:lin('#5a1a0c'),emissiveIntensity:.12});
   add(sculpt(f,[-.12,-1.05,-.32],[2.4,.2,.62],.036),skin,0,0,0,hand);const nail=add(new THREE.SphereGeometry(1,20,14),new THREE.MeshPhysicalMaterial({color:lin('#f1c3b2'),roughness:.25,clearcoat:.5}),-.02,.035,.045,hand);nail.scale.set(.05,.035,.036)}
  out.props=[dish,tub,leaf,hand];
  // 水しぶき
  const dn=90,drops=out.drops=new THREE.InstancedMesh(new THREE.SphereGeometry(.016,8,6),new THREE.MeshPhysicalMaterial({color:lin('#d8f1f8'),roughness:.05,envMapIntensity:2}),dn);drops.frustumCulled=false;scene.add(drops);out.dl=Array.from({length:dn},()=>({p:V(0,-9,0),v:V(0,0,0),l:0}));
  return out;
}
