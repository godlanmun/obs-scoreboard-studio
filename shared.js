/* Shared scoreboard model + renderers. Used by index.html (studio) and overlay.html (OBS). */
(function(){
let OFF=0;
const now=()=>Date.now()+OFF;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const PRESETS={
  'บูรพา เทา-ทอง':{h:'#c9a227',a:'#5f6f80',p:'#2e3035',p2:'#141518',t:'#ffffff',ac:'#c9a227'},
  'น้ำเงินสนาม':{h:'#c8102e',a:'#1f6feb',p:'#0f1b3d',p2:'#060d22',t:'#ffffff',ac:'#ffd400'},
  'ม่วงลีก':{h:'#d7263d',a:'#3a86ff',p:'#4b1d6e',p2:'#250b3a',t:'#ffffff',ac:'#f7b32b'},
  'ขาว-ดำ':{h:'#e4002b',a:'#1d4ed8',p:'#ffffff',p2:'#111111',t:'#111111',ac:'#ffcc00'}
};
const CK=[['h','สีทีมเหย้า'],['a','สีทีมเยือน'],['p','พื้นแถบหลัก'],['p2','พื้นแถบรอง (เวลา/อินนิ่ง)'],['t','ตัวอักษรบนแถบหลัก'],['ac','สีเน้น']];

/* ---------- clock helpers ---------- */
const ms=c=>Math.max(0,c.run?c.base+c.dir*(now()-c.t0):c.base);
const freeze=c=>{c.base=ms(c);c.run=false};
const go=c=>{c.t0=now();c.run=true};
const fDown=m=>m<60000?(m/1000).toFixed(1):Math.floor(Math.ceil(m/1000)/60)+':'+pad(Math.ceil(m/1000)%60);
const fUp=m=>{const s=Math.floor(m/1000);return pad(Math.floor(s/60))+':'+pad(s%60)};
const ord=n=>n+(n%100>=11&&n%100<=13?'TH':['TH','ST','ND','RD'][n%10]||'TH');
const plen=(R,p)=>(p<=R.periods?R.len:R.ot)*60000;
const perLabel=(k,R,p)=>p<=R.periods?(R.periods===2?p+'H':ord(p)):(k==='football'?'ET':'OT')+(p-R.periods>1||k==='football'?p-R.periods:'');
const clockTxt=(s)=>s.clock.dir<0?fDown(ms(s.clock)):fUp(ms(s.clock));
function startPeriod(k,s,R){
  s.clock.run=false;s.clock.dir=R.dir==='up'?1:-1;
  let b=0;if(R.dir==='down')b=plen(R,s.period);else if(k==='football')for(let i=1;i<s.period;i++)b+=plen(R,i);
  s.clock.base=b;
  if(s.shot){s.shot.run=false;s.shot.base=R.shot*1000}
}

/* ---------- logos ---------- */
const initials=t=>{t=String(t||'').trim();const w=t.split(/\s+/).filter(Boolean);return(w.length>1?w.map(x=>x[0]).join(''):t).slice(0,3).toUpperCase()};
function logo(c,k,size,bg){
  const d=c.logos[k];const label=k==='comp'?c.event.name:c.teams[k].code;
  const inner=d?`<img src="${esc(d)}" alt="">`:`<span class="ini" style="background:${bg}">${esc(initials(label))}</span>`;
  return `<span class="lg" style="width:${size}px;height:${size}px;font-size:${Math.round(size*(initials(label).length>2?.27:.38))}px">${inner}</span>`;
}

/* ---------- shared layers ---------- */
const L_title={id:'title',name:'ชื่อรายการ',r:(s,c)=>`<div class="evt">${logo(c,'comp',64,'var(--ac)')}<div><b>${esc(c.event.name)}</b><span>${esc(c.event.info)}</span></div></div>`};
const L_lower={id:'lower',name:'Lower third',r:s=>`<div class="lower"><i></i><div><b>${esc(s.ln)}</b><span>${esc(s.li)}</span></div></div>`};
const pos=(l,x,y,on=true)=>({...l,x,y,on});

/* ---------- sports ---------- */
const baseLayers=[
  {id:'title',name:'แถบชื่อรายการ',x:96,y:44,r:(s,c)=>`<div class="sbt">${esc(c.event.name)}<span>${esc(c.event.info)}</span></div>`},
  {id:'strip',name:'แถบทีมและคะแนน',x:96,y:78,r:(s,c)=>{const tm=(k,v,sc)=>{const t=c.teams[k];return `<div class="tm" style="--c:var(--${v})">${logo(c,k,44,'#0003')}${t.rank?`<small>${esc(t.rank)}</small>`:''}<b>${esc(t.name||t.code)}</b><em>${sc}</em></div>`};return `<div class="sbs">${tm('away','a',s.as)}${tm('home','h',s.hs)}</div>`}},
  {id:'inn',name:'อินนิ่ง ▲▼',x:736,y:44,r:s=>`<div class="sbi"><i class="tri u ${s.top?'on':''}"></i><b>${s.inning}</b><i class="tri d ${s.top?'':'on'}"></i></div>`},
  {id:'bases',name:'ฐานและเอาต์',x:792,y:44,r:(s,c,R)=>{const p=[[50,14],[28,36],[72,36]];return `<div class="sbb"><svg width="100" height="56" viewBox="0 0 100 56">${[[72,36,0],[50,14,1],[28,36,2]].map(([x,y,i])=>`<rect x="-11" y="-11" width="22" height="22" transform="translate(${x} ${y}) rotate(45)" style="fill:${s.bases[i]?'var(--ac)':'#ffffff30'}"/>`).join('')}</svg><span class="outs">${Array.from({length:R.outs-1},(_,i)=>`<u class="${i<s.o?'on':''}"></u>`).join('')}</span></div>`}},
  {id:'count',name:'Ball-Strike',x:892,y:44,r:s=>`<div class="sbc"><b>${s.b}-${s.st}</b></div>`}
];
const baseCtl=[['เหย้า +1','hs',1],['เหย้า −1','hs',-1],['เยือน +1','as',1],['เยือน −1','as',-1],['|'],['ครึ่งอินนิ่งถัดไป','half'],['Ball','b'],['Strike','st'],['Out','o'],['|'],['ฐาน 1','base',0],['ฐาน 2','base',1],['ฐาน 3','base',2],['ล้างฐาน','bclr']];
const baseRules=[['innings','จำนวนอินนิ่ง','n',1,15],['balls','Ball จนได้วอล์ก','n',1,6],['strikes','Strike จนสไตรก์เอาต์','n',1,5],['outs','เอาต์ต่อครึ่งอินนิ่ง','n',1,5]];
const clockRules=[['dir','การนับเวลา','s',[['down','นับถอยหลัง'],['up','นับขึ้น']]],['periods','จำนวนช่วง (ควอเตอร์/ครึ่ง)','n',1,8],['len','นาทีต่อช่วง','n',1,90],['ot','นาทีต่อเวลาพิเศษ','n',1,30]];

const ckOv=(b,bpo)=>Math.floor(b/bpo)+'.'+(b%bpo);
function ckLine(s,c,R){
  const bpo=R.bpo,rr=s.balls?(s.runs/(s.balls/bpo)).toFixed(2):'0.00';
  if(s.inn===2){const need=s.target-s.runs,left=R.overs*bpo-s.balls,bat=esc(c.teams[s.bat].code);
    if(need<=0)return `${bat} WON`;
    if(s.wk>=R.wkts||left<=0)return `TARGET ${s.target} · INNINGS OVER`;
    return `TARGET ${s.target} · NEED ${need} OFF ${left} BALLS`;}
  if(s.wk>=R.wkts)return `ALL OUT · ${s.runs}`;
  return `RUN RATE ${rr} · ${R.overs} OVERS`;
}
const SP={
 basketball:{name:'บาสเกตบอล',bg:'bg-basket',clock:true,
  rules:{dir:'down',periods:4,len:10,ot:5,shot:24,shotS:14,bonus:5},
  rf:[...clockRules,['shot','Shot clock (วินาที, 0 = ปิด)','n',0,60],['shotS','Shot clock แบบสั้น','n',0,60],['bonus','ฟาวล์ทีมครบแล้วเข้าโบนัส','n',1,15]],
  teams:{home:{code:'BUU',name:'BURAPHA',rank:''},away:{code:'SWU',name:'SRINAKHARIN',rank:''}},
  event:{name:'กีฬามหาวิทยาลัย 2569',info:'รอบรองชนะเลิศ'},
  noTeamLogo:true,
  layers:[{id:'bug',name:'สกอร์บั๊ก (มุมจอ)',x:1350,y:888,r:(s,c,R)=>{
      const row=(k,v,sc,f)=>`<div class="bkr" style="--c:var(--${v})"><b class="tn">${esc(c.teams[k].code)}</b><b class="sc">${sc}</b><b class="fl ${f>=R.bonus?'bn':''}">${f}</b></div>`;
      return `<div class="bk"><div>${row('home','h',s.hs,s.hf)}<div class="bkm"><i></i><span>FOULS</span></div>${row('away','a',s.as,s.af)}</div><div class="bkc"><b>${clockTxt(s)}</b><span>${perLabel('basketball',R,s.period)}${R.shot?`<em>:${pad(Math.ceil(ms(s.shot)/1000))}</em>`:''}</span></div></div>`}},
    pos(L_title,40,40),pos(L_lower,40,888,false)],
  init:()=>({hs:0,as:0,hf:0,af:0,period:1,clock:{run:false,base:0,t0:0,dir:-1},shot:{run:false,base:0,t0:0,dir:-1},ln:'#21 สมหญิง ใจดี',li:'12 แต้ม · 5 รีบาวด์'}),
  zero:{hs:0,as:0,hf:0,af:0,period:1},
  ctl:[['เหย้า +1','hs',1],['+2','hs',2],['+3','hs',3],['−1','hs',-1],['|'],['เยือน +1','as',1],['+2','as',2],['+3','as',3],['−1','as',-1],['|'],['เริ่ม/หยุดเวลา','clock'],['ช่วงถัดไป','period'],['Shot เต็ม','shot','full'],['Shot สั้น','shot','short'],['|'],['ฟาวล์เหย้า +1','hf'],['ฟาวล์เยือน +1','af'],['ล้างฟาวล์','fr']],
  fields:[['ln','Lower third บรรทัด 1'],['li','บรรทัด 2']]},
 football:{name:'ฟุตบอล',bg:'bg-foot',clock:true,
  rules:{dir:'up',periods:2,len:45,ot:15},rf:clockRules,
  teams:{home:{code:'BUU',name:'BURAPHA FC',rank:''},away:{code:'KKU',name:'KHON KAEN',rank:''}},
  event:{name:'ฟุตบอลประเพณี',info:'นัดชิงชนะเลิศ',mid:'VS'},mid:true,
  layers:[
    {id:'bar',name:'แถบสกอร์',x:100,y:60,r:(s,c)=>`<div class="fb">${logo(c,'home',60,'var(--h)')}<b class="n">${esc(c.teams.home.code)}</b><i style="--c:var(--h)"></i><b class="s">${s.hs}</b><span class="cmp">${c.event.mid?`<b class="vs">${esc(c.event.mid)}</b>`:logo(c,'comp',60,'var(--ac)')}</span><b class="s">${s.as}</b><i style="--c:var(--a)"></i><b class="n">${esc(c.teams.away.code)}</b>${logo(c,'away',60,'var(--a)')}</div>`},
    {id:'clock',name:'เวลา',x:337,y:124,r:(s,c,R)=>`<div class="fcl"><small>${perLabel('football',R,s.period)}</small>${clockTxt(s)}</div>`},
    {id:'added',name:'ทดเวลา',x:513,y:124,r:s=>`<div class="fad ${s.added?'':'off'}">+${s.added}</div>`},
    pos(L_title,1380,40,false),pos(L_lower,100,900)],
  init:()=>({hs:1,as:0,period:1,clock:{run:false,base:0,t0:0,dir:1},added:0,ln:'ประตู! #9 ธนพล ศรีสุข',li:'นาทีที่ 23 · ยิงเข้ามุมขวา'}),
  zero:{hs:0,as:0,period:1,added:0},
  ctl:[['เหย้า +1','hs',1],['เหย้า −1','hs',-1],['เยือน +1','as',1],['เยือน −1','as',-1],['|'],['เริ่ม/หยุดเวลา','clock'],['ช่วงถัดไป','period'],['ทดเวลา +1','added',1],['ทดเวลา −1','added',-1]],
  fields:[['ln','Lower third บรรทัด 1'],['li','บรรทัด 2']]},
 baseball:{name:'เบสบอล',bg:'bg-base',
  rules:{innings:9,balls:4,strikes:3,outs:3},rf:baseRules,
  teams:{home:{code:'BUU',name:'BURAPHA',rank:'2'},away:{code:'CMU',name:'CHIANG MAI',rank:'5'}},
  event:{name:'Thailand University Baseball',info:'เกม 1 จาก 3'},
  layers:baseLayers,init:()=>({hs:3,as:2,inning:5,top:true,b:1,st:1,o:1,bases:[1,0,1]}),ctl:baseCtl,zero:{hs:0,as:0,inning:1,top:true,b:0,st:0,o:0,bases:[0,0,0]},fields:[]},
 softball:{name:'ซอฟต์บอล',bg:'bg-soft',
  rules:{innings:7,balls:4,strikes:3,outs:3},rf:baseRules,
  teams:{home:{code:'BUU',name:'BURAPHA',rank:'1'},away:{code:'TU',name:'THAMMASAT',rank:'10'}},
  event:{name:'National Championship',info:'Best of 3: Game 1'},
  layers:baseLayers,init:()=>({hs:4,as:8,inning:7,top:true,b:1,st:1,o:0,bases:[0,1,0]}),ctl:baseCtl,zero:{hs:0,as:0,inning:1,top:true,b:0,st:0,o:0,bases:[0,0,0]},fields:[]},
 volleyball:{name:'วอลเลย์บอล',bg:'bg-volley',
  rules:{bestOf:5,pts:25,last:15,by:2},
  rf:[['bestOf','จำนวนเซตสูงสุด','s',[[1,'1 เซต'],[3,'ชนะ 2 ใน 3'],[5,'ชนะ 3 ใน 5']]],['pts','แต้มต่อเซต','n',5,50],['last','แต้มเซตตัดสิน','n',5,50],['by','ต้องนำอย่างน้อย (แต้ม)','n',1,3]],
  teams:{home:{code:'BUU',name:'BURAPHA',rank:''},away:{code:'MU',name:'MAHIDOL',rank:''}},
  event:{name:'วอลเลย์บอลชิงแชมป์',info:'รอบชิงชนะเลิศ'},
  layers:[
    {id:'bar',name:'แถบสกอร์ (กลางล่าง)',x:477,y:970,r:(s,c)=>{const nm=(k,v)=>`<b class="vn" style="--c:var(--${v})">${k==='home'&&s.serve==='home'?'<i class="sv"></i>':''}${esc(c.teams[k].code)}${k==='away'&&s.serve==='away'?'<i class="sv"></i>':''}</b>`;
      return `<div class="vb">${logo(c,'home',58,'var(--h)')}${nm('home','h')}<span class="vs"><small>SETS</small><b>${s.hs}</b></span><b class="vp">${s.hp}</b><span class="vc">${logo(c,'comp',58,'var(--ac)')}</span><b class="vp">${s.ap}</b><span class="vs"><small>SETS</small><b>${s.as}</b></span>${nm('away','a')}${logo(c,'away',58,'var(--a)')}</div>`}},
    {id:'hist',name:'คะแนนรายเซต',x:477,y:820,on:false,r:(s,c)=>{const sets=[...s.hist,[s.hp,s.ap]];const row=(k,i)=>`<tr><td>${esc(c.teams[k].code)}</td>${sets.map(x=>`<td class="${x[i]>x[1-i]&&x!==sets.at(-1)?'w':''}">${x[i]}</td>`).join('')}</tr>`;return `<div class="vh"><table>${row('home',0)}${row('away',1)}</table></div>`}},
    pos(L_title,40,40),pos(L_lower,40,830,false)],
  init:()=>({hp:11,ap:9,hs:0,as:1,serve:'home',hist:[[21,25]],done:false,ln:'#7 ชัชวาล มั่นคง',li:'ตบ 14 แต้ม · บล็อก 3'}),
  zero:{hp:0,ap:0,hs:0,as:0,serve:'home',hist:[],done:false},
  ctl:[['แต้มเหย้า +1','vp','home'],['แต้มเยือน +1','vp','away'],['เหย้า −1','vm','home'],['เยือน −1','vm','away'],['|'],['สลับฝ่ายเสิร์ฟ','serve'],['เริ่มเซตนี้ใหม่','vreset']],
  fields:[['ln','Lower third บรรทัด 1'],['li','บรรทัด 2']]},
 cricket:{name:'คริกเก็ต',bg:'bg-cricket',
  rules:{overs:20,bpo:6,wkts:10,extra:1},
  rf:[['overs','จำนวนโอเวอร์ต่ออินนิ่ง','n',1,50],['bpo','ลูกต่อโอเวอร์','n',4,8],['wkts','วิกเก็ตที่ทำให้หมดอินนิ่ง','n',1,10],['extra','รันจาก Wide/No-ball','n',0,2]],
  teams:{home:{code:'BUU',name:'BURAPHA',rank:''},away:{code:'KU',name:'KASETSART',rank:''}},
  event:{name:'คริกเก็ตมหาวิทยาลัย',info:'T20 · นัดที่ 3'},
  layers:[
    {id:'board',name:'สกอร์บอร์ดคริกเก็ต (แถบล่าง)',x:40,y:930,r:(s,c,R)=>{
      const k=s.bat,o=k==='home'?'away':'home',vb=k==='home'?'h':'a',vo=o==='home'?'h':'a';
      const bt=i=>`<span class="bt">${s.sk===i?'<em>▶</em>':''}<b>${esc(s['n'+i])}</b><span>${s['r'+i]}<small>(${s['bb'+i]})</small></span></span>`;
      const chips=(s.over||[]).map(x=>`<i class="${x==='W'?'xw':x==='4'||x==='6'?'x4':/[a-z]/.test(x)?'xx':''}">${esc(x.toUpperCase())}</i>`).join('');
      return `<div class="ckx"><span class="lgc lg1">${logo(c,k,88,'var(--'+vb+')')}</span>
        <div class="tm" style="--c:var(--${vb})"><b>${esc(c.teams[k].code)}</b><b class="sc">${s.runs}-${s.wk}</b>${s.pp?'<i>P</i>':''}</div>
        <div class="r1"><b class="ov">${ckOv(s.balls,R.bpo)}</b>${bt(1)}${bt(2)}</div>
        <div class="bwl"><b>${esc(s.bn)}</b><span>${s.bw}-${s.br}<small>(${ckOv(s.bo,R.bpo)})</small></span></div>
        <span class="lgc lg2">${logo(c,o,88,'var(--'+vo+')')}</span>
        <div class="tm2" style="--c:var(--${vo})">${esc(c.teams[o].code)}</div>
        <div class="mid">${s.inn===2?ckLine(s,c,R):esc(c.event.name)}</div>
        <div class="to"><em>THIS OVER</em>${chips}</div></div>`}},
    pos(L_title,40,40,false),pos(L_lower,40,780,false)],
  init:()=>({pp:false,inn:1,bat:'home',target:0,runs:87,wk:2,balls:63,over:['1','4','•'],overDone:false,n1:'#7 สมชาย',r1:34,bb1:25,n2:'#11 ธนกร',r2:12,bb2:14,sk:1,bn:'#9 ปิยะ',bo:15,br:24,bw:1,ln:'#7 สมชาย ใจกล้า',li:'34 รัน จาก 25 ลูก · 4×4 1×6'}),
  zero:{pp:false,inn:1,bat:'home',target:0,runs:0,wk:0,balls:0,over:[],overDone:false,r1:0,bb1:0,r2:0,bb2:0,sk:1,bo:0,br:0,bw:0},
  ctl:[['0 (Dot)','ckr',0],['1','ckr',1],['2','ckr',2],['3','ckr',3],['4','ckr',4],['6','ckr',6],['|'],['Wide','ckwd'],['No-ball','cknb'],['Bye 1','ckbye',1],['Wicket','ckw'],['|'],['สลับผู้ตี','cksw'],['Powerplay เปิด/ปิด','ckpp'],['โบว์เลอร์ใหม่','ckbowl'],['จบอินนิ่ง','ckinn'],['ย้อนกลับ 1 ลูก','ckundo']],
  fields:[['n1','ผู้ตีคนที่ 1'],['n2','ผู้ตีคนที่ 2'],['bn','โบว์เลอร์'],['ln','Lower third บรรทัด 1'],['li','บรรทัด 2']]}
};

/* ---------- slow-motion replay graphic (full-screen layer, every sport) ---------- */
const REPLAY_D={obs:false,speed:50,dur:8,scene:'Replay',clip:'Replay Clip',back:true,hideBug:true};
const rpActive=s=>{const r=s&&s.replay;return !!(r&&r.on&&r.ms>0&&now()>=r.at&&now()<r.at+r.ms)};
const rpScore=(s,c)=>{const h=esc(c.teams.home.code),a=esc(c.teams.away.code);
  if('runs' in s)return `${esc(c.teams[s.bat].code)} ${s.runs}-${s.wk}`;
  if('hp' in s)return `${h} ${s.hp} – ${s.ap} ${a}`;
  return `${h} ${s.hs} – ${s.as} ${a}`};
const L_replay={id:'replay',name:'กราฟิก Slow Motion (เต็มจอ)',x:0,y:0,lock:true,r:(s,c)=>{
  if(!rpActive(s))return '';const r=s.replay,pct=Math.min(100,Math.round((now()-r.at)/r.ms*100));
  return `<div class="rpx"><i class="rpf"></i>
    <div class="rpb"><span><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M11 19 2 12l9-7v14Z"/><path d="M22 19l-9-7 9-7v14Z"/></svg>SLOW MOTION REPLAY</span><b>${Number(r.speed)||50}%</b></div>
    <div class="rpe">${logo(c,'comp',56,'var(--ac)')}<span>${esc(c.event.name)}</span></div>
    <div class="rpd"><b>${rpScore(s,c)}</b><i><u style="width:${pct}%"></u></i><span>REPLAY</span></div></div>`}};
for(const k in SP)if(!SP[k].layers.some(l=>l.id==='replay'))SP[k].layers.push(L_replay);

/* ---------- config + state ---------- */
const defLayers=k=>Object.fromEntries(SP[k].layers.map((l,i)=>[l.id,{x:l.x,y:l.y,s:1,on:l.on!==false,z:i+1,op:1,lock:!!l.lock}]));
const FONTS=[["'Barlow Condensed'",'Barlow Condensed'],["Oswald",'Oswald'],["Kanit",'Kanit (ไทย)'],["Prompt",'Prompt (ไทย)']];
const okImg=v=>typeof v==='string'&&/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/.test(v)?v:'';
/* ---------- custom layers: text, image/sponsor, ticker ---------- */
const hexOk=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
const rgba=(h,op)=>{h=hexOk(h,'#000000');const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${Math.max(0,Math.min(100,Number(op)??100))/100})`};
const num=(v,lo,hi,f)=>{v=Number(v);return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):f};
const FONT_OPTS=[['','ตามธีม'],...FONTS];
const ff=c=>FONTS.some(f=>f[0]===c.font)?`font-family:${c.font},Prompt,sans-serif;`:'';
const shadow=c=>c.shadow?'box-shadow:0 10px 28px #0007;':'box-shadow:none;';
/* colours: when "ใช้สีตามธีม" is on, theme variables win */
const pal=c=>c.useTheme?{bg:`var(--p)`,fg:'var(--t)',ac:'var(--ac)',lf:'var(--p2)'}:{bg:rgba(c.bg,c.bgOp),fg:hexOk(c.fg,'#ffffff'),ac:hexOk(c.ac,'#c9a227'),lf:hexOk(c.lf,'#111111')};
const STYLE_FIELDS=[['useTheme','ใช้สีตามธีม','check'],['bg','สีพื้นหลัง','color'],['bgOp','ความทึบพื้นหลัง','range',0,100,'%'],['fg','สีตัวอักษร','color'],['ac','สีเน้น/แถบป้าย','color'],['font','ฟอนต์','sel',FONT_OPTS],['radius','มุมโค้ง','range',0,60,'px'],['shadow','เงา','check']];
const STYLE_D={useTheme:false,bg:'#14171f',bgOp:92,fg:'#ffffff',ac:'#c9a227',lf:'#111111',font:'',radius:12,shadow:true};
const CUSTOM={
  text:{name:'ข้อความ',x:100,y:300,
    d:{...STYLE_D,title:'ขอบคุณผู้ชมทุกท่าน',sub:'ติดตามการแข่งขันได้ทุกวันเสาร์',ts:44,ss:28,align:'left',w:0,bar:true,upper:false,pad:18},
    fields:[['title','หัวเรื่อง','text',80],['sub','บรรทัดรอง','text',120],['ts','ขนาดหัวเรื่อง','range',20,120,'px'],['ss','ขนาดบรรทัดรอง','range',14,80,'px'],
      ['align','จัดข้อความ','sel',[['left','ชิดซ้าย'],['center','กึ่งกลาง'],['right','ชิดขวา']]],['w','ความกว้าง (0 = พอดีข้อความ)','range',0,1840,'px'],['pad','ระยะขอบใน','range',0,60,'px'],
      ['bar','แถบสีเน้นด้านซ้าย','check'],['upper','ตัวพิมพ์ใหญ่ทั้งหมด','check']],
    r:c=>{const p=pal(c);return `<div class="ctext" style="background:${p.bg};color:${p.fg};text-align:${['left','center','right'].includes(c.align)?c.align:'left'};${num(c.w,0,1840,0)?`width:${num(c.w,0,1840,0)}px;`:''}padding:${num(c.pad,0,60,18)}px ${num(c.pad,0,60,18)+12}px;border-radius:${num(c.radius,0,60,12)}px;border-left:${c.bar?`14px solid ${p.ac}`:'0'};${shadow(c)}${ff(c)}${c.upper?'text-transform:uppercase;':''}"><b style="font-size:${num(c.ts,20,120,44)}px">${esc(c.title)}</b>${c.sub?`<span style="font-size:${num(c.ss,14,80,28)}px">${esc(c.sub)}</span>`:''}</div>`}},
  image:{name:'รูป/สปอนเซอร์',x:1540,y:60,
    d:{...STYLE_D,imgs:[],cap:'',int:5,iw:300,box:false,pad:12,bg:'#ffffff',bgOp:100,fg:'#111111'},
    fields:[['cap','ข้อความกำกับ (เช่น SPONSORED BY)','text',40],['iw','ความกว้างรูป','range',40,900,'px'],['int','สลับรูปทุก (วินาที)','range',2,60,'s'],
      ['box','มีกรอบพื้นหลัง','check'],['pad','ระยะขอบใน','range',0,60,'px']],
    r:c=>{const imgs=(c.imgs||[]).filter(Boolean);const p=pal(c);
      if(!imgs.length)return `<div class="cph">อัปโหลดรูป</div>`;
      const i=Math.floor(now()/1000/num(c.int,2,60,5))%imgs.length;
      return `<div class="cimgw" style="${c.box?`background:${p.bg};padding:${num(c.pad,0,60,12)}px;`:''}border-radius:${num(c.radius,0,60,12)}px;${c.box?shadow(c):''}color:${p.fg};${ff(c)}">${c.cap?`<small>${esc(c.cap)}</small>`:''}<img class="cimg" style="width:${num(c.iw,40,900,300)}px" src="${esc(imgs[i])}" alt=""></div>`}},
  ticker:{name:'ข้อความวิ่ง',x:40,y:1000,
    d:{...STYLE_D,label:'ข่าวสาร',text:'ผลการแข่งขันรอบแรกจะประกาศหลังจบเกม\nขอเชิญชมพิธีมอบรางวัลเวลา 18:00 น.',dur:20,fs:30,h:64,w:1840,dir:'left',showLabel:true,lf:'#111111',radius:8},
    fields:[['label','ป้ายหัว','text',24],['text','ข้อความ (ขึ้นบรรทัดใหม่ = ข้อความถัดไป)','area',600],['showLabel','แสดงป้ายหัว','check'],
      ['dur','วินาทีต่อรอบ (น้อย = เร็ว)','range',5,120,'s'],['dir','ทิศทาง','sel',[['left','วิ่งไปซ้าย'],['right','วิ่งไปขวา']]],
      ['fs','ขนาดตัวอักษร','range',16,72,'px'],['h','ความสูงแถบ','range',36,140,'px'],['w','ความกว้างแถบ','range',300,1920,'px'],['lf','สีตัวอักษรป้ายหัว','color']],
    r:c=>{const p=pal(c);const msgs=String(c.text||'').split('\n').map(x=>x.trim()).filter(Boolean).map(esc).join(`<i style="color:${p.ac}"> ● </i>`);
      return `<div class="tick" style="width:${num(c.w,300,1920,1840)}px;height:${num(c.h,36,140,64)}px;background:${p.bg};color:${p.fg};border-radius:${num(c.radius,0,60,8)}px;${shadow(c)}${ff(c)}">${c.showLabel!==false&&c.label?`<span class="lab" style="background:${p.ac};color:${p.lf};font-size:${num(c.fs,16,72,30)}px">${esc(c.label)}</span>`:''}<div class="tk"><div style="font-size:${num(c.fs,16,72,30)}px;animation-duration:${num(c.dur,5,120,20)}s;animation-direction:${c.dir==='right'?'reverse':'normal'}">${msgs}</div></div></div>`}}
};
for(const t of Object.values(CUSTOM))t.fields=[...t.fields,...STYLE_FIELDS];
const custLayer=c=>({id:c.id,name:c.name,custom:c,r:()=>CUSTOM[c.type].r(c)});
const clone=o=>JSON.parse(JSON.stringify(o));
function defCfg(k){const d=SP[k];return{theme:{...PRESETS['บูรพา เทา-ทอง']},rules:{...d.rules},teams:clone(d.teams),event:{...d.event},logos:{home:'',away:'',comp:''},layers:defLayers(k),custom:[],font:"'Barlow Condensed'",replay:{...REPLAY_D}}}
function mergeCfg(d,s){
  const L={...d.layers};for(const[k,v]of Object.entries(s.layers||{}))if(v&&typeof v==='object')L[k]={...(L[k]||{s:1,on:true,z:50,op:1,lock:false}),...v};
  const custom=(Array.isArray(s.custom)?s.custom:d.custom).filter(c=>c&&CUSTOM[c.type]&&/^c[\w]+$/.test(c.id)).map(c=>{const o={...CUSTOM[c.type].d,...c};if(c.type==='image'){o.imgs=[...(Array.isArray(c.imgs)?c.imgs:[]),c.img].map(okImg).filter(Boolean).slice(0,8)}delete o.img;return o});
  for(const c of custom)if(!L[c.id])L[c.id]={x:CUSTOM[c.type].x,y:CUSTOM[c.type].y,s:1,on:true,z:50,op:1,lock:false};
  return{theme:{...d.theme,...s.theme},rules:{...d.rules,...s.rules},teams:{home:{...d.teams.home,...s.teams?.home},away:{...d.teams.away,...s.teams?.away}},event:{...d.event,...s.event},
    logos:Object.fromEntries(Object.keys(d.logos).map(k=>[k,okImg(s.logos?.[k])])),layers:L,custom,font:FONTS.some(f=>f[0]===s.font)?s.font:d.font,
    replay:{...d.replay,...(s.replay&&typeof s.replay==='object'?s.replay:{})}};
}

const C=window.SB_CONFIG||{};
const db=(window.supabase&&C.url&&C.key)?window.supabase.createClient(C.url,C.key,{auth:{persistSession:false},realtime:{worker:true,heartbeatIntervalMs:15000}}):null;
/* Align this device's clock to the database server so the studio and OBS show the same time. */
async function syncClock(){
  if(!db)return;
  try{let best=null;
    for(let i=0;i<3;i++){const t0=Date.now();const{data,error}=await db.rpc('sb_server_now');const t1=Date.now();
      if(error||data==null)continue;const rtt=t1-t0;if(!best||rtt<best.rtt)best={rtt,off:Number(data)+rtt/2-t1}}
    if(best)OFF=best.off;
  }catch(e){}
}
window.SBX={rpActive,REPLAY_D,esc,pad,PRESETS,CK,ms,freeze,go,fDown,fUp,perLabel,clockTxt,startPeriod,initials,logo,SP,defLayers,FONTS,okImg,CUSTOM,custLayer,clone,defCfg,mergeCfg,now,db,syncClock};
})();
