/* 「文鳥レース」の規則。6羽が走り、着順でコインを払い戻す。見た目は race-view.js
   着順は、出走の時点で乱数の種から最後まで計算して決まる（raceEnd）。画面のレースは、同じ種で同じ計算をくり返して見せているだけ。
   コインはゲームの中だけのもので、お世話で稼ぐ（枚数は COIN） */
const RACE={
  v:4.1, dt:.05,                                      // 基本の速さ（1秒あたり）、計算の刻み（秒）
  courses:[{name:'短距離',d:48},{name:'中距離',d:66},{name:'長距離',d:88}],
  back:.92, max:50, trial:500,                         // 払い戻しの割合、倍率の上限、倍率を決める模擬レースの回数
  day:.017, wave:.05,                                 // その日の出来の幅、走っている間の速さのゆれ
  cond:.0095, seen:.75,                                // 調子1段分の速さと、そのうち倍率に織り込む割合（残りは様子を見て見抜ける分）
  min:10, chips:[10,50,100]};
// お世話で稼げるコイン。little は、おなかがいっぱいなどで断られたとき
const COIN={start:100,eat:15,bath:20,hand:30,stroke:10,clean:10,mess:2,little:5,max:999999};
/* 出走する6羽。ab=地力 st=長い距離の得意さ late=後半型(1)〜前半型(-1) whim=道草の多さ hop=小枝を跳ぶ上手さ quick=スタートの速さ */
const RUNNERS=[
  {k:'silver',ab:.0034,st:0,late:-.7,whim:.2,hop:.93,quick:1,about:'スタートが得意'},
  {k:'gray',ab:.0115,st:.9,late:.5,whim:.08,hop:.97,quick:.3,about:'長い距離が得意'},
  {k:'sakura',name:'さくら',ab:.0089,st:.1,late:0,whim:.1,hop:.96,quick:.6,about:'いつも安定'},
  {k:'white',name:'しらたま',ab:-.0026,st:-.9,late:-1,whim:.12,hop:.95,quick:.9,about:'短い距離が得意'},
  {k:'cinnamon',name:'きなこ',ab:.0207,st:.2,late:1,whim:.14,hop:.93,quick:.1,about:'最後に追い上げる'},
  {k:'cream',name:'ぷりん',ab:.022,st:0,late:.2,whim:.75,hop:.86,quick:.5,about:'速いが気まぐれ'}];
const CONDS=['ねむそう','よそ見','ふつう','うずうず','目がきらり'];     // 調子 -2〜2 の様子
const rngOf=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const twigsOf=d=>[.26,.5,.76].map(q=>q*d);
class RaceRule{
  // cond[i] は RUNNERS と同じ並びの調子
  constructor(seed,d,cond){const r=this.r=rngOf(seed),g=()=>r()+r()+r()+r()-2;this.d=d;this.t=0;this.ev=[];this.done=0;this.lead=-1;this.tw=twigsOf(d);
    this.b=RUNNERS.map((q,i)=>{const lng=(d-68)/20;
      return{i,q,x:0,px:0,v:0,n:0,wait:0,st:'run',end:0,rank:0,spurt:false,
        form:1+q.ab+g()*RACE.day*1.2+cond[i]*RACE.cond+q.st*lng*.008,
        snack:r()<q.whim*.8?(.2+r()*.55)*d:0,snackT:.55+r()*.75,trip:this.tw.map(()=>r()>q.hop)}})}
  step(){const D=this.d,dt=RACE.dt,r=this.r;this.t+=dt;
    for(const b of this.b){const q=b.q,p=b.x/D;b.px=b.x;b.n+=(-b.n*.7+(r()-.5)*RACE.wave*6)*dt;
      if(b.wait>0){b.wait-=dt;if(b.wait<=0)b.st='run'}
      let f=1+q.late*(p<.6?-.032:-.032+.105*(p-.6)/.4*1.35);
      if(b.end)f=.75;
      const to=b.st==='snack'?0:b.st==='trip'?RACE.v*.35:RACE.v*b.form*f*(1+b.n);
      b.v+=(to-b.v)*Math.min(1,dt*(b.x<3?1.6+q.quick*.8:b.st==='snack'?9:4));b.x+=b.v*dt;
      if(b.end)continue;
      if(b.snack&&b.x>=b.snack){b.snack=0;b.st='snack';b.wait=b.snackT;this.ev.push(['snack',b.i])}
      this.tw.forEach((w,j)=>{if(b.px<w&&b.x>=w&&b.trip[j]){b.st='trip';b.wait=.5;this.ev.push(['trip',b.i])}});
      if(!b.spurt&&p>.72){b.spurt=true;if(q.late>.4)this.ev.push(['spurt',b.i])}
      if(b.x>=D){b.end=this.t-dt*(b.x-D)/(b.x-b.px);this.done++}}
    if(this.quiet)return;
    const L=this.order()[0];if(L.i!==this.lead&&!this.done&&this.t>1.5){if(this.lead>=0)this.ev.push(['lead',L.i]);this.lead=L.i}}
  order(){return[...this.b].sort((a,b)=>(a.end||1e9)-(b.end||1e9)||b.x-a.x)}
}
// 最後まで走らせて、着順（RUNNERS の番号）とタイムを返す
function raceEnd(seed,d,cond){const u=new RaceRule(seed,d,cond);u.quiet=true;while(u.done<u.b.length&&u.t<90)u.step();const o=u.order();return{rank:o.map(b=>b.i),time:o.map(b=>b.end)}}
const odd=p=>Math.max(1.1,Math.min(RACE.max,Math.floor(RACE.back/Math.max(p,.001)*10)/10));
// 模擬レースをくり返して、1着と3着までの倍率を決める
function raceOdds(seed,d,cond,n=RACE.trial){const seen=cond.map(c=>c*RACE.seen),w=cond.map(()=>0),pl=cond.map(()=>0),r=rngOf(seed);for(let k=0;k<n;k++){const {rank}=raceEnd(r()*4294967296|0,d,seen);w[rank[0]]++;for(let j=0;j<3;j++)pl[rank[j]]++}
  return{win:w.map(q=>odd((q+1)/(n+6))),place:pl.map(q=>odd((q+3)/(n+6)))}}
// 次のレースを用意する。care は2羽の世話の行き届き具合（おなかときぶんの平均）
function raceCard(care={},rnd0=Math.random){const course=Math.floor(rnd0()*3),d=RACE.courses[course].d;
  const cond=RUNNERS.map(q=>{let c=[-2,-1,-1,0,0,0,1,1,2][Math.floor(rnd0()*9)];const v=care[q.k];if(v>=70)c++;if(v<40)c--;return Math.max(-2,Math.min(2,c))});
  const lane=RUNNERS.map((_,i)=>i);for(let i=5;i>0;i--){const j=Math.floor(rnd0()*(i+1));[lane[i],lane[j]]=[lane[j],lane[i]]}   // lane[枠]=RUNNERS の番号
  return{course,d,cond,lane,seed:rnd0()*4294967296|0,...raceOdds(rnd0()*4294967296|0,d,cond)}}
// 払い戻し。bet={who, kind:'win'|'place', n}
const racePay=(c,bet,rank)=>{const at=rank.indexOf(bet.who);return bet.n&&(bet.kind==='win'?at===0:at<3)?Math.floor(bet.n*c[bet.kind][bet.who]+1e-6):0};
