'use strict';
// ==== 調整する数値 ====
// UP・RUP・FOCUSは、1秒にTAP回の速さで連打し続けたときの1秒あたりの伸び
const C={TAP:6,PAUSE:.4, // PAUSE:最後の連打からカードを使えるまでの秒数
  START:40,UP:40/90,FOCUS:3,FMAX:100,STUDY:90,TOP:80,
  RONIN:45,RUP:10/45,RMAX:3,RWAIT:11, // 浪人編：1年の秒数、伸び/秒、最大何浪まで、発表から次の年までの秒数
  APPLY:30,COUNT:3,SAFE_GAP:1,HAND:3,STEP:2.5,LO:35,HI:72.5};
// 妨害カード。tasks:その数の通知を片づけるまで勉強不可 / talks:正しい返事をその回数するまで半減(sec秒たつと自然に終わる)
// wipe:湯気のマス48個のうち消す数 / quiz:正解する問題数 / close:×を押す回数
const CARDS={
  line:{n:'通知ラッシュ',c:20,tasks:5},
  oya:{n:'親の「勉強しなさい」',c:25,talks:2,sec:12,half:true},
  ramen:{n:'深夜のラーメン',c:20,wipe:42,sec:12,half:true},
  mount:{n:'友達のE判定マウント',c:30,quiz:2},
  oshi:{n:'推しの緊急配信',c:40,close:3,sec:8,half:true},
};
const WATCH=8; // 誘惑に乗って配信を見ている間の、集中力の伸び/秒
const stops=k=>!!(CARDS[k].tasks||CARDS[k].quiz); // 片づけるまで勉強できない妨害か
const SWIPE=70,PRESS=.6; // スワイプと判定する距離(px)、通知の長押しの秒数
// 出願の段階。d:基準との偏差値の差 / p:合格率。PER:各段階に並べる大学の数(段階が少ないときは増やす)
const SLOTS=[{k:'安全校',d:-5,p:.95},{k:'堅実',d:-2.5,p:.8},{k:'実力相応',d:0,p:.6},{k:'挑戦',d:2.5,p:.4},{k:'強気',d:5,p:.25},{k:'記念受験',d:7.5,p:.15}],PER=n=>n>4?2:n>2?4:6;
// CPUの強さ。spd:連打の速さ(1でTAP回/秒) / work:続けて勉強する秒数 / rest:手を止める秒数 / tap:操作の遅さ / atk:手を止めた時に攻撃する確率
const BOTS=[{n:'やさしい',spd:.8,work:4,rest:2.6,tap:1,atk:.45},{n:'ふつう',spd:1,work:5,rest:1.2,tap:.6,atk:.75},{n:'つよい',spd:1.25,work:5.5,rest:.6,tap:.35,atk:1}];
// ==== 判定 ====
const base=v=>Math.floor((v+1e-9)/C.STEP)*C.STEP;
const tier=(v,i)=>Math.max(C.LO,Math.min(C.HI,base(v)+SLOTS[i].d));
// 上限72.5で頭打ちになり、同じ偏差値で合格率だけ低くなる段階は出さない
const slots=v=>SLOTS.map((_,i)=>i).filter(i=>!i||tier(v,i)>tier(v,i-1));
// a,b:{sc:最終偏差値, h:出願先の偏差値, ok:合格か}。0か1で勝者、-1は引き分け
function judge(a,b){const x=a.ok?a.h:0,y=b.ok?b.h:0;if(x!==y)return x>y?0:1;const p=Math.round(a.sc*10),q=Math.round(b.sc*10);return p===q?-1:p>q?0:1}
// 2人とも不合格なら、次の年へ進む(最大RMAX浪)
const again=h=>!!h.res&&!h.res.a[0].ok&&!h.res.a[1].ok&&h.y<C.RMAX;
if(typeof module!=='undefined')module.exports={C,CARDS,SLOTS,base,tier,slots,judge,again};
if(typeof document!=='undefined')(()=>{
const $=i=>document.getElementById(i),now=()=>performance.now(),esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pick=a=>a[Math.floor(Math.random()*a.length)],has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),num=(v,a,b)=>Math.max(a,Math.min(b,+v||0)),str=(v,n)=>String(v??'').slice(0,n);
const VB={line:'0 0 64 64',oya:'0 0 120 130',ramen:'0 0 100 100',mount:'0 0 100 100',oshi:'0 0 100 100'},ico=k=>`<svg viewBox="${VB[k]}" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const keep={get:(s,k)=>{try{return JSON.parse(s.getItem(k))}catch{return null}},set:(s,k,v)=>{try{s.setItem(k,JSON.stringify(v))}catch{}}};
const rid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(v=>v.toString(16).padStart(2,'0')).join('');
const dev=keep.get(localStorage,'jb-dev')||rid();keep.set(localStorage,'jb-dev',dev); // この端末の目印。入り直しても同じ人だと分かるようにする
const NOTE=[['グループ「3年2組」','合格したらどこ行く？'],['友だち','いま何してる？ひま？'],['友だち','ねえ見てこの動画'],['グループ「部活」','写真32枚を追加'],['友だち','勉強してないよね？'],['ゲーム','スタミナ全回復！'],['友だち','通話しよ']];
// [親のことば, 正しい返事, まちがい, まちがい]
const TALK=[['勉強しなさい！','いまやってるところ','あとでやる','うるさいなあ'],['いまスマホ見てたでしょ','英単語を調べてた','見てたけど何か？','あと5分だけ'],['部屋、片づけなさい','勉強が終わったらやるね','これは芸術','代わりにやって'],['まだ起きてるの？','この1問で寝るよ','朝まで遊ぶ','寝てるよ'],['夜食、食べる？','ありがとう、もらう','話しかけないで','3人前で'],['模試、どうだったの？','まちがいを復習してる','なくした','聞かないで'],['となりの子は塾ですって','わたしもがんばる','じゃあ、となりの子になる','へえ、で？']];
const DO={swipe:'横にスワイプ',press:'長押し',tap:'3回タップ'},mix=a=>a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const talk=old=>{const t=pick(TALK.map((_,i)=>i).filter(i=>i!==old));return{t,o:mix([1,2,3])}};
const BRAG=['E判定だけど余裕っしょ','E判定から受かるのがロマン','ノー勉でE判定、逆にすごくない？','E判定ってEXCELLENTのE？'];
const quiz=()=>{const r=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),z=r(0,2),b=z===2?r(3,9):r(13,48),a=z===2?r(12,19):z?b+r(14,45):r(13,48),n=z===2?a*b:z?a-b:a+b;return{x:`${a} ${'＋−×'[z]} ${b}`,n,o:mix([n,n+10,n-(n>12?10:3),n+pick([-2,-1,1,2])]),b:pick(BRAG)}};
const spot=()=>[4+Math.random()*74,14+Math.random()*44]; // ×の位置(%)
function effect(k,id){const c=CARDS[k];if(c.wipe)return{k,id,s:c.sec,m:Array(48).fill(0)};if(c.quiz)return{k,id,left:c.quiz,turn:0,qz:quiz()};if(c.close)return{k,id,s:c.sec,x:c.close,at:spot(),hop:1,w:false};return c.tasks?{k,id,n:c.tasks,list:mix(NOTE).slice(0,c.tasks).map((x,i)=>({x,g:['swipe','press','tap','swipe','press'][i],n:3})).sort(()=>Math.random()-.5)}:{k,id,s:c.sec,left:c.talks,turn:0,...talk(-1)}}

let me=0,room='',tok='',names=['',''],H=null,my=null,op=null,unis=null,meta={},tapAt=-1e9,last=now(),conn=null,peer=null,seen=0,relink=0,guest='',gs='',linkAt=0,tries=0,why='',view='home',revealAt=0,fxNow='',cpu=-1,bot=null; // cpu:CPU戦の強さ(-1なら通信対戦)
// H:試合の進行(部屋を作った側が決め、相手はそれに従う) my:自分の状態 op:相手の状態
const newH=id=>({id,ph:'lobby',t:0,res:null,y:0});
const fresh=()=>({sc:C.START,f:0,hand:Array.from({length:C.HAND},()=>pick(Object.keys(CARDS))),cur:null,inv:0,q:[],atk:[],got:0,ready:false,opt:null,ch:null,log:[],taps:0});
const blank=()=>({sc:C.START,cur:'',q:0,hold:false,w:false,ready:false,ch:null,used:0,log:[],taps:0});
const busy=()=>now()-tapAt<C.PAUSE*1000;
const dur=()=>H.y?C.RONIN:C.STUDY,up=()=>H.y?C.RUP:C.UP;
const live=()=>cpu>=0?!document.hidden:!!conn&&conn.open&&now()-seen<3000;

// ---- 画面 ----
function show(id){view=id;for(const k of['home','lobby','game','apply','show'])$(k).hidden=k!==id;scrollTo(0,0)}
function srcText(){const t=meta.source?`偏差値の出典：${meta.source}（${meta.year}）。`:'';return `${t}このゲームは実際の合否や大学とは関係ありません。`}
function say(t){$('say').textContent=t}
function lobby(){const f=(i,n,r)=>`<div class="seat ${r?'ok':''}"><div class="nm">${esc(n||'？')}</div>${r?'準備完了':i===me?'準備中':live()?'準備中':'まだ来ていない'}</div>`;$('seats').innerHTML=f(me,names[me],my.ready)+f(1-me,names[1-me],op.ready&&live());$('rc').textContent=room;$('inv').hidden=!!me;
  $('rd').disabled=!live()||my.ready||!unis;$('rd').textContent=my.ready?'相手を待っています':'準備完了';if(!unis)$('lmsg').textContent=uniErr||'大学データを読み込み中…';else $('lmsg').textContent=live()?my.ready?'相手が準備完了を押すのを待っています。':op.ready?'相手は準備完了です。あなたも押すと始まります。':'2人とも準備完了を押すと始まります。':why==='none'?'部屋が見つかりません。コードと、相手がこの部屋の画面を開いているかを確かめてください。自動で探し続けます。':tries>1?'相手は見つかりましたが、通信がつながりません。2人とも同じWi-Fiにするか、回線を切り替えてください。自動でやり直しています。':me?'部屋に入っています…':'リンクかコードを相手に送り、この画面のまま待ってください。'}
function hand(){const h=my.hand.map((k,i)=>{const c=CARDS[k];return `<button data-i="${i}" class="${my.f<c.c||busy()?'no':''}">${ico(k)}${c.n}<small>集中力 ${c.c}</small></button>`}).join('');if($('hand').dataset.h!==h){$('hand').dataset.h=h;$('hand').innerHTML=h}}
function draw(){const t=Math.max(0,dur()-(H.ph==='study'?H.t:0)),g=Math.min(2,Math.floor(H.t/(C.STUDY/3))),s=`<small>${H.y?H.y+'浪':'高'+(g+1)}</small>${Math.ceil(t)}`;if($('tm').dataset.s!==s){$('tm').dataset.s=s;$('tm').innerHTML=s}
  $('on').textContent=(names[1-me]||'相手')+'の偏差値';$('os').textContent=op.sc.toFixed(1);$('ost').textContent=op.w?'誘惑に負けて配信を見ている':has(CARDS,op.cur)?CARDS[op.cur].n+'を受けている'+(op.q?`（あと${op.q}件）`:''):op.hold?'勉強している':'手が止まっている';
  const bl=blocked();$('me').lastElementChild.textContent=my.sc.toFixed(1);$('me').className=(bl?'off':'')+(H.y?' low':'');$('fo').children[1].firstElementChild.style.width=my.f+'%';$('fo').lastElementChild.textContent=Math.floor(my.f);
  const b=$('st'),x=my.cur?.w?'勉強に戻る<small>配信を見て集中力を回復中</small>':bl?`勉強できない<small>先に${my.cur.qz?'計算を解く':'通知を片づける'}</small>`:busy()?`勉強中<small>${half()?'伸びが半減している':'手を止めるとカードを使える'}</small>`:'勉強<small>連打！</small>';if(b.dataset.x!==x){b.dataset.x=x;b.innerHTML=x}b.className='big'+(now()-tapAt<70?' on':'')+(bl?' bl':'');hand();fx();graph()}
function graph(){const s=$('gr'),w=s.clientWidth,h=s.clientHeight;if(!w)return;const X=t=>10+(w-20)*t/dur(),Y=v=>h-34-(h-58)*(v-C.START)/40,p=(k,v)=>[...my.log.map(l=>[l[0],l[k]]),[H.t,v]].map(a=>X(a[0]).toFixed(1)+','+Y(a[1]).toFixed(1)).join(' ');let o='';
  for(const v of[40,50,60,70,80])o+=`<path d="M10 ${Y(v)}H${w-10}" stroke="#f7a8c1"/><text x="${w-12}" y="${Y(v)-4}" text-anchor="end" font-size="13" fill="#6b665c">${v}</text>`;
  o+=`<polyline points="${p(2,op.sc)}" fill="none" stroke="#1258d6" stroke-width="4" stroke-linejoin="round"/><polyline points="${p(1,my.sc)}" fill="none" stroke="#e5195f" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(H.t)}" cy="${Y(my.sc)}" r="8" fill="#e5195f"/>`;s.innerHTML=o}
function fx(){const e=$('fx'),c=my.cur,k=c?c.id+'/'+(c.turn??''):'';if(k===fxNow)return;const first=c&&!c.turn;fxNow=k;e.hidden=!c;touch.clear();if(!c){e.innerHTML='';return}
  if(c.list){e.className='';e.innerHTML=c.list.map((l,i)=>`<button data-i="${i}" class="${l.done?'gone':''}" style="animation-delay:${i*50}ms">${ico('line')}<span><small>${l.x[0]}</small>${l.x[1]}</span><em>${label(l)}</em></button>`).join('')}
  else if(c.m){e.className='wipe';e.innerHTML=`<canvas></canvas><p>${ico('ramen')}湯気をこすって消す<small></small></p>`;steam()}
  else if(c.qz){e.className='oya quiz';e.innerHTML=`<div>${ico('mount')}<p><small>「${c.qz.b}」</small><b>${c.qz.x}</b><small>あと${c.left}問解く</small></p></div><section>${c.qz.o.map(n=>`<button data-q="${n}">${n}</button>`).join('')}</section>`}
  else if(c.x){e.className='live';e.innerHTML=`<p><i>LIVE</i>推しが緊急配信中！<small></small></p>${ico('oshi')}<button data-x="1" aria-label="配信を閉じる">×</button><button data-w="1"></button>`;stream()}
  else{const t=TALK[c.t];e.className='oya';e.innerHTML=`<div>${ico('oya')}<p>${t[0]}<small>伸びが半減中。ちゃんと返事をする（あと${c.left}回）</small></p></div>${c.o.map(i=>`<button data-r="${i}">${t[i]}</button>`).join('')}`}
  if(first){Sound.play(c.k);const m=$('mid');m.classList.remove('shake');void m.offsetWidth;m.classList.add('shake')}}
// 湯気。8×6のマスで消えた割合を数える
let ctx=null;const R=36;
function hole(x,y){ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.fill()}
function steam(){const v=$('fx').firstElementChild,w=v.clientWidth,h=v.clientHeight;v.width=w;v.height=h;ctx=v.getContext('2d');ctx.fillStyle='#efe6d8';ctx.fillRect(0,0,w,h);for(let i=0;i<46;i++){ctx.fillStyle=['#fff8ec','#e2d6c3','#f7eee0'][i%3];ctx.beginPath();ctx.arc((i*83)%w,(i*137)%h,24+i%5*7,0,7);ctx.fill()}my.cur.m.forEach((d,i)=>{if(d)hole((i%8+.5)*w/8,((i>>3)+.5)*h/6)});left()}
const left=()=>{const c=my.cur,k=CARDS.ramen.wipe;$('fx').querySelector('small').textContent=`伸びが半減中。あと${Math.max(1,Math.ceil((1-c.m.reduce((a,b)=>a+b,0)/k)*100))}%`};
function wipe(t,e){const c=my.cur,r=$('fx').getBoundingClientRect(),v=ctx.canvas,x=e.clientX-r.left,y=e.clientY-r.top,n=Math.ceil(Math.hypot(x-t.px,y-t.py)/12)||1;let hit=false;for(let j=1;j<=n;j++){const a=t.px+(x-t.px)*j/n,b=t.py+(y-t.py)*j/n;hole(a,b);c.m.forEach((d,i)=>{if(!d&&Math.hypot((i%8+.5)*v.width/8-a,((i>>3)+.5)*v.height/6-b)<R){c.m[i]=1;hit=true}})}t.px=x;t.py=y;if(!hit)return;Sound.play('pen');if(c.m.reduce((a,b)=>a+b,0)>=CARDS.ramen.wipe){endFx();draw();send()}else left()}
// 配信。×は逃げ回る。「見る」と偏差値は伸びないが、集中力がたまる
let watchAt=0;
function stream(){const c=my.cur,e=$('fx'),x=e.querySelector('[data-x]');x.style.left=c.at[0]+'%';x.style.top=c.at[1]+'%';x.hidden=c.w;e.classList.toggle('w',c.w);e.querySelector('[data-w]').innerHTML=c.w?'やっぱり勉強に戻る':'誘惑に乗って見る<small>勉強は止まるが、集中力が一気にたまる</small>';e.querySelector('small').textContent=c.w?'集中力がぐんぐん回復中':`伸びが半減中。×をあと${c.x}回押すと閉じる`}
function shut(){const c=my.cur;if(!c?.x||c.w||!live())return;c.x--;if(c.x<=0){Sound.play('clear');endFx();draw();send();return}Sound.play('tap');c.at=spot();c.hop=1;stream()}
function watch(v){const c=my.cur;if(!c?.x||!live())return;c.w=v;watchAt=now();Sound.play(v?'up':'tap');stream();say(v?'誘惑に乗ってしまった':'勉強に戻る');draw();send()}
function answer(n){const c=my.cur;if(!c?.qz||!live())return;if(n===c.qz.n){c.left--;Sound.play('clear');if(c.left<=0){endFx();draw();send();return}}else{c.left=Math.min(4,c.left+1);say('まちがい！ 1問増えた');Sound.play('no')}c.qz=quiz();c.turn++;draw();send()}
const act=b=>{const d=b.dataset;d.r?reply(+d.r):d.q?answer(+d.q):d.x?shut():d.w?watch(!my.cur?.w):clearOne(+d.i)};
const label=l=>l.g==='tap'?`あと${l.n}回タップ`:DO[l.g];
// 妨害の操作。勉強ボタンを押したまま別の指でも動くよう、clickではなくpointerで受ける
const touch=new Map(),undo=t=>{clearTimeout(t.timer);t.b.classList.remove('hold');t.b.style.transform='';t.b.style.transition=''};
function clearOne(i){const c=my.cur,l=c?.list?.[i];if(!l||l.done||!live())return;l.done=true;c.n--;const b=$('fx').querySelector(`[data-i="${i}"]`);if(b)b.className='gone';Sound.play('clear');if(c.n<=0)endFx();draw();send()}
function reply(i){const c=my.cur;if(!c?.o||!live())return;if(i===1){c.left--;Sound.play('clear');if(c.left<=0){endFx();draw();send();return}}else{c.left=Math.min(3,c.left+1);say('怒らせた！ 返事が1回増えた');Sound.play('no')}Object.assign(c,talk(c.t),{turn:c.turn+1});draw();send()}
$('fx').addEventListener('pointerdown',e=>{if(my.cur?.m){if(!live())return;const r=$('fx').getBoundingClientRect(),t={w:1,px:e.clientX-r.left,py:e.clientY-r.top};touch.set(e.pointerId,t);try{$('fx').setPointerCapture(e.pointerId)}catch{}wipe(t,e);return}
  const b=e.target.closest('button');if(!b||b.classList.contains('gone')||!my.cur)return;if(b.dataset.x)return shut();const i=+b.dataset.i,l=my.cur.list?.[i],t={b,i,l,x:e.clientX,y:e.clientY};touch.set(e.pointerId,t);if(l?.g==='press'){b.classList.add('hold');t.timer=setTimeout(()=>{if(touch.get(e.pointerId)===t){touch.delete(e.pointerId);undo(t);clearOne(i)}},PRESS*1000)}});
$('fx').addEventListener('pointermove',e=>{const t=touch.get(e.pointerId);if(!t)return;if(t.w){if(my.cur?.m&&live())wipe(t,e);return}const d=e.clientX-t.x;if(t.l?.g==='swipe'){t.b.style.transition='none';t.b.style.transform=`translateX(${d}px)`}else if(t.l?.g==='press'&&Math.hypot(d,e.clientY-t.y)>30){touch.delete(e.pointerId);undo(t)}});
$('fx').addEventListener('pointerup',e=>{const t=touch.get(e.pointerId);if(!t)return;touch.delete(e.pointerId);if(t.w)return;undo(t);const d=e.clientX-t.x,near=Math.hypot(d,e.clientY-t.y)<25;
  if(!t.l){if(near)act(t.b)}else if(t.l.g==='swipe'){if(Math.abs(d)>=SWIPE)clearOne(t.i);else hint(t.l)}else if(t.l.g==='tap'){if(near){Sound.play('tap');if(--t.l.n<=0)clearOne(t.i);else t.b.querySelector('em').textContent=label(t.l)}}else hint(t.l)});
$('fx').addEventListener('pointercancel',e=>{const t=touch.get(e.pointerId);if(t){touch.delete(e.pointerId);if(!t.w)undo(t)}});
$('fx').addEventListener('click',e=>{const b=e.target.closest('button');if(e.detail||!b)return;act(b)}); // キーボード操作用
function hint(l){Sound.play('no');const b=$('fx').querySelector(`[data-i="${my.cur?.list?.indexOf(l)}"] em`);if(b){b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge')}}

// ---- 勉強と妨害 ----
const blocked=()=>!!my.cur&&(stops(my.cur.k)||!!my.cur.w),half=()=>!!my.cur&&!!CARDS[my.cur.k].half;
function endFx(){say(CARDS[my.cur.k].n+'を乗りきった');Sound.play('done');my.cur=null;my.inv=C.SAFE_GAP}
function study(dt){const v=my.cur;if(v?.x){if(v.w)my.f=Math.min(C.FMAX,my.f+WATCH*dt);else if((v.hop-=dt)<=0){v.hop=1;v.at=spot();if($('fx').className==='live')stream()}}
  if(my.cur&&my.cur.s!==undefined&&(my.cur.s-=dt)<=0)endFx();else if(my.inv>0)my.inv-=dt;
  if(!my.cur&&my.inv<=0&&my.q.length){const k=my.q.shift(),c=CARDS[k];my.cur=effect(k,k+my.got+'-'+my.q.length+'-'+H.t.toFixed(1));say(`${names[1-me]}から${c.n}！`)}
  if(!my.log.length||H.t-my.log[my.log.length-1][0]>=1)my.log.push([+H.t.toFixed(1),+my.sc.toFixed(2),+op.sc.toFixed(2)])}
$('hand').onclick=e=>{const b=e.target.closest('button');if(!b||H.ph!=='study'||!live())return;if(busy()){Sound.play('no');return say('連打を止めると使えます')};const i=+b.dataset.i,k=my.hand[i],c=CARDS[k];if(my.f<c.c){Sound.play('no');return say(`集中力があと${Math.ceil(c.c-my.f)}足りません`)};my.f-=c.c;my.atk.push(k);my.hand[i]=pick(Object.keys(CARDS));say(`${c.n}を送った`);Sound.play('send');draw();send()};
// CPUも人と同じ条件で動く：勉強中は攻撃できず、集中力を使い、妨害は順番待ちになる
function botStep(dt){const b=bot,L=BOTS[cpu];while(b.got<my.atk.length)b.q.push(my.atk[b.got++]);
  if(b.cur){if((b.cur.s-=dt)<=0){b.cur=null;b.inv=C.SAFE_GAP}}else if(b.inv>0)b.inv-=dt;
  if(!b.cur&&b.inv<=0&&b.q.length){const k=b.q.shift(),c=CARDS[k];const w=!!c.close&&b.f<45&&Math.random()<.5;b.cur={k,w,s:c.tasks?1+c.tasks*L.tap*1.6:c.quiz?1+c.quiz*(1.2+L.tap*1.8):w?c.sec:Math.min(c.sec,c.wipe?1.5+L.tap*4:c.close?1+c.close*(.4+L.tap):1.5+c.talks*(1+L.tap*1.5))}}
  const stop=!!b.cur&&(stops(b.cur.k)||b.cur.w);if(b.cur?.w)b.f=Math.min(C.FMAX,b.f+WATCH*dt);
  if(!stop&&(b.wait-=dt)<=0){b.work=!b.work;b.wait=(b.work?L.work:L.rest)*(.7+Math.random()*.6);
    if(!b.work&&Math.random()<L.atk&&my.q.length<2){const i=b.hand.map((k,i)=>i).filter(i=>CARDS[b.hand[i]].c<=b.f);if(i.length){const j=pick(i),k=b.hand[j];b.f-=CARDS[k].c;b.atk.push(k);b.hand[j]=pick(Object.keys(CARDS));my.got++;my.q.push(k)}}}
  if(b.work&&!stop){const d=dt*L.spd;b.taps+=d*C.TAP;b.sc=Math.min(C.TOP,b.sc+up()*d*(b.cur&&CARDS[b.cur.k].half?.5:1));b.f=Math.min(C.FMAX,b.f+C.FOCUS*d)}
  Object.assign(op,{sc:b.sc,cur:b.cur?b.cur.k:'',w:!!b.cur?.w,q:b.q.length,hold:b.work&&!stop,log:b.atk,taps:Math.floor(b.taps)})}
function botApply(){if(op.ch||H.t<bot.think)return;const d=bot.sc-my.sc,w=d>=5?[5,3,2,0,0,0]:d<=-5?[1,2,6,4,4,3]:[3,5,6,3,2,1],l=slots(bot.sc).flatMap(i=>Array(w[i]).fill(i)),i=pick(l),u=uni(bot.sc,i,1)[0];op.ch={...u,i,sc:bot.sc}}
// 連打。1回ごとに偏差値と集中力が上がる。速さの上限はなく、2本指の交互打ちもすべて数える
const st=$('st');
function tap(){if(H?.ph!=='study'||!live()||H.t>=dur())return;if(my.cur?.w){if(now()-watchAt<500)return;watch(false)}if(blocked()){Sound.play('no');return}tapAt=now();my.taps++;const o=Math.floor(my.sc);my.sc=Math.min(C.TOP,my.sc+up()/C.TAP*(half()?.5:1));my.f=Math.min(C.FMAX,my.f+C.FOCUS/C.TAP);Sound.play(Math.floor(my.sc)>o?'up':'pen');draw()}
st.addEventListener('pointerdown',e=>{if(e.button>0)return;tap()});
st.addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); // 連打での拡大や文字選択を防ぐ
st.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)tap()}});
$('game').addEventListener('contextmenu',e=>e.preventDefault());

// ---- 出願と発表 ----
function near(h){const g=v=>unis.filter(u=>u.hensachi===v);if(g(h).length)return g(h);const v=unis.map(u=>u.hensachi).sort((a,b)=>Math.abs(a-h)-Math.abs(b-h))[0];return g(v)}
const uni=(v,i,n)=>mix(near(tier(v,i))).slice(0,n).map(u=>({s:i,n:u.name,f:u.faculty,h:u.hensachi}));
const offer=()=>{const l=slots(my.sc);return l.flatMap(i=>uni(my.sc,i,PER(l.length)))};
function openApply(){tapAt=-1e9;my.cur=null;my.q=[];if(my.opt?.[0]?.s===undefined)my.opt=offer();
  $('apply').innerHTML=`<div class="ah"><h2>出願先を選ぶ</h2><b>残り<span id="at"></span>秒</b><p>最終偏差値 ${my.sc.toFixed(1)}（基準 ${base(my.sc).toFixed(1)}）</p></div><div id="opts"></div><button id="re">ほかの大学を見る</button><p id="am" role="status">時間切れになると安全校に出願します。</p><p class="small">${esc(srcText())}</p>`;
  $('re').onclick=()=>{if(my.ch!==null||!live())return;my.opt=offer();Sound.play('tap');options()};options();show('apply');mark()}
function options(){$('opts').innerHTML=slots(my.sc).map(i=>{const l=my.opt.map((o,x)=>[o,x]).filter(([o])=>o.s===i);return `<div class="sl"><p><b>${SLOTS[i].k}</b><span>偏差値 ${l[0][0].h.toFixed(1)}</span><i>合格率 ${Math.round(SLOTS[i].p*100)}%</i></p><div>${l.map(([o,x])=>`<button class="uni" data-i="${x}"><b>${esc(o.n)}</b><span>${esc(o.f)}</span></button>`).join('')}</div></div>`}).join('')}
function mark(){if(my.ch===null)return;$('re').disabled=true;for(const b of $('apply').querySelectorAll('.uni')){b.disabled=true;b.classList.toggle('sel',+b.dataset.i===my.ch)}}
function choose(i){if(my.ch!==null||!my.opt?.[i])return;my.ch=i;mark();Sound.play('apply');$('am').textContent=`${my.opt[i].n}に出願しました。相手の出願を待っています。`;send()}
$('apply').onclick=e=>{const b=e.target.closest('.uni');if(b&&live())choose(+b.dataset.i)};
const mine=()=>my.ch===null||!my.opt?null:{...my.opt[my.ch],i:my.opt[my.ch].s,sc:my.sc};
function clean(c){if(!c||!SLOTS[c.i])return null;return{i:c.i,sc:num(c.sc,0,99),n:str(c.n,40),f:str(c.f,40),h:num(c.h,C.LO,C.HI)}}
function openShow(){const r=H.res,o=[me,1-me],card=k=>`<div class="slip shut" id="r${k}"><p class="nm">${esc(names[k])}　${SLOTS[r.a[k].i].k}</p><p>${esc(r.a[k].n)} ${esc(r.a[k].f)}</p><h2>発表待ち</h2><p>大学の偏差値 ${r.a[k].h.toFixed(1)}</p></div>`;
  $('show').innerHTML=`<h2 class="win" id="wn">合格発表</h2>${o.map(card).join('')}<div id="aft" class="stack" hidden></div>`;show('show');revealAt=now();Sound.play('drum')}
function reveal(){const r=H.res,e=now()-revealAt,one=k=>{const d=$('r'+k);if(!d.classList.contains('shut'))return;d.classList.remove('shut');const h=d.querySelector('h2');h.textContent=r.a[k].ok?'合格':'浪人';h.className=r.a[k].ok?'':'ng';Sound.play(r.a[k].ok?'pass':'fail')};
  if(e>2500)one(1-me);if(e>5000)one(me);
  if(again(H)){if(e>6800&&$('aft').hidden){$('aft').hidden=false;Sound.play('lose');$('wn').textContent='2人とも浪人';$('aft').innerHTML='<p>まもなく浪人編が始まります。偏差値と集中力はそのまま引き継ぎます。</p><button class="out">部屋を出る</button>'}return}
  if(e>6800&&$('aft').hidden){$('aft').hidden=false;Sound.play(r.w===me?'win':'lose');$('wn').textContent=r.w<0?'引き分け':r.w===me?'あなたの勝ち':'あなたの負け';const row=(a,l,b)=>`<tr><td>${a}</td><td>${l}</td><td>${b}</td></tr>`,x=r.a[me],y=r.a[1-me],cnt=(l,k)=>l.filter(z=>z===k).length;
    $('aft').innerHTML=`<table><tr><th class="nm">${esc(names[me])}</th><th></th><th class="nm">${esc(names[1-me])}</th></tr>${row(x.ok?x.h.toFixed(1):'浪人','合格した大学の偏差値',y.ok?y.h.toFixed(1):'浪人')}${row(x.sc.toFixed(1),'最終偏差値',y.sc.toFixed(1))}${row(my.taps+'回','連打',op.taps+'回')}${H.y?`<tr><td colspan="3">${H.y}浪目で決着</td></tr>`:''}${Object.keys(CARDS).filter(k=>cnt(my.atk,k)+cnt(op.log,k)).map(k=>row(cnt(my.atk,k)+'回',CARDS[k].n,cnt(op.log,k)+'回')).join('')}</table><button class="go" id="ag">再戦</button><button class="out">部屋を出る</button><p id="gm" role="status"></p><p class="small">${esc(srcText())}</p>`;
    $('ag').onclick=()=>{my.ready=true;send()}}
  if(!$('aft').hidden){$('ag').disabled=my.ready||!live();$('gm').textContent=!live()?'相手とつながっていません。':my.ready?'相手の再戦を待っています。':op.ready?'相手が再戦を希望しています。':''}}

// ---- 進行 ----
function start(){H={...newH(H.id+1),ph:'count'};reset();push()}
function reset(){my=fresh();bot=cpu<0?null:{...fresh(),work:true,wait:1+Math.random()*3,think:3+Math.random()*7};op=blank();fxNow='';$('fx').hidden=true;$('fx').innerHTML='';tapAt=-1e9;say('連打で偏差値と集中力が上がる')}
// 浪人編の始まり。偏差値・集中力・手札は持ち越す
function nextYear(){Object.assign(my,{cur:null,inv:0,q:[],opt:null,ch:null,log:[],ready:false});op.ch=null;if(bot)Object.assign(bot,{cur:null,inv:0,q:[],work:true,wait:1+Math.random()*3,think:3+Math.random()*7});tapAt=-1e9;say(`${H.y}浪目。今年こそ受かる`)}
function setView(){const v={lobby:'lobby',count:'game',study:'game',apply:'apply',result:'show'}[H.ph];if(view===v)return;if(v==='apply')openApply();else if(v==='show')openShow();else show(v)}
function host(){if(bot)op.ready=my.ready;if(H.ph==='result'&&again(H)){if(H.t>=C.RWAIT){H.y++;H.ph='count';H.t=0;H.res=null;nextYear();push()}return}
  if(H.ph==='lobby'||H.ph==='result'){if(my.ready&&op.ready)start();return}
  if(H.ph==='count'&&H.t>=C.COUNT){H.ph='study';H.t=0;push()}
  else if(H.ph==='study'&&H.t>=dur()){H.ph='apply';H.t=0;push()}
  else if(H.ph==='apply'){const a=mine();if(a&&op.ch&&H.t>1){const r=[a,op.ch].map(c=>({...c,ok:Math.random()<SLOTS[c.i].p}));H.res={a:r,w:judge(...r)};H.ph='result';H.t=0;push()}}}
function loop(){const n=now(),dt=Math.min(.25,(n-last)/1000);last=n;if(!H)return;const on=live(),run=['count','study','apply'].includes(H.ph)||(H.ph==='result'&&again(H));
  if(on&&run){H.t+=dt;if(H.ph==='study'){const d=Math.min(dt,dur()-H.t+dt);if(d>0){if(bot)botStep(d);study(d)}}if(bot&&H.ph==='apply')botApply();if(H.ph==='apply'&&H.t>=C.APPLY)choose(0)}
  if(on&&!me)host();setView();
  if(H.ph==='lobby')lobby();if(view==='game')draw();if(view==='apply'&&$('at'))$('at').textContent=Math.max(0,Math.ceil(C.APPLY-H.t));if(view==='show')reveal();
  sound(on,run);const c=$('cover');let x='';if(run&&!on)x='<small>通信が切れたため一時停止しています。<br>つなぎ直しています…</small>';else if(H.ph==='result'&&H.t>C.RWAIT-3)x='<small>2人とも浪人したので</small>浪人編<small>突入</small>';else if(H.ph==='count')x=`<small>${H.y?`浪人編　${H.y}浪目`:'高校入学'}</small>${Math.max(1,Math.ceil(C.COUNT-H.t))}`;c.hidden=!x;if(c.dataset.x!==x){c.dataset.x=x;c.innerHTML=x}
}
let beat='';function sound(on,run){const p=H.ph,g=H.y?2+H.y:Math.min(2,Math.floor(H.t/(C.STUDY/3))),r=dur()-H.t;Sound.music(!on||!run||p==='count'?'':p,p==='study'?1+g*.09+(r<10?.12:0):1);if(!on)return;
  const b=p+(p==='count'?Math.ceil(C.COUNT-H.t):p==='study'?(r<=5?Math.ceil(r):''):p==='apply'?(C.APPLY-H.t<=5?Math.ceil(C.APPLY-H.t):''):'');if(b===beat)return;const was=beat;beat=b;if(p==='count')Sound.play('count');else if(p==='study')Sound.play(was.startsWith('count')?'go':'tick');else if(p==='apply')Sound.play(was.startsWith('study')?'bell':'tick')}
function sw(){for(const[k,n]of[['bgm','BGM'],['sfx','効果音']]){const b=$(k);b.textContent=`${n} ${Sound.on[k]?'あり':'なし'}`;b.setAttribute('aria-pressed',Sound.on[k])}const a=Sound.on.bgm||Sound.on.sfx;$('snd').classList.toggle('off',!a);$('snd').setAttribute('aria-label',a?'音を消す':'音を出す')}
for(const k of['bgm','sfx'])$(k).onclick=()=>{Sound.set(k,!Sound.on[k]);sw()};$('snd').onclick=()=>{const v=!(Sound.on.bgm||Sound.on.sfx);Sound.set('bgm',v);Sound.set('sfx',v);sw()};sw();
setInterval(loop,50);
const save=()=>{if(H)keep.set(sessionStorage,'jb',{me,room,tok,guest,gs,names,H,my,op,cpu,bot})};
setInterval(()=>{if(H){send();save()}},500);

// ---- 通信。約0.5秒ごとに自分の状態を送る。妨害は「送った順の一覧」で渡すので、切れても取りこぼさない ----
function send(){if(!conn||!conn.open||!H||!my)return;const m={id:H.id,name:names[me],sc:my.sc,cur:my.cur?my.cur.k:'',w:!!my.cur?.w,q:my.q.length,hold:busy(),taps:my.taps,ready:my.ready,atk:my.atk,y:H.y,sent:my.ch!==null};if(me)m.ch=mine();else m.H=H;try{conn.send(m)}catch{}}
const push=send;
function recv(m){if(!m||typeof m!=='object')return;
  if(!me&&m.hi!==undefined)return;if(m.full)return leave('この部屋にはもう2人いるため、入れませんでした。別の画面やアプリ内で同じ部屋を開いていたら、閉じてからもう一度「入室」を押してください。');if(m.moved)return leave('この部屋は別の画面で開かれたため、ここでは終了しました。');
  if(me&&m.H){const h=m.H;if(!['lobby','count','study','apply','result'].includes(h.ph))return;const id=num(h.id,0,1e6);let res=null;if(h.ph==='result'){const a=[0,1].map(i=>clean(h.res?.a?.[i]));if(!a[0]||!a[1])return;a.forEach((c,i)=>c.ok=h.res.a[i].ok===true);res={a,w:[0,1].includes(h.res.w)?h.res.w:-1}}
    if(id!==H.id){const r=H.id<0&&my.ready;H=newH(id);reset();my.ready=r}const y=Math.floor(num(h.y,0,C.RMAX));if(y!==H.y){H.y=y;nextYear()}const t=num(h.t,0,200);if(h.ph!==H.ph||Math.abs(t-H.t)>.3)H.t=t;H.ph=h.ph;H.res=res}
  names[1-me]=str(m.name,8)||'相手';if(m.id!==H.id)return;
  op.sc=num(m.sc,0,99);op.cur=has(CARDS,m.cur)?m.cur:'';op.q=num(m.q,0,99);op.hold=m.hold===true;op.w=m.w===true;op.taps=Math.floor(num(m.taps,0,99999));op.ready=m.ready===true;if(!me)op.ch=m.y===H.y?clean(m.ch):null;
  if(Array.isArray(m.atk)&&m.atk.length<200){op.log=m.atk.filter(k=>has(CARDS,k));while(my.got<m.atk.length){const k=m.atk[my.got++];if(has(CARDS,k)&&H.ph==='study')my.q.push(k)}}}
function hook(c){if(me){conn=c;seen=0}
  c.on('open',()=>{if(me){seen=now();tries=0;why='';c.send({hi:dev,s:tok});send()}});
  c.on('close',()=>{if(conn===c){conn=null;if(me)later(800)}});c.on('error',()=>{if(me&&conn===c&&!live())later()});
  c.on('data',m=>{if(!me&&conn!==c){if(!m||typeof m.hi!=='string')return;const gone=now()-seen,idle=['lobby','result'].includes(H.ph);
    // 別の端末は、先にいた人が切れているか、作った人が自分のリンクを開いていただけなら入れ替える
    if(guest&&guest!==m.hi&&!(H.ph==='lobby'&&guest===dev)&&gone<(idle?8000:30000)){c.send({full:1});return}
    const o=conn,same=gs===m.s;guest=m.hi;conn=c;tries=0;if(!same){if(gs&&H.ph!=='lobby'){H=newH(H.id+1);reset()}else op=blank();gs=str(m.s,40)}
    if(o)try{if(!same)o.send({moved:1});setTimeout(()=>o.close(),same?0:400)}catch{}seen=now();send();return}if(conn!==c)return;seen=now();recv(m)})}
// 作った側は、受付が生きている間は作り直さない(作り直すと、つなぎかけの相手を切ってしまう)
const dead=()=>!peer||peer.destroyed||peer.disconnected;
function later(t=2500,force){clearTimeout(relink);relink=setTimeout(()=>{if(me||force||dead())link()},t)}
function link(){clearTimeout(relink);if(!room)return;if(peer)try{peer.destroy()}catch{}conn=null;linkAt=now();
  // tokenを毎回同じにすると、前の接続がサーバーに残っていても同じ部屋番号をすぐ引き継げる
  const id='juken-bougai-6-'+room,o=window.PEER_OPTS||{},p=peer=me?new Peer(o):new Peer(id,{...o,token:dev});
  p.on('open',()=>{if(peer===p&&me)hook(p.connect(id,{reliable:true}))});p.on('connection',c=>{if(peer===p&&!me){if(!live())tries++;hook(c)}});
  p.on('disconnected',()=>{if(peer===p&&!live())later()});p.on('error',e=>{if(peer!==p||live())return;if(me)why=e.type==='peer-unavailable'?'none':'';later()})}
setInterval(()=>{if(!room)return;const long=!live()&&now()-linkAt>15000;if(me?(conn&&conn.open&&now()-seen>6000)||long:!live()&&(dead()||(long&&!peer.open))){if(me&&long){tries++;why=''}link()}},2000);
let hid=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=now();return}if(room&&!live()&&(me||now()-hid>3000))later(200,true);update()});
// 同じ端末の別の画面で同じ部屋を作り直したら、古いほうは終える
addEventListener('storage',e=>{if(e.key==='jb-room'&&room&&!me&&keep.get(localStorage,'jb-room')?.c===room)leave('この部屋は別の画面で開かれたため、ここでは終了しました。')});
// 古い版の画面が残っていると相手とつながらないので、対戦していない間に新しい版を確かめて開き直す
const ver=(document.querySelector('script[src*="game.js"]')?.src.match(/v=(\w+)/)||[])[1]||'',q=new URLSearchParams(location.search);
const waiting=()=>!H||(H.ph==='lobby'&&!live());
async function update(){if(!waiting()||!ver)return;try{const t=await(await fetch(location.pathname+'?t='+Date.now(),{cache:'no-store'})).text(),n=(t.match(/game\.js\?v=(\w+)/)||[])[1];if(!n||n===ver||n===q.get('v')||!waiting()||(!H&&document.activeElement?.tagName==='INPUT'))return;save();location.replace(location.pathname+'?v='+n+location.hash)}catch{}}
setInterval(()=>{if(H?.ph==='lobby')update()},15000);

// ---- 入口 ----
let uniErr='';
const load=()=>fetch('universities.json?v=b40195c6').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{meta=d.meta||{};const u=(d.universities||[]).filter(u=>u.name&&u.faculty&&Number.isFinite(u.hensachi));if(!u.length)throw 0;unis=u;document.querySelector('#home .src').textContent=srcText()}).catch(()=>{uniErr='大学データを読み込めませんでした。自動でやり直しています。';setTimeout(load,3000)});load();
function enter(m,r,n){cpu=-1;me=m;room=r;tok=rid();guest=gs='';tries=0;why='';seen=now();names=['',''];names[me]=n;H=newH(m?-1:1+Math.floor(Math.random()*9e5));reset();history.replaceState(null,'',location.pathname+location.search+(m?'#'+r:''));lobby();show('lobby');link();update()}
const nm=d=>{const v=$('nm').value.trim().slice(0,8);keep.set(localStorage,'ga-name',v);return v||d},A='abcdefghjkmnpqrstuvwxyz23456789',ok=v=>new RegExp(`^[${A}]{6}$`).test(v);
$('nm').value=keep.get(localStorage,'ga-name')||'';
// 部屋を作り直しても、6時間以内なら同じコードを使う(送ったリンクがむだにならない)
$('mk').onclick=()=>{const o=keep.get(localStorage,'jb-room');let c=o&&ok(o.c)&&Date.now()-o.t<216e5&&o.c!==code()?o.c:[...crypto.getRandomValues(new Uint8Array(6))].map(v=>A[v%A.length]).join('');keep.set(localStorage,'jb-room',{c,t:Date.now()});enter(0,c,nm('先輩'))};
// 届いたコードが入っている間は「入る」を主役にし、まちがえて部屋を作らないようにする
const code=()=>$('cd').value.trim().toLowerCase();
function codeUI(){const y=ok(code());$('home').classList.toggle('inv',y);$('jn').textContent=y?'入室':'入る';$('mk').textContent=y?'コードを使わず、新しい部屋を作る':'部屋を作る';$('jn').className=y?'go':'';$('mk').className=y?'':'go';keep.set(sessionStorage,'jb-code',y?code():'')}
$('cd').oninput=codeUI;
$('bots').innerHTML=BOTS.map((b,i)=>`<button data-i="${i}">${b.n}</button>`).join('');
$('bots').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(!unis)return $('hmsg').textContent=uniErr||'大学データを読み込み中です。少し待ってください。';cpu=+b.dataset.i;me=0;room='';names=[nm('あなた'),`CPU（${BOTS[cpu].n}）`];H=newH(0);reset();start();setView()};
$('jn').onclick=()=>{const v=$('cd').value.trim().toLowerCase();if(!ok(v))return $('hmsg').textContent='コードは6文字の英数字です。';enter(1,v,nm('後輩'))};
$('inv').onclick=async()=>{const u=location.origin+location.pathname+'?openExternalBrowser=1&v='+ver+'#'+room;try{if(navigator.share)return await navigator.share({title:'受験妨害バトル',url:u})}catch(x){if(x.name==='AbortError')return}try{await navigator.clipboard.writeText(u);$('inv').textContent='リンクをコピーしました'}catch{$('inv').textContent=u}};
$('rd').onclick=()=>{my.ready=true;lobby();send()};
function leave(t=''){clearTimeout(relink);room='';H=null;cpu=-1;bot=null;Sound.music('');if(peer)try{peer.destroy()}catch{}peer=conn=null;try{sessionStorage.removeItem('jb')}catch{}history.replaceState(null,'',location.pathname+location.search);$('cover').hidden=true;codeUI();$('hmsg').textContent=t;show('home')}
document.addEventListener('click',e=>{if(e.target.closest('.out'))leave()});
const tag=location.hash.slice(1),old=keep.get(sessionStorage,'jb');
const solo=!!old&&old.cpu>=0&&!!BOTS[old.cpu]&&!!old.bot;
if(old&&old.H&&old.my&&old.op&&(solo||ok(old.room))&&(!tag||tag===old.room||!ok(tag))){({me,room,tok,guest,gs='',names,H,my,op,cpu=-1,bot=null}=old);if(!gs)guest='';seen=now();H.y=H.y||0;my.taps=my.taps||0;op.taps=op.taps||0;if(bot)bot.taps=bot.taps||0;if(my.cur&&!['list','o','m','qz','x'].some(k=>my.cur[k]))my.cur=null;const h=H;H=null;const w=()=>{if(unis||uniErr){H=h;view='';setView();link()}else setTimeout(w,50)};w()}
else if(ok(tag)){$('cd').value=tag;$('hmsg').textContent='招待されています。名前を入れて「入室」を押してください。'}
if(!$('cd').value)$('cd').value=keep.get(sessionStorage,'jb-code')||'';codeUI();
update();
})();
