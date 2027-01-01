/* 「ハイ&ロー」の規則。次の札が強いか弱いかを当て、5枚つづけて当てると終わり。そのあと賞金を「ダブルダウン」で倍にできる。見た目は high-view.js
   札は 0〜51 の番号で、suit=絵柄、rank=強さ（0が2、12がA）。2がいちばん弱く、Aがいちばん強い。
   コインは賭けたときに引き、手もとの賞金は S.high.keep に保存しておく。途中で画面を閉じても、次に開いたときに keep がコインへ戻る（game.js の clean） */
const HIGH={
  // 何枚当てたら賭け金の何倍か。確率どおりの値（1÷そこまで続けて当たる確率）で、当たりやすいほうを選ぶと 76.9、56.8、42.0、31.0、22.9%。
  pay:[1.3,1.8,2.4,3.2,4.4],    // 数を足せば枚数も増える。変えたら tools/high-sim.js で払い戻しの割合を確かめる
  dbl:5,                        // ダブルダウンを続けられる回数
  picks:5,                      // ダブルダウンで伏せて配る、選べる札の枚数
  min:10};
const rankOf=c=>c%13,suitOf=c=>Math.floor(c/13),RANK=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
function newDeck(r=Math.random){const d=Array.from({length:52},(_,i)=>i);for(let i=51;i>0;i--){const j=Math.floor(r()*(i+1));[d[i],d[j]]=[d[j],d[i]]}return d}
const prizeOf=(n,i)=>Math.min(COIN.max,Math.floor(n*HIGH.pay[i]+1e-6));   // 賭け金 n で i+1 枚当てたときの賞金
class HighRule{
  constructor(n,r=Math.random){this.n=n;this.r=r;this.deck=newDeck(r);this.now=this.deck.pop();this.hit=0;this.prize=0;this.end=false;this.won=0;this.hold()}
  // 途中で閉じたときに戻る枚数。1枚も当てていないうちと、ダブルダウンの親を見たあとは、代わりに1枚選んだことにして決める（不利な札を見てから閉じる抜け道を防ぐ）
  hold(){if(this.hit){this.keep=this.prize;return}const a=rankOf(this.now),b=rankOf(this.deck[this.deck.length-1]);this.keep=a===b?this.n:(b>a)===(a<6)?prizeOf(this.n,0):0}
  // up=true なら「ハイ」。同じ強さは引き分けで、賞金はそのまま引き直す
  guess(up){const c=this.deck.pop(),d=rankOf(c)-rankOf(this.now);if(!d){this.now=c;this.hold();return{c,res:'tie'}}
    if(d>0!==up){this.end=true;this.prize=this.keep=0;return{c,res:'lose'}}
    this.now=c;this.prize=prizeOf(this.n,this.hit++);this.keep=this.prize;return{c,res:'win'}}
  get full(){return this.hit===HIGH.pay.length}
  get canDouble(){return this.full&&!this.end&&this.won<HIGH.dbl&&this.prize>0}
  // ダブルダウン。毎回52枚から、親の表向き1枚と、伏せた picks 枚を配る
  deal(){const d=newDeck(this.r);this.boss=d.pop();this.down=d.slice(-HIGH.picks);this.keep=this.judge(this.down[0]).p;return this}
  judge(c){const d=rankOf(c)-rankOf(this.boss);return d>0?{res:'win',p:Math.min(COIN.max,this.prize*2)}:d<0?{res:'lose',p:0}:{res:'tie',p:this.prize}}
  pick(i){const c=this.down[i],{res,p}=this.judge(c);this.prize=this.keep=p;if(res==='win')this.won++;if(res==='lose')this.end=true;return{c,res}}
}
