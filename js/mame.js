/* ミニゲーム「豆キャッチ」の規則。画面とも音とも切り離してあり、単独で試せる（見た目は mame-view.js、確かめ方は tools/mame-sim.js）
   3色の豆が、曲の拍に合わせて左、真ん中、右へ飛んでくる。届いた瞬間に、同じ色のボタンを押して受け止める。
   時間はすべて秒。曲の頭を0とし、view が音の時計に合わせて step(今の時刻) を呼ぶ。 */
const MAME={
  just:.055, ok:.13, stone:.09,          // 「ぴったり」「よし」とみなすずれ。小石は、この幅で押すとぶつかる
  fly:2, flyMin:.72,                     // 豆は何拍前に投げられるか。速い曲でも、この秒数は飛ぶ
  pt:{just:100,ok:60,gold:3}, chain:10, max:4,   // 点、金の豆の倍率、倍率が上がる連続数、倍率の上限
  star:[.6,.85,.97], lives:5, waste:.25, // waste=から振り1回を、落とした豆何粒分と数えるか（連打では勝てないようにする）。 星1、2、3に必要な、受け止めた割合（1つめがクリア）。「おかわり」で落とせる数
  lag:.07,                               // 端末の遅れを自動で補う幅の上限
  bean:[{name:'小豆',c:'#d3253a'},{name:'えんどう豆',c:'#4f9a34'},{name:'大豆',c:'#eeb31f'}],
  /* 譜面。1つの文字列が1小節で、1文字が8分音符1つ。1=左 2=真ん中 3=右、A B C=同じ場所の金の豆、a b c=同じ場所の小石、.=休み */
  stage:[
    {name:'朝のひとつぶ',look:'morning',song:'mame0',bpm:100,bars:['1...3...','2...2...','1...3...','2.......','1...2...','3...2...','1.2.3...','2.......','1...1...','3...3...','1.2.3...','3.2.1...','1.1.3.3.','2...2...','1.3.1.3.','2...B...','1.2.3.2.','1.2.3.2.','3.2.1.2.','B.......']},
    {name:'昼のはずみ',look:'noon',song:'mame1',bpm:124,bars:['1.2.3.2.','1.1.2...','3.2.1.2.','3.3.2...','1..2..3.','2...a...','3..2..1.','2...c...','1.23..2.','1.b.3...','3.21..2.','3.b.1...','1.1.23..','2.2.31..','1.3.1.3.','2...B...','12..32..','1.2.3.a.','32..12..','3.2.1.c.','1..3..1.','3..1..3.','1.2.3.2.','123...B.']},
    {name:'夜のまめまき',look:'night',song:'mame2',bpm:146,bars:['1.23..21','3.2.1...','3.21..23','1.2.3...','12.32.1.','3.b.1.b.','32.12.3.','1.b.3.b.','1.3.1.23','2.a.2.c.','3.1.3.21','2.c.2.a.','123.321.','1.1.3.3.','321.123.','2.2.B...','11.22.3.','a.2.c.2.','33.22.1.','c.2.a.2.','1.2.3123','2...2...','3.2.1321','2...2...','12.23.31','2.b.13..','1.321.2.','3.123.2.','12321232','1...B...']},
    {name:'おかわり',look:'morning',song:'mame1',bpm:100,bars:null,up:3,top:196}]      // 終わりなし。1小節ごとに up ずつ速くなる
};
class MameRule{
  constructor(o){Object.assign(this,{n:0,who:'silver',lives:MAME.lives,rnd:Math.random},o);this.L=MAME.stage[this.n];this.now=0;this.bars=[];this.items=[];this.ev=[];this.id=0;
    this.score=this.chain=this.best=this.got=this.just=this.miss=this.bonk=this.total=this.waste=this.tire=0;this.hp=this.lives;this.lag=0;this.end=0;this.over=false;this.fill(0)}
  get endless(){return!this.L.bars}
  get mult(){return Math.min(MAME.max,1+Math.floor(this.chain/MAME.chain))}
  get rate(){return this.total?Math.max(0,this.got-this.bonk-this.waste*MAME.waste)/this.total:0}
  get stars(){return MAME.star.filter(s=>this.rate>=s).length}
  // 曲全体の長さに対する進み
  get k(){return this.endless?0:Math.min(1,this.now/this.len)}
  get len(){return(this.L.bars.length+1)*240/this.L.bpm}
  // 小節を、先の分まで用意する。最初の1小節は合図だけ
  fill(t){const L=this.L;for(;;){const i=this.bars.length,p=this.bars[i-1],t0=p?p.t0+p.st*8:0;if(t0>t+5||L.bars&&i>L.bars.length)return;
      const bpm=L.bars?L.bpm:Math.min(L.top,L.bpm+L.up*Math.max(0,i-1)),st=30/bpm,s=!i?'........':L.bars?L.bars[i-1]:this.make(i);this.bars.push({i,t0,st,bpm,s});
      [...s].forEach((c,k)=>{if(c==='.')return;const lane='123'.includes(c)?'123'.indexOf(c):'ABC'.includes(c)?'ABC'.indexOf(c):'abc'.indexOf(c),t=t0+k*st;this.items.push({id:++this.id,lane,t,from:t-Math.max(MAME.flyMin,st*2*MAME.fly),kind:'ABC'.includes(c)?'gold':'abc'.includes(c)?'stone':'bean',st:'wait'})})}}
  // 「おかわり」の小節。進むほど、難しいステージの譜面から選ぶ。左右は半分の確率で入れ替える
  make(i){const k=Math.min(1,i/26),a=this.rnd(),n=a<k*k?2:a<k*1.6?1:0,B=MAME.stage[n].bars,s=B[this.rnd()*B.length|0],M={1:3,3:1,A:'C',C:'A',a:'c',c:'a'};return this.rnd()<.5?s:[...s].map(c=>M[c]??c).join('')}
  // ボタンを押した。at=押した時刻
  press(lane,at=this.now){if(this.end)return null;const t=at-this.lag;let b=null,bd=MAME.ok;
    for(const i of this.items){if(i.lane!==lane||i.st!=='fly'&&i.st!=='wait')continue;const d=Math.abs(t-i.t);if(d<=(i.kind==='stone'?MAME.stone:MAME.ok)&&(!b||d<bd)){b=i;bd=d}}
    if(!b){this.ev.push(['air',lane]);this.waste++;if(++this.tire>=10){this.tire=0;this.hurt()}if(this.who==='silver')this.snap();return null}
    if(b.kind==='stone'){b.st='hit';b.at=this.now;this.bonk++;this.snap();this.ev.push(['bonk',b]);this.hurt();return b}
    const d=t-b.t,just=bd<=MAME.just;b.st='hit';b.at=this.now;b.just=just;this.lag=Math.max(-MAME.lag,Math.min(MAME.lag,this.lag+d*.08));
    this.total++;this.got++;this.tire=Math.max(0,this.tire-.3);if(just)this.just++;const was=this.mult;this.chain++;this.best=Math.max(this.best,this.chain);
    const v=Math.round((just?MAME.pt.just*(this.who==='silver'?1.2:1):MAME.pt.ok)*(b.kind==='gold'?MAME.pt.gold:1)*this.mult);this.score+=v;this.ev.push(['hit',b,just,v,d]);if(this.mult>was)this.ev.push(['mult',this.mult]);return b}
  snap(){if(this.chain>=5)this.ev.push(['snap',this.chain]);this.chain=0}
  hurt(){if(this.endless&&--this.hp<=0&&!this.end){this.end=this.now+1.8;this.ev.push(['out'])}}
  step(now){const dt=now-this.now;if(dt<=0)return;this.now=now;this.fill(now);
    for(const i of this.items){if(i.st==='wait'&&now>=i.from){i.st='fly';this.ev.push(['throw',i])}
      if(i.st==='fly'&&now-this.lag>i.t+MAME.ok){i.st='fall';i.at=now;if(i.kind!=='stone'&&!this.end){this.total++;this.miss++;this.snap();this.ev.push(['miss',i]);this.hurt()}}}
    this.items=this.items.filter(i=>!(i.st==='hit'&&now>i.at+.4||i.st==='fall'&&now>i.at+1));
    if(!this.endless&&!this.end&&now>this.len+.2){this.win=this.stars>0;this.end=now+2.2;this.ev.push([this.win?'win':'lose'])}
    if(this.end&&now>=this.end&&!this.over){this.over=true;this.ev.push(['end'])}}
}
