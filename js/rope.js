/* ミニゲーム「ロープでよりそい」
   約束: 開始は playRope()、終了時に {score, effect} を育成側へ返す。育成側の数値はここでは変えない。 */
const ROPE={touch:.62, min:.55, edge:1.55, start:1.2,
  hop:{silver:.27,gray:.2}, shake:{silver:.25,gray:.17}, cool:.22, damp:.8, gust:1.7, fall:.55, hit:.27,
  // n段目の条件。数が大きいほど難しい
  level:n=>({time:30, goal:Math.min(20,8+n*1.5), drift:.03+.008*n, sway:.1+.015*n, blow:.3+.075*n,
    wind:[Math.max(1.6,5.4-.55*n),Math.max(2.6,7.4-.65*n)], nut:n<2?null:[Math.max(1.3,5.6-.55*n),Math.max(2,7.6-.65*n)], warn:Math.max(.65,1.4-.08*n)})};
// 規則だけの部分。画面とは切り離してあり、単独で試せる
class RopeRule{
  constructor(rnd=Math.random){this.r=rnd;this.n=0;this.total=0;this.ev=[];this.up()}
  up(){this.n++;this.L=ROPE.level(this.n);this.x={silver:-ROPE.start,gray:ROPE.start};this.t=this.L.time;this.touch=0;this.wob=.1;this.cd={silver:0,gray:0};this.stun=0;this.g=-1;this.dir=1;this.next=this.pick(this.L.wind);this.nuts=[];this.nn=this.L.nut?this.pick(this.L.nut):1e9;this.over=false}
  pick(a){return mixN(a[0],a[1],this.r())}
  get dist(){return this.x.gray-this.x.silver}
  get close(){return this.dist<=ROPE.touch&&this.stun<=0}
  get wind(){return this.g<0?0:this.g<this.L.warn?1:2}     // 0なし 1前ぶれ 2風
  slip(why){this.stun=.9;this.wob=.35;const m=clamp((this.x.silver+this.x.gray)/2,-.4,.4);this.x={silver:m-.85,gray:m+.85};this.ev.push(['slip',why])}
  // 押した鳥が相手の方へ寄る。もう隣にいるときは、相手を押して2羽いっしょに動く
  tap(k){if(this.over||this.stun>0||this.cd[k]>0)return false;this.cd[k]=ROPE.cool;const s=k==='silver'?1:-1;
    this.wob+=ROPE.shake[k]*(this.close?.75:1)*(this.wind===2&&s===this.dir?1.7:1);
    if(this.wob>=1)this.slip('shake');
    else{const o=k==='silver'?'gray':'silver',was=this.close;this.x[k]+=s*ROPE.hop[k];if(this.dist<ROPE.min)this.x[o]=this.x[k]+s*ROPE.min;this.ev.push(['hop',k,was])}
    return true}
  step(dt){if(this.over)return;const L=this.L;this.t=Math.max(0,this.t-dt);for(const k in this.cd)this.cd[k]-=dt;if(this.stun>0)this.stun-=dt;
    this.wob*=Math.exp(-ROPE.damp*dt);
    if(this.g>=0){this.g+=dt;if(this.g>L.warn+ROPE.gust){this.g=-1;this.next=this.pick(L.wind)}}else if((this.next-=dt)<=0){this.g=0;this.dir=this.r()<.5?-1:1;this.ev.push(['wind'])}
    const v=L.drift+L.sway*this.wob,w=this.wind===2&&this.stun<=0?this.dir*L.blow:0;
    this.x.silver+=(w-v)*dt;this.x.gray+=(w+v)*dt;
    if(!this.close&&!w){this.x.silver=Math.max(-ROPE.edge+.02,this.x.silver);this.x.gray=Math.min(ROPE.edge-.02,this.x.gray)}
    if(this.stun<=0&&(this.x.silver<-ROPE.edge||this.x.gray>ROPE.edge)){if(this.close)this.slip('edge');else{this.x.silver=Math.max(-ROPE.edge,this.x.silver);this.x.gray=Math.min(ROPE.edge,this.x.gray)}}
    if((this.nn-=dt)<=0){this.nn=this.pick(L.nut);const c=this.close?(this.x.silver+this.x.gray)/2:this.x[this.r()<.5?'silver':'gray'];this.nuts.push({x:c+(this.r()-.5)*.8,t:0});this.ev.push(['nut'])}
    for(const q of this.nuts){q.t+=dt;if(!q.done&&q.t>=L.warn+ROPE.fall){q.done=true;if(this.stun<=0&&Object.values(this.x).some(x=>Math.abs(x-q.x)<ROPE.hit))this.slip('nut')}}
    this.nuts=this.nuts.filter(q=>q.t<L.warn+ROPE.fall+.5);
    if(this.close){this.touch+=dt;this.total+=dt}
    if(this.touch>=L.goal){this.over=true;this.ev.push(['clear'])}else if(this.t<=0){this.over=true;this.ev.push(['end'])}}
}
const ropeGrade=n=>n>=3?2:n>=1?1:0;                      // 越えた段の数から、仲の深まり方を決める

// 動画の場面をもとにした、長い編みロープの舞台
const sag=x=>.075*x*x;
const RS=(()=>{const g=new THREE.Group();g.visible=false;scene.add(g);
  braid(new THREE.CatmullRomCurve3(Array.from({length:37},(_,i)=>{const x=(i-18)/2;return V(x,sag(x)-.045,0)})),900,.05,g,330);
  const red=new THREE.MeshPhysicalMaterial({color:lin('#c4122f'),roughness:.28,clearcoat:.7,clearcoatRoughness:.2}),side=new THREE.Group();side.position.set(-1.72,0,-.42);scene.add(side);side.visible=false;
  braid(new THREE.CatmullRomCurve3([V(.05,3.4,0),V(0,2.6,0),V(-.03,1.2,0),V(0,0,0),V(0,-3,0)]),500,.045,side,130);
  const blob=(f,lo,hi,s)=>{const m=new THREE.Mesh(sculpt(f,lo,hi,s),red);m.castShadow=m.receiveShadow=true;side.add(m)};
  blob((x,y,z)=>smin(ell(x,y,z,[-.25,3.15,0],[.52,.42,.2]),cap(x,y,z,[-.4,3.3,0],[-.75,5,0],.3,.24),.4),[-1.2,2.5,-.4],[.5,4.6,.4],.06);
  blob((x,y,z)=>cap(x,y,z,[0,-.3,0],[0,.22,0],.15,.15)+.018*Math.max(0,Math.cos(y*42)),[-.3,-.6,-.3],[.3,.6,.3],.03);
  for(const m of [red])mats.add(Object.assign(m,{userData:{e:1}}));g.traverse(o=>{if(o.material){o.material.userData.e=1;mats.add(o.material)}});side.traverse(o=>{if(o.material){o.material.userData.e=1;mats.add(o.material)}});envNow=-1;
  // 落ちてくる木の実と、落ちる場所のしるし。風に流れる葉
  const add=(q,to=g)=>{to.add(q);return q},nuts=Array.from({length:4},()=>{const o=new THREE.Group(),m=add(new THREE.Mesh(new THREE.SphereGeometry(.13,24,18),red),o);m.scale.y=.86;m.castShadow=true;const c=add(new THREE.Mesh(new THREE.CylinderGeometry(.012,.016,.12,8),new THREE.MeshStandardMaterial({color:lin('#6b4a2c')})),o);c.position.y=.15;
    const k=add(new THREE.Mesh(new THREE.TorusGeometry(ROPE.hit,.022,8,40),new THREE.MeshBasicMaterial({color:lin('#d4152f'),transparent:true,depthTest:false})));k.rotation.x=1.15;k.renderOrder=5;o.visible=k.visible=false;scene.add(o);return{o,k}});
  const leaves=Array.from({length:16},(_,i)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(.05,5),new THREE.MeshBasicMaterial({color:lin(i%2?'#8fae5c':'#c9d99a'),side:THREE.DoubleSide}));m.scale.y=.5;m.visible=false;m.userData={x:Math.random()*5-2.5,y:.8+Math.random()*3,s:2.4+Math.random()*2};scene.add(m);return m});
  return{g,side,nuts,leaves}})();
let rope=null;
function stage(on){for(const o of C.cage)o.visible=on?false:!C.props.includes(o);RS.g.visible=RS.side.visible=on;if(!on){for(const q of RS.nuts)q.o.visible=q.k.visible=false;for(const m of RS.leaves)m.visible=false}
  view.fixed=on?{c:V(0,2.32,0),w:3.75,h:3.1}:null;camera(-1);document.body.classList.toggle('playing',on)}
function ropeTick(dt){
  const q=rope,u=q.rule;if(q.on&&q.rest<=0)u.step(dt);else if(q.on&&(q.rest-=dt)<=0){u.up();q.show={...u.x}}q.ph+=dt*(3.2+u.wob*3);
  const w=u.wob*(calm.matches?.4:1);RS.g.position.set(0,1.9+Math.sin(q.ph*1.3)*.05*w,Math.sin(q.ph*.7)*.05*w);RS.g.rotation.set(0,0,Math.sin(q.ph)*.075*w+(u.wind===2?Math.sin(clock*9)*.012:0));RS.g.updateMatrixWorld();
  for(const [e,k] of u.ev.splice(0)){
    if(e==='nut')sfx('warn');if(e==='hop'){sfx('hop',k);q.hop[k]=.24;A[k].set({crouch:.6})}
    if(e==='slip'){sfx(k==='nut'?'thud':'slip');if(k==='nut')sfx('slip');for(const n in B)q.hop[n]=.5;q.why=k}
    if(e==='clear'){sfx('clear');q.clear=u.n;q.rest=2.2}
    if(e==='end'){sfx(q.clear?'bond':'over');q.on=false;q.done()}}
  if(u.close&&!q.near)sfx('meet');q.near=u.close;
  for(const k in B){const a=A[k],b=a.b,s=k==='silver'?1:-1;q.show[k]+=(u.x[k]-q.show[k])*(1-Math.exp(-13*dt));q.hop[k]=Math.max(0,q.hop[k]-dt);
    const x=q.show[k];b.pos.set(x,sag(x)+(q.hop[k]>0?Math.sin(Math.min(1,q.hop[k]/.24)*Math.PI)*.09:0),0);RS.g.localToWorld(b.pos);
    const won=q.rest>0,slip=u.stun>0,near=u.close||won;if(slip)b.flap+=dt*60;
    a.set({yaw:near?s*.12:s*.75,hy:near?s*.3:u.wind?-s*.3:s*.35,roll:-(RS.g.rotation.z*-1)+(near?-s*.1:Math.sin(q.ph)*.12*w),open:slip?.95:u.wind===2||u.wob>.72?.22:0,shut:near&&u.wind!==2?1:0,fluff:near?1:0,hp:near?.18:u.wind===2?.3:0,hr:near?-s*.16:0,crouch:q.hop[k]>0?0:u.wind===2?.9:.1,gape:slip?1:0,tilt:0,tail:0});b.air=slip?.6:0}
  RS.nuts.forEach((v,i)=>{const n=u.nuts[i],on=!!n&&!(q.rest>0);v.o.visible=on;v.k.visible=on&&!n.done;if(!on)return;const f=clamp((n.t-u.L.warn)/ROPE.fall),y0=RS.g.position.y+sag(n.x);
    v.o.position.set(n.x+(f?0:Math.sin(clock*38)*.018),n.done?y0+.3-6*(n.t-u.L.warn-ROPE.fall):mixN(3.42,y0+.34,f*f),.05);v.k.position.set(n.x,sag(n.x)+.02,.05);v.k.material.opacity=.45+.4*Math.sin(clock*14)});
  for(const m of RS.leaves){const d=m.userData;m.visible=u.wind>0&&!(q.rest>0);d.x+=u.dir*d.s*(u.wind===2?1.5:.5)*dt;if(Math.abs(d.x)>2.6)d.x=-2.5*u.dir;m.position.set(d.x,d.y+Math.sin(clock*3+d.s*9)*.12,.7);m.rotation.set(clock*3+d.s,clock*2,d.s*5)}
  if(q.on){$('#gN').textContent=u.n+'段目';$('#gG').textContent=u.L.goal;$('#gT').textContent=Math.ceil(u.t);$('#gS').textContent=u.touch.toFixed(1);const m=$('#gW');m.style.width=Math.min(100,u.wob*100)+'%';m.classList.toggle('hot',u.wob>.68);
    const to=u.dir<0?'左':'右',nut=u.nuts.some(n=>!n.done);
    const t=q.rest>0?`${q.clear}段目、成功です。次は${u.n<2?'木の実も落ちてきます':'もう少し難しくなります'}`:u.stun>0?{shake:'揺れすぎて、離れてしまいました',edge:'端まで行ってしまいました',nut:'木の実が当たって、離れてしまいました'}[q.why]:nut?'木の実が落ちます。赤い輪からよけましょう':u.wind===1?`もうすぐ${to}へ吹く風が来ます`:u.wind===2?`${to}へ流されています。${nm(u.dir<0?'silver':'gray')}で押し返しましょう`:u.close?'くっついています。真ん中を保ちましょう':u.wob>.68?'揺れています。少し待ちましょう':'交互に押して、2羽を近づけましょう';if(t!==q.last){q.last=t;$('#msg').textContent=t}}
}
function ropeTap(k){if(rope?.on&&rope.rest<=0)rope.rule.tap(k)}
// 1回遊ぶ。途中でやめた場合は null を返す
function playRope(){return new Promise(ok=>{
  rope={rest:0,why:'shake',clear:0,rule:new RopeRule(),show:{silver:-ROPE.start,gray:ROPE.start},hop:{silver:0,gray:0},ph:0,on:true,last:'',done(){const s=rope.clear,g=ropeGrade(s);ok({score:s,time:Math.round(rope.rule.total*10)/10,grade:g,effect:{mood:30,pair:1+g}})},quit(){rope.on=false;ok(null)}}})}
