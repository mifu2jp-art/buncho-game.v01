/* 一人称視点のシューティング「夢のたね撃ち」の規則。画面とは切り離してあり、単独で試せる（見た目は fps-view.js）
   約束はほかのミニゲームと同じで、終了時に {score, effect} を育成側へ返す。 */
const FPS={
  bird:{silver:{hp:5,run:5,rate:7.5,dmg:1,mouth:26},gray:{hp:6,run:4.4,rate:5,dmg:1.6,mouth:20}},
  size:[13,10.4], eye:.62, r:.28, h:.75, grav:13, rise:3.7, wing:1.5, glide:1.7,       // 机の広さ（半分）、目の高さ、体の太さと高さ、重さ、羽ばたきの速さと秒数、滑空
  seed:30, load:1.05, inv:1.2, song:{cool:10,r:6,dmg:4}, power:14,                     // 種の速さ、ほおばる秒数、当たった後の無敵、さえずり、粟の穂の秒数
  depth:[{name:'浅い夢',hp:1,n:1,ball:5.6,fire:1,boss:120},{name:'深い夢',hp:1.35,n:1.4,ball:7.4,fire:1.5,boss:190}],
  // 1回ごとに出てくる相手 [種類, 数]
  waves:[[['dust',5]],[['dust',4],['peg',2]],[['robo',2],['dust',4]],[['crow',2],['peg',2],['dust',2]],[['robo',2],['peg',2],['crow',1],['dust',4]]],
  max:{peg:4,crow:3,robo:4,dust:12},
  foe:{dust:{hp:1.6,r:.42,pt:100},peg:{hp:4.5,r:.45,pt:300},crow:{hp:6.5,r:.5,pt:500},robo:{hp:7,r:.72,pt:400}}
};
/* 机の上の物。[横, 奥行き, 幅, 奥行きの長さ, 高さ, 種類] 奥が -z。上に乗れて、弾も防ぐ */
const DESK=[[0,-.6,4,2.6,1.5,'book'],[-7,-4.2,3.2,3,3.1,'book'],[7.2,-4.8,3.4,2.6,2.3,'tin'],[-6.4,4.8,4,2.4,1.6,'towel'],[6.6,4.4,2.6,3.2,2.9,'book'],[.4,-7.4,5,2,2.1,'towel'],[-11,.4,2,3.8,2.1,'tin'],[11.2,.2,2,3.6,1.5,'book'],[2.6,6.6,3,1.6,.95,'book'],[-2.6,8.7,2.4,1.2,.7,'towel']];
const SOFT=[[-3.6,2.4],[4,-2.6],[-2.6,-4.6]];                                          // 跳ねるクッション
// お世話の状態から、夢の中の強さを決める
function fpsPower(who,s,pair){const q=FPS.bird[who];return{hp:q.hp+(s.food>=70?1:0),run:q.run*(.94+s.clean/100*.12),rate:q.rate*(.9+s.mood/100*.2),dmg:q.dmg,mouth:q.mouth,pal:.7+pair/100*.9,rescue:s.bond>=20}}
class FpsRule{
  constructor(o){Object.assign(this,{who:'silver',deep:0,rnd:Math.random,assist:.05},o);const p=this.p=o.power;this.D=FPS.depth[this.deep];this.box=DESK.map(([x,z,w,d,h,k])=>({x,z,w:w/2,d:d/2,h,k}));
    this.me={x:-.2,y:0,z:8.6,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:p.hp,max:p.hp,inv:1.5,wing:FPS.wing,air:false,step:0};this.key={x:0,z:0,fire:false,up:false};
    this.t=0;this.score=0;this.kills=0;this.wave=0;this.rest=2.4;this.ammo=p.mouth;this.load=0;this.cd=0;this.idle=0;this.song=0;this.power=0;this.leaf=0;this.rescue=p.rescue;
    this.shots=[];this.balls=[];this.foes=[];this.items=[];this.queue=[];this.boss=null;this.pal={x:1,y:1,z:8,cd:2,yaw:0};this.ev=[];this.over=false;this.end=0;this.hitN=0;this.shotN=0;this.soft=SOFT.map(([x,z])=>({x,z,sq:0}))}
  look(dx,dy){const m=this.me;m.yaw-=dx;m.pitch=clamp(m.pitch-dy,-1.25,1.25)}
  dir(yaw=this.me.yaw,pitch=this.me.pitch){const c=Math.cos(pitch);return{x:-Math.sin(yaw)*c,y:Math.sin(pitch),z:-Math.cos(yaw)*c}}
  get eye(){return this.me.y+FPS.eye}
  ground(x,z,r=0){let h=0;for(const b of this.box)if(Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r)h=Math.max(h,b.h);return h}
  inside(x,y,z){return y<0||this.box.some(b=>y<b.h&&Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d)}
  // 2点の間に物がなければ true
  clear(a,b){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/.35);for(let i=1;i<n;i++){const t=i/n;if(this.inside(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t))return false}return true}
  // 物にめり込んだら、近い側の面へ押し出す
  push(q,r,lift=.3){const [X,Z]=FPS.size;for(const b of this.box){const dx=q.x-b.x,dz=q.z-b.z,ox=b.w+r-Math.abs(dx),oz=b.d+r-Math.abs(dz);if(ox>0&&oz>0&&q.y+lift<b.h){if(ox<oz){q.x+=Math.sign(dx)*ox;q.bump=1}else{q.z+=Math.sign(dz)*oz;q.bump=2}}}q.x=clamp(q.x,-X+r,X-r);q.z=clamp(q.z,-Z+r,Z-r)}
  add(k,x,z,y=0){const f=FPS.foe[k],q={k,x,y,z,r:f.r,hp:f.hp*this.D.hp,max:f.hp*this.D.hp,t:0,c:0,st:0,hit:0,cd:1.5+this.rnd()*1.5,ph:this.rnd()*6.28,side:this.rnd()<.5?-1:1,vx:0,vz:0,yaw:0,by:0};this.foes.push(q);this.ev.push(['in',x,y,z]);return q}
  spot(){const [X,Z]=FPS.size;for(let i=0;i<20;i++){const a=this.rnd()*6.283,x=Math.cos(a)*(X-1.2),z=Math.sin(a)*(Z-1.2);if(!this.ground(x,z,.8)&&Math.hypot(x-this.me.x,z-this.me.z)>6.5)return[x,z]}return[this.me.x>0?-8:8,-8]}
  hurt(why,from){const m=this.me;if(m.inv>0||this.end)return;m.inv=FPS.inv;const a=from?Math.atan2(-(from.x-m.x),-(from.z-m.z))-m.yaw:0;if(this.leaf){this.leaf--;this.ev.push(['shield']);return}
    m.hp--;this.ev.push(['hurt',why,a]);if(m.hp>0)return;if(this.rescue){this.rescue=false;m.hp=2;m.inv=3;this.balls=[];this.ev.push(['rescue'])}else{this.end=2;this.win=false;this.ev.push(['wake'])}}
  drop(k,x,y,z){this.items.push({k,x,y:Math.max(y,.4),z,t:0})}
  hitFoe(f,d,p,weak){if(f.dead)return;f.hp-=d;f.hit=.1;this.ev.push(['tick',p.x,p.y,p.z,weak]);if(f.hp>0)return;f.dead=true;this.kills++;this.score+=FPS.foe[f.k].pt;this.ev.push(['pop',f.k,f.x,f.y,f.z]);if(this.rnd()<.5)this.drop('seed',f.x,f.y,f.z)}
  // 狙いの近くに相手がいれば、少しだけ寄せる
  aim(){const m=this.me,o={x:m.x,y:this.eye,z:m.z},d=this.dir();let best=null,ba=this.assist;const all=this.boss&&this.boss.hp>0?[...this.foes,this.mouth()]:this.foes;
    for(const f of all){const y=f.y+(f.k==='robo'?.35:0),v={x:f.x-o.x,y:y-o.y,z:f.z-o.z},l=Math.hypot(v.x,v.y,v.z);if(l>22)continue;const t=l/FPS.seed;v.x+=(f.vx||0)*t;v.z+=(f.vz||0)*t;const k=Math.hypot(v.x,v.y,v.z),a=Math.acos(clamp((v.x*d.x+v.y*d.y+v.z*d.z)/k,-1,1))-Math.atan(f.r*.5/l);if(a<ba&&this.clear(o,{x:f.x,y,z:f.z})){ba=a;best={x:v.x/k,y:v.y/k,z:v.z/k}}}
    this.lock=!!best;return best||d}
  mouth(){const B=this.boss;return{k:'mouth',x:B.x-Math.sin(B.yaw)*1.7,y:B.y-.25,z:B.z-Math.cos(B.yaw)*1.7,r:.6}}
  fire(d,spread=0){const m=this.me,a=spread?Math.cos(spread):1,b=spread?Math.sin(spread):0,x=d.x*a+d.z*b,z=d.z*a-d.x*b;this.shots.push({x:m.x+x*.3,y:this.eye-.08,z:m.z+z*.3,vx:x*FPS.seed,vy:d.y*FPS.seed+.6,vz:z*FPS.seed,l:.9,d:this.p.dmg})}
  sing(){if(this.song>0||this.end||this.over)return false;const S0=FPS.song,m=this.me;this.song=S0.cool;this.ev.push(['song']);this.balls=[];for(const f of this.foes){const l=Math.hypot(f.x-m.x,f.y-m.y,f.z-m.z);if(l<S0.r){f.x+=(f.x-m.x)/l*1.6;f.z+=(f.z-m.z)/l*1.6;f.st=0;f.c=0;this.hitFoe(f,S0.dmg,f)}}const B=this.boss;if(B&&Math.hypot(B.x-m.x,B.z-m.z)<S0.r+1)this.hitBoss(S0.dmg*2,B,false);return true}
  hitBoss(d,p,weak){const B=this.boss;if(B.hp<=0||B.st==='in')return;B.hp-=d;B.hit=.09;this.ev.push(['tick',p.x,p.y,p.z,weak]);if(B.hp<=0){B.hp=0;this.win=true;this.end=3.4;this.balls=[];this.score+=5000+this.me.hp*800+Math.max(0,Math.round(240-this.t))*20;for(const f of this.foes)if(!f.dead){f.dead=true;this.ev.push(['pop',f.k,f.x,f.y,f.z])}this.ev.push(['win'])}}
  step(dt){const n=Math.max(1,Math.ceil(dt*60));for(let i=0;i<n;i++)this.sub(dt/n)}
  sub(dt){if(this.over)return;const m=this.me,p=this.p,F=FPS;this.t+=dt;m.inv-=dt;this.song=Math.max(0,this.song-dt);this.power=Math.max(0,this.power-dt);
    if(this.end>0){this.end-=dt;if(this.end<=0){this.over=true;this.ev.push(['end'])}}
    // --- 歩く、羽ばたく
    let kx=this.key.x,kz=this.key.z;const l=Math.hypot(kx,kz);if(l>1){kx/=l;kz/=l}if(this.end&&!this.win)kx=kz=0;const s=Math.sin(m.yaw),c=Math.cos(m.yaw),wx=(kx*c+kz*-s)*p.run,wz=(-kx*s+kz*-c)*p.run,k=1-Math.exp(-(m.air?5:12)*dt);m.vx+=(wx-m.vx)*k;m.vz+=(wz-m.vz)*k;
    const B=this.boss;if(B?.st==='suck'&&B.c>.7&&B.hp>0){const q=this.mouth(),dx=q.x-m.x,dz=q.z-m.z,d=Math.hypot(dx,dz)||1,f=(this.deep?3.4:2.6)*clamp(1.5-d/13,.3,1);m.x+=dx/d*f*dt;m.z+=dz/d*f*dt}
    if(this.key.up&&m.wing>0&&!this.end){m.vy=Math.min(F.rise,Math.max(m.vy,-1)+34*dt);m.wing-=dt;m.fly=true}else{m.vy-=F.grav*dt;if(this.key.up&&m.vy<-F.glide)m.vy=-F.glide;m.fly=this.key.up}
    m.x+=m.vx*dt;m.z+=m.vz*dt;this.push(m,F.r);const g=this.ground(m.x,m.z,F.r*.6);m.y=Math.min(m.y+m.vy*dt,5.2);const was=m.air;m.air=true;
    if(m.y<=g){m.y=g;m.air=false;if(was&&m.vy<-3)this.ev.push(['land']);m.vy=0;m.wing=Math.min(F.wing,m.wing+dt*3);for(const q of this.soft)if(g===0&&Math.hypot(q.x-m.x,q.z-m.z)<.85){m.vy=8.6;m.air=true;q.sq=1;m.wing=F.wing;this.ev.push(['bounce'])}}
    for(const q of this.soft)q.sq=Math.max(0,q.sq-dt*3);if(!m.air)m.step+=Math.hypot(m.vx,m.vz)*dt;
    // --- 撃つ、ほおばる
    this.cd-=dt;if(this.load>0){this.load-=dt;if(this.load<=0){this.ammo=p.mouth;this.ev.push(['full'])}}
    else if(this.key.fire&&!this.end&&this.ammo>0){this.idle=0;if(this.cd<=0){this.cd=1/p.rate;const d=this.aim();this.fire(d);if(this.power>0){this.fire(d,.07);this.fire(d,-.07)}else this.ammo--;this.shotN++;this.ev.push(['shot']);if(this.ammo<=0){this.load=F.load;this.ev.push(['load'])}}}
    else{this.idle+=dt;if(this.idle>1.2&&this.ammo<p.mouth){this.load=F.load*.7;this.ev.push(['load']);this.idle=0}}
    // --- 相手の登場
    if(!this.end&&!B){this.rest-=dt;if(this.rest<=0&&!this.queue.length&&!this.foes.length){
        if(this.wave<F.waves.length){const w=F.waves[this.wave++];for(const [k,n] of w)for(let i=0;i<Math.round(n*this.D.n);i++)this.queue.push(k);this.queue=this.queue.map(v=>[this.rnd(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);this.gap=0;this.ev.push(['wave',this.wave])}
        else{this.boss={x:0,y:7,z:-7,yaw:Math.PI,hp:this.D.boss,max:this.D.boss,st:'in',c:0,n:0,hit:0,add:6,vx:0,vz:0};this.ev.push(['boss'])}}
      if(this.queue.length&&(this.gap-=dt)<=0){this.gap=.55;const k=this.queue.findIndex(q=>this.foes.filter(f=>f.k===q).length<F.max[q]);if(k>=0){const [x,z]=this.spot(),q=this.queue.splice(k,1)[0];this.add(q,x,z,q==='crow'?4.5:q==='peg'?2:.5)}this.rest=2.6;this.live=true}
      if(this.live&&!this.queue.length&&!this.foes.length){this.live=false;this.rest=3;this.score+=300;this.ev.push(['clear',this.wave]);const [x,z]=[clamp(m.x+(m.x>0?-3:3),-11,11),clamp(m.z+(m.z>0?-2.5:2.5),-9,9)],y=this.ground(x,z,.3)+.5;this.drop(m.hp<m.max?'water':'seed',x,y,z);if(this.wave===2||this.wave===4)this.drop('ear',x+.9,y,z+.4);if(this.wave===3||this.wave===5)this.drop('leaf',x-.9,y,z+.4)}}
    this.foesStep(dt);if(B)this.bossStep(dt);
    // --- 種
    for(const q of this.shots){const n=3;for(let i=0;i<n&&!q.gone;i++){q.x+=q.vx*dt/n;q.y+=q.vy*dt/n;q.z+=q.vz*dt/n;
        for(const f of this.foes){if(f.dead)continue;const fy=f.y+(f.k==='robo'?.15:0);if(Math.hypot(f.x-q.x,(f.k==='robo'?1.7:1)*(fy-q.y),f.z-q.z)<f.r+.1){const top=f.k==='robo'&&q.y>f.y+.24;this.hitFoe(f,q.d*(f.k==='robo'?top?1.6:.45:1),q,top);if(f.k==='robo'&&!top)this.ev.push(['ting']);q.gone=true;if(!q.pal)this.hitN++;break}}
        if(!q.gone&&B&&B.hp>0){const w=this.mouth();if(Math.hypot(w.x-q.x,w.y-q.y,w.z-q.z)<w.r+.1){const o=B.st==='suck';this.hitBoss(q.d*(o?2:.7),q,o);q.gone=true;this.hitN++}else if(Math.hypot(B.x-q.x,(B.y-q.y)*1.1,B.z-q.z)<1.35){this.hitBoss(q.d,q,false);q.gone=true;this.hitN++}}
        if(!q.gone&&this.inside(q.x,q.y,q.z)){q.gone=true;this.ev.push(['tap',q.x,Math.max(q.y,.03),q.z])}}
      if((q.l-=dt)<=0)q.gone=true}
    // --- 相手の弾
    for(const q of this.balls){q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.l-=dt;if(q.l<=0||this.inside(q.x,q.y,q.z))q.gone=true;else if(Math.hypot(q.x-m.x,q.y-m.y-.4,q.z-m.z)<.45){q.gone=true;this.hurt('ball',{x:q.x-q.vx,z:q.z-q.vz})}}
    // --- 拾う。相棒も拾ってくる
    for(const q of this.items){q.t+=dt;const y=this.ground(q.x,q.z)+.42;q.y+=(y-q.y)*(1-Math.exp(-4*dt));const dx=m.x-q.x,dy=m.y+.4-q.y,dz=m.z-q.z,l=Math.hypot(dx,dy,dz);if(l<2.4||q.t>5){const v=(q.t>5?5:7)*dt/l;q.x+=dx*v;q.y+=dy*v;q.z+=dz*v}
      if(l<.6){q.gone=true;if(q.k==='seed'){this.score+=50;this.ammo=p.mouth;this.load=0}if(q.k==='water')m.hp=Math.min(m.max,m.hp+2);if(q.k==='ear')this.power=F.power;if(q.k==='leaf')this.leaf=2;this.ev.push(['item',q.k])}}
    // --- 相棒
    const P=this.pal,a=m.yaw+.66,k2=1-Math.exp(-3.2*dt);P.x+=(m.x-Math.sin(a)*2.9-P.x)*k2;P.z+=(m.z-Math.cos(a)*2.9-P.z)*k2;P.y+=(Math.max(m.y+.75,this.ground(P.x,P.z)+.4)+Math.sin(this.t*2)*.08-P.y)*k2;P.cd-=dt;
    if(P.cd<=0&&!this.end){const t=[...this.foes].filter(f=>Math.hypot(f.x-P.x,f.z-P.z)<9&&this.clear(P,{x:f.x,y:f.y+.2,z:f.z})).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];P.cd=t?1.05:.3;if(t){const dx=t.x-P.x,dy=t.y+.15-P.y,dz=t.z-P.z,l=Math.hypot(dx,dy,dz);P.yaw=Math.atan2(-dx,-dz);this.shots.push({x:P.x,y:P.y,z:P.z,vx:dx/l*22,vy:dy/l*22,vz:dz/l*22,l:.7,d:p.pal,pal:true});this.ev.push(['palshot'])}else P.yaw=m.yaw}
    for(const k of ['shots','balls','items'])this[k]=this[k].filter(q=>!q.gone);this.foes=this.foes.filter(f=>!f.dead)}
  shoot(x,y,z,yaw,pitch,v=1){const c=Math.cos(pitch),s=this.D.ball*v;this.balls.push({x,y,z,vx:-Math.sin(yaw)*c*s,vy:Math.sin(pitch)*s,vz:-Math.cos(yaw)*c*s,l:3.4})}
  foesStep(dt){const m=this.me,D=this.D;
    for(const f of this.foes){f.t+=dt;f.hit-=dt;const dx=m.x-f.x,dz=m.z-f.z,d=Math.hypot(dx,dz)||1,ox=f.x,oz=f.z,ux=dx/d,uz=dz/d;f.yaw=Math.atan2(-dx,-dz);
      if(f.t<.7){f.y+=0;continue}                                                       // 現れてすぐは動かない
      if(f.k==='dust'){const w=Math.sin(f.t*1.7+f.ph)*.7,v=2.35*(this.deep?1.2:1);f.x+=(ux-uz*w)*v*dt;f.z+=(uz+ux*w)*v*dt;const y=this.ground(f.x,f.z,.35)+.45+Math.abs(Math.sin(f.t*4+f.ph))*.28,ty=d<2.2?Math.max(y,m.y+.35):y;f.y+=(ty-f.y)*(1-Math.exp(-6*dt));if(Math.hypot(dx,m.y+.35-f.y,dz)<.72&&!this.end){this.hurt('dust',f);this.hitFoe(f,99,f)}}
      if(f.k==='peg'){const w=d>7.5?1:d<4.5?-1:0;f.x+=(ux*w*2.2-uz*f.side*1.5)*dt;f.z+=(uz*w*2.2+ux*f.side*1.5)*dt;const y=Math.max(this.ground(f.x,f.z,.5)+.8,m.y+1.1+Math.sin(f.t*1.6+f.ph)*.5);f.y+=(y-f.y)*(1-Math.exp(-2.5*dt));if(this.rnd()<dt*.25)f.side*=-1;f.cd-=dt*D.fire;f.open=clamp(1-Math.abs(f.cd-.15)/.35);
        if(f.cd<.55&&!f.warned){f.warned=true;this.ev.push(['warn'])}if(f.cd<=0){f.cd=2.5;f.warned=false;if(this.clear(f,{x:m.x,y:m.y+.4,z:m.z})){const p=Math.atan2(m.y+.4-f.y,d);this.shoot(f.x,f.y,f.z,f.yaw,p);if(this.deep)for(const s of [-.2,.2])this.shoot(f.x,f.y,f.z,f.yaw+s,p,.95);this.ev.push(['clack'])}}}
      if(f.k==='crow'){f.c+=dt;if(f.st===0){const a=f.ph+f.t*.55*f.side,tx=m.x+Math.cos(a)*6.5,tz=m.z+Math.sin(a)*6.5,qx=tx-f.x,qz=tz-f.z,l=Math.hypot(qx,qz)||1,v=Math.min(4.6,l*2);f.x+=qx/l*v*dt;f.z+=qz/l*v*dt;f.y+=(4.3+Math.sin(f.t)*.3-f.y)*(1-Math.exp(-2*dt));f.yaw=Math.atan2(-qx,-qz);if(f.c>3.4/D.fire){f.st=1;f.c=0;this.ev.push(['caw'])}}
        else if(f.st===1){if(f.c>.7){f.st=2;f.c=0;const l=Math.hypot(dx,m.y+.4-f.y,dz)||1,v=8.5+this.deep*1.5;f.vv=[dx/l*v,(m.y+.4-f.y)/l*v,dz/l*v]}}
        else{f.x+=f.vv[0]*dt;f.y+=f.vv[1]*dt;f.z+=f.vv[2]*dt;f.yaw=Math.atan2(-f.vv[0],-f.vv[2]);const g=this.ground(f.x,f.z,.3)+.35;if(f.y<g){f.y=g;f.vv[1]=Math.abs(f.vv[1])*.4}if(f.c>.9)f.vv[1]+=14*dt;if(f.c>1.7){f.st=0;f.c=0;f.ph=Math.atan2(f.z-m.z,f.x-m.x)-f.t*.55*f.side}if(Math.hypot(m.x-f.x,m.y+.35-f.y,m.z-f.z)<.8)this.hurt('crow',f)}}
      if(f.k==='robo'){f.c+=dt;const see=d<8&&m.y<1&&this.clear({x:f.x,y:.3,z:f.z},{x:m.x,y:.35,z:m.z});f.see=f.st>0;
        if(f.st===0){f.head??=f.yaw;let da=Math.atan2(Math.sin(f.yaw-f.head),Math.cos(f.yaw-f.head));f.head+=clamp(da,-2*dt,2*dt)+(f.bump?1.4*f.side*.5:0);const v=1.5;f.x-=Math.sin(f.head)*v*dt;f.z-=Math.cos(f.head)*v*dt;if(see&&f.c>1.6&&Math.abs(da)<.35){f.st=1;f.c=0;this.ev.push(['rev'])}}
        else if(f.st===1){f.head=f.yaw;if(f.c>.6){f.st=2;f.c=0}}
        else{const v=6+this.deep;f.x-=Math.sin(f.head)*v*dt;f.z-=Math.cos(f.head)*v*dt;if(f.c>1.15||f.bump){f.st=0;f.c=0}}
        f.yaw=f.head;f.y=0;if(m.y<.42&&Math.hypot(m.x-f.x,m.z-f.z)<1)this.hurt('robo',f)}
      f.bump=0;const [X,Z]=FPS.size;if(f.k==='robo'){this.push(f,.7);if(Math.abs(f.x)>X-.75||Math.abs(f.z)>Z-.75)f.bump=1}else{f.x=clamp(f.x,-X-1,X+1);f.z=clamp(f.z,-Z-1,Z+1)}
      if(f.k==='dust')for(const g of this.foes)if(g!==f&&g.k==='dust'){const x=f.x-g.x,z=f.z-g.z,l=Math.hypot(x,z);if(l>0&&l<.8){f.x+=x/l*dt;f.z+=z/l*dt}}
      f.vx=(f.x-ox)/dt;f.vz=(f.z-oz)/dt}}
  // 掃除機: 弾を広げて撃つ → 吸い込む（口が弱点） → 突進、を繰り返す
  bossStep(dt){const B=this.boss,m=this.me,D=this.D;B.c+=dt;B.hit-=dt;if(B.hp<=0){B.y=Math.max(.9,B.y-dt*1.4);return}
    const dx=m.x-B.x,dz=m.z-B.z,d=Math.hypot(dx,dz)||1,want=Math.atan2(-dx,-dz),half=B.hp<B.max/2,ox=B.x,oz=B.z,turn=v=>{const a=Math.atan2(Math.sin(want-B.yaw),Math.cos(want-B.yaw));B.yaw+=clamp(a,-v*dt,v*dt)},go=s=>{B.st=s;B.c=0;B.n=0;this.ev.push(['turn',s])},float=()=>{B.y+=(this.ground(B.x,B.z,1.1)+1.35+Math.sin(this.t*1.4)*.12-B.y)*(1-Math.exp(-3*dt))};
    if(B.st==='in'){B.y+=(3.2-B.y)*(1-Math.exp(-1.6*dt));turn(3);if(B.c>2.4)go('fan')}
    else if(B.st==='fan'){float();turn(1.6);const v=d>8?1.8:d<5?-1.4:0;B.x+=(dx/d*v-dz/d*.9)*dt;B.z+=(dz/d*v+dx/d*.9)*dt;
      if(B.c>.9+B.n*(1.1/Math.sqrt(D.fire))){const q=this.mouth(),n=(half?7:5)+this.deep*2,p=Math.atan2(m.y+.4-q.y,Math.max(1,d-1.7));for(let i=0;i<n;i++)this.shoot(q.x,q.y,q.z,B.yaw+(i-(n-1)/2)*.2+(B.n%2?.1:0),p+(B.n%3===2?.12:0));this.ev.push(['blow']);if(++B.n>=(half?4:3))go('suck')}}
    else if(B.st==='suck'){float();turn(.9);const q=this.mouth();if(Math.hypot(q.x-m.x,q.y-m.y-.4,q.z-m.z)<1)this.hurt('boss',B);if(B.c>4.6)go('dash')}
    else{float();if(B.c<1.1)turn(2.4);else{const v=9;B.x-=Math.sin(B.yaw)*v*dt;B.z-=Math.cos(B.yaw)*v*dt;if(B.c>2.1)go('fan')}}
    const [X,Z]=FPS.size;B.x=clamp(B.x,-X+1,X-1);B.z=clamp(B.z,-Z+1,Z-1);if(Math.hypot(B.x-m.x,B.y-m.y-.4,B.z-m.z)<1.5)this.hurt('boss',B);B.vx=(B.x-ox)/dt;B.vz=(B.z-oz)/dt;
    if(B.st!=='in'&&(B.add-=dt)<=0&&this.foes.length<4){B.add=half?5.5:8;const [x,z]=this.spot();this.add('dust',x,z,.5)}}
}
