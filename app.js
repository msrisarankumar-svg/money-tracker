new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
{
const CATS={out:["Groceries","Rent or mortgage","Eating out","Transport","Fuel","Utilities","Laundry","Phone and internet","Health","Insurance","Shopping","Gym clothes","Electronic gadgets","Entertainment","Subscriptions","Travel","Education","Gifts and donations","Other"],
in:["Salary","Freelance","Interest","Dividends","Government payment","Refund","Gift","Other income"]};
const LS="fin.entries.v1";
const WED_END="2027-03-31";
let settings={};
const catsFor=t=>{const l=(settings.cats?.[t]||CATS[t]).filter(c=>c!=="Marriage");return t==="out"&&today()<=WED_END?["Marriage",...l]:l};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=new Intl.NumberFormat("en-AU",{style:"currency",currency:"AUD"});
const money=c=>fmt.format(c/100);
const pad=n=>String(n).padStart(2,"0");
const today=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
const ymOf=s=>s.slice(0,7);
const MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MF=["January","February","March","April","May","June","July","August","September","October","November","December"];
const shiftYM=(ym,k)=>{let [y,m]=ym.split("-").map(Number);m+=k;while(m<1){m+=12;y--}while(m>12){m-=12;y++}return y+"-"+pad(m)};
const ymLabel=ym=>{const [y,m]=ym.split("-");return MF[m-1]+" "+y};

let entries=[],store=null,col=null,pending=[],type="out",editId=null,lastDel=null,month=ymOf(today()),loaded=false,toastT;

function clean(d,id){const t=d.type==="in"?"in":"out";const a=Math.round(Number(d.amt));if(!Number.isFinite(a)||a<=0)return null;
  return{id:String(id||d.id),type:t,amt:a,cat:String(d.cat||"Other").slice(0,60),date:/^\d{4}-\d{2}-\d{2}$/.test(d.date)?d.date:today(),note:String(d.note||"").slice(0,200),ts:Number(d.ts)||0}}

function setType(t){type=t;$("tIn").setAttribute("aria-pressed",t==="in");$("tOut").setAttribute("aria-pressed",t==="out");
  const cur=$("cat").value,list=catsFor(t);$("cat").innerHTML=list.map(c=>`<option>${esc(c)}</option>`).join("");
  if(list.includes(cur))$("cat").value=cur;
  $("save").textContent=editId?"Save changes":(t==="in"?"Add income":"Add expense")}

const PAL=["#990f3d","#0d7680","#e07a1f","#5a4fcf","#c2185b","#3a8fb7","#8d6e63","#7a7a7a"];
const RM=matchMedia("(prefers-reduced-motion: reduce)");
let view="month",year=today().slice(0,4),catF="",dayF="",pick=null;
const inPer=d=>view==="month"?ymOf(d)===month:d.slice(0,4)===year;
const perLabel=()=>view==="month"?ymLabel(month):year;
const prevIn=d=>view==="month"?ymOf(d)===shiftYM(month,-1):d.slice(0,4)===String(+year-1);
function countUp(el,to,cls){const from=+(el.dataset.v||0);el.dataset.v=to;if(cls!==undefined)el.className=cls;
  if(RM.matches||from===to){el.textContent=money(to);return}const t0=performance.now();
  const step=t=>{const k=Math.min(1,(t-t0)/450),e=1-(1-k)**3;el.textContent=money(Math.round(from+(to-from)*e));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
const nice=v=>{const p=10**Math.floor(Math.log10(v)),n=v/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p};
const short=c=>{const d=c/100;return d>=1e6?"$"+(d/1e6).toFixed(1).replace(/\.0$/,"")+"m":d>=1e3?"$"+(d/1e3).toFixed(d>=1e4?0:1).replace(/\.0$/,"")+"k":"$"+Math.round(d)};
function spark(id,vals){const svg=$(id);if(!svg)return;const mn=Math.min(...vals),mx=Math.max(...vals),r=mx-mn||1;
  const pts=vals.map((v,i)=>[i/(vals.length-1)*100,27-((v-mn)/r)*24]);const d=pts.map(p=>p.map(n=>n.toFixed(1)).join(",")).join(" ");
  svg.innerHTML=`<polyline points="0,30 ${d} 100,30" class="area"></polyline><polyline points="${d}" class="ln"></polyline><circle cx="${pts[5][0]}" cy="${pts[5][1]}" r="2.6"></circle>`}
const inr=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0});
let fx=(()=>{try{return JSON.parse(localStorage.getItem("fin.fx")||"null")}catch{return null}})(),fxBusy=false;
async function getRate(force){if(fxBusy)return;if(!force&&fx&&Date.now()-fx.at<6*3600e3)return;fxBusy=true;$("uInr").textContent="Updating…";
  const src=[["https://api.frankfurter.dev/v1/latest?base=AUD&symbols=INR",j=>j.rates?.INR,j=>j.date],["https://api.frankfurter.app/latest?from=AUD&to=INR",j=>j.rates?.INR,j=>j.date],["https://open.er-api.com/v6/latest/AUD",j=>j.rates?.INR,j=>(j.time_last_update_utc||"").slice(5,16)]];
  for(const [u,r,d] of src){try{const res=await fetch(u,{referrerPolicy:"no-referrer",credentials:"omit"});if(!res.ok)continue;const j=await res.json();const v=Number(r(j));
    if(v>10&&v<500){fx={rate:v,day:String(d(j)||""),at:Date.now()};try{localStorage.setItem("fin.fx",JSON.stringify(fx))}catch{}break}}catch{}}
  fxBusy=false;render()}
function renderInr(balC,netC,lbl){const f=$("fInr");if(!f)return;
  if(!fx){f.textContent="₹ …";$("rInr").textContent="Rate not loaded";$("nInr").textContent="";$("uInr").textContent=navigator.onLine===false?"You're offline. Connect once to get the rate.":"";return}
  f.textContent=inr.format(balC/100*fx.rate);$("rInr").textContent="1 AUD = ₹"+fx.rate.toFixed(2);
  $("nInr").textContent=(netC>=0?"Left over ":"Overspent ")+lbl+": "+inr.format(Math.abs(netC)/100*fx.rate);
  const age=Date.now()-fx.at;$("uInr").textContent="Updated "+(age<36e5?"just now":new Date(fx.at).toLocaleString("en-AU",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}))+(fx.day?" · rate date "+fx.day:"")}
const DAY=864e5;
function backedUp(){try{localStorage.setItem("fin.backup",Date.now());localStorage.removeItem("fin.snooze")}catch{}$("bk").hidden=true}
function checkBackup(){try{let last=+localStorage.getItem("fin.backup")||0;if(!last){last=Date.now();localStorage.setItem("fin.backup",last)}
  const snooze=+localStorage.getItem("fin.snooze")||0,days=Math.floor((Date.now()-last)/DAY);
  $("bk").hidden=!(entries.length&&days>=30&&Date.now()>snooze);$("bkT").textContent=`It's been ${days} days since your last backup.`}catch{}}
function render(){
  const all=[...entries].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.ts-b.ts);
  let run=0;const bal={};for(const e of all){run+=e.type==="in"?e.amt:-e.amt;bal[e.id]=run}
  const per=all.filter(e=>inPer(e.date));
  const cur={in:0,out:0};for(const e of per)cur[e.type]+=e.amt;const net=cur.in-cur.out;
  const isNow=view==="month"?month===ymOf(today()):year===today().slice(0,4);
  const lbl=isNow?(view==="month"?"this month":"this year"):"in "+perLabel();
  countUp($("fBal"),run);countUp($("fIn"),cur.in);countUp($("fOut"),cur.out);countUp($("fNet"),net,net<0?"out":"in");
  const wed=entries.filter(e=>e.type==="out"&&e.cat==="Marriage").reduce((s,e)=>s+e.amt,0);
  {const P=[...Array(6)].map((_,i)=>view==="month"?shiftYM(month,i-5):String(+year+i-5));
   const key4=d=>view==="month"?ymOf(d):d.slice(0,4);const pv={};for(const p of P)pv[p]={in:0,out:0,bal:0};
   let rb=0;const lastP=P[5];
   for(const e of all){const k=key4(e.date);if(pv[k])pv[k][e.type]+=e.amt}
   for(const p of P){rb=0;for(const e of all){if(key4(e.date)<=p)rb+=e.type==="in"?e.amt:-e.amt}pv[p].bal=rb}
   const prevName=view==="month"?MN[+P[4].slice(5)-1]:P[4];
   const pct=(a,b)=>b?Math.round((a-b)/Math.abs(b)*100):null;
   const chipD=(id,a,b,goodUp,abs)=>{const el=$(id);if(abs){const d=a-b;el.textContent=(d>=0?"▲ ":"▼ ")+money(Math.abs(d))+" vs "+prevName;el.className="kd "+(d>=0?"good":"bad");return}
     const p=pct(a,b);if(p==null){el.textContent="No "+prevName+" data";el.className="kd";return}
     el.textContent=(p>0?"▲ ":p<0?"▼ ":"")+Math.abs(p)+"% vs "+prevName;el.className="kd "+(p===0?"":(p>0)===goodUp?"good":"bad")};
   const c5=pv[P[5]],c4=pv[P[4]];
   chipD("dBal",c5.bal,c4.bal,true,true);chipD("dIn",c5.in,c4.in,true);chipD("dOut",c5.out,c4.out,false);chipD("dNet",c5.in-c5.out,c4.in-c4.out,true,true);
   spark("sBal",P.map(p=>pv[p].bal));spark("sIn",P.map(p=>pv[p].in));spark("sOut",P.map(p=>pv[p].out));spark("sNet",P.map(p=>pv[p].in-pv[p].out));
   $("lBal").textContent="Balance, all time"}
  {const rc=[...entries].sort((a,b)=>b.ts-a.ts).slice(0,5);
   $("recent").innerHTML=rc.length?`<h3>Recently added</h3>`+rc.map(e=>{const d=new Date(e.date+"T00:00");return `<div class="rcl"><div><b class="${e.type}">${e.type==="in"?"+":"−"}${money(e.amt)}</b> ${esc(e.cat)}<small>${d.getDate()} ${MN[d.getMonth()]}${e.note?" · "+esc(e.note):""}</small></div><button class="sb" type="button" data-e="${esc(e.id)}">Edit</button><button class="sb del" type="button" data-d="${esc(e.id)}">Delete</button></div>`}).join(""):""}
  renderInr(run,net,lbl);renderGoal(net,view==="year");renderBudgets();renderQuick();
  $("wed").hidden=!(today()<=WED_END||wed);$("fWed").textContent=money(wed);
  $("lIn").textContent="Money in "+lbl;$("lOut").textContent="Money out "+lbl;$("lNet").textContent=(net<0?"Overspent ":"Left over ")+lbl;
  $("headline").textContent=!key?"Locked":!entries.length?"Start tracking your money":
    cur.in||cur.out?(net>=0?`You kept ${money(net)} ${lbl}`:`You spent ${money(-net)} more than you earned ${lbl}`):`Nothing logged ${lbl} yet`;
  $("mTitle").textContent=perLabel();$("vM").setAttribute("aria-pressed",view==="month");$("vY").setAttribute("aria-pressed",view==="year");
  $("now").hidden=isNow;
  // trend chart
  let cols;
  if(view==="month"){const [y,m]=month.split("-").map(Number),n=new Date(y,m,0).getDate();
    cols=[...Array(n)].map((_,i)=>({k:month+"-"+pad(i+1),lab:i+1,full:(i+1)+" "+MF[m-1],in:0,out:0}))}
  else cols=MN.map((s,i)=>({k:year+"-"+pad(i+1),lab:matchMedia("(max-width:600px)").matches?s[0]:s,full:MF[i]+" "+year,in:0,out:0}));
  const ix={};cols.forEach((c,i)=>ix[c.k]=i);
  for(const e of per){const k=view==="month"?e.date:ymOf(e.date);if(k in ix)cols[ix[k]][e.type]+=e.amt}
  const max=nice(Math.max(1,...cols.map(c=>Math.max(c.in,c.out))));
  $("yTop").textContent=short(max);$("yMid").textContent=short(max/2);
  $("trendT").textContent=view==="month"?"Day by day":"Month by month";
  const ch=$("chart");ch.style.gridTemplateColumns=`repeat(${cols.length},minmax(0,1fr))`;$("mlab").style.gridTemplateColumns=ch.style.gridTemplateColumns;
  ch.innerHTML=cols.map((c,i)=>`<button class="mon${pick===c.k?" sel":""}${c.k===today()||c.k===ymOf(today())?" now":""}" data-i="${i}" aria-label="${c.full}: in ${money(c.in)}, out ${money(c.out)}"><i class="a" data-h="${c.in/max*100}"></i><i class="b" data-h="${c.out/max*100}"></i></button>`).join("");
  $("mlab").innerHTML=cols.map((c,i)=>`<span>${view==="year"||i===0||(i+1)%5===0?c.lab:""}</span>`).join("");
  for(const el of ch.querySelectorAll("[data-h]")){el.style.height="0%";const h=el.dataset.h+"%";RM.matches?el.style.height=h:requestAnimationFrame(()=>requestAnimationFrame(()=>el.style.height=h))}
  ch._cols=cols;
  {const tip=$("tip"),pi=cols.findIndex(c=>c.k===pick);tip.hidden=pi<0;
   if(pi>=0){const c=cols[pi];tip.innerHTML=`<b>${esc(c.full)}</b><span class="in">In ${money(c.in)}</span><span class="out">Out ${money(c.out)}</span>`;
     const x=(pi+.5)/cols.length*100;tip.style.left=Math.min(82,Math.max(18,x))+"%"}}
  // calendar
  {const cal=$("cal");const sp={},inc={};for(const e of per){const k=view==="month"?e.date:ymOf(e.date);if(e.type==="out")sp[k]=(sp[k]||0)+e.amt;else inc[k]=1}
   const mx=Math.max(1,...Object.values(sp));let html="";
   if(view==="month"){const [y,m]=month.split("-").map(Number),n=new Date(y,m,0).getDate(),off=(new Date(y,m-1,1).getDay()+6)%7;
     html=["M","T","W","T","F","S","S"].map(d=>`<span class="dh">${d}</span>`).join("")+"<span></span>".repeat(off)+
       [...Array(n)].map((_,i)=>{const k=month+"-"+pad(i+1),v=sp[k]||0;return `<button class="day${dayF===k?" on":""}${k===today()?" td":""}${inc[k]?" inc":""}" data-k="${k}" data-p="${v?Math.round(15+v/mx*85):0}" aria-label="${i+1} ${MF[m-1]}: spent ${money(v)}">${i+1}</button>`}).join("");
     cal.className="cal";$("calT").textContent="Spending calendar"}
   else{html=MN.map((s,i)=>{const k=year+"-"+pad(i+1),v=sp[k]||0;return `<button class="day mtile${inc[k]?" inc":""}" data-m="${k}" data-p="${v?Math.round(15+v/mx*85):0}" aria-label="${MF[i]}: spent ${money(v)}"><span>${s}</span><small>${v?short(v):""}</small></button>`}).join("");
     cal.className="cal yr";$("calT").textContent="Spending by month"}
   cal.innerHTML=html;for(const el of cal.querySelectorAll("[data-p]")){const p=+el.dataset.p;el.style.background=p?`color-mix(in srgb, var(--out) ${p}%, var(--field))`:"";if(p>55)el.classList.add("dk")}
   const top=Object.entries(sp).sort((a,b)=>b[1]-a[1])[0];
   $("calN").textContent=top?(view==="month"?`Biggest day: ${+top[0].slice(8)} ${MN[+top[0].slice(5,7)-1]}, ${money(top[1])}. Tap a day to see its entries.`:`Biggest month: ${MF[+top[0].slice(5)-1]}, ${money(top[1])}. Tap a month to open it.`):"Darker means more spent. Dots mark days with income."}
  const pc=cols.find(c=>c.k===pick);
  $("readout").innerHTML=pc?`<b>${esc(pc.full)}</b> <span class="in">in ${money(pc.in)}</span> <span class="out">out ${money(pc.out)}</span>${view==="year"?` <button class="ib" id="openM" data-m="${pc.k}">Open this month</button>`:""}`:`Tap a bar for details.`;
  // donut
  const cs={};for(const e of per)if(e.type==="out")cs[e.cat]=(cs[e.cat]||0)+e.amt;
  let cl=Object.entries(cs).sort((a,b)=>b[1]-a[1]);
  if(cl.length>8){const rest=cl.slice(7).reduce((s,x)=>s+x[1],0);cl=[...cl.slice(0,7),["All others",rest]]}
  const tot=cur.out||1,C=2*Math.PI*48;let off=0;
  $("donut").innerHTML=`<circle cx="60" cy="60" r="48" class="track"></circle>`+cl.map(([c,v],i)=>{const len=v/tot*C;const s=`<circle cx="60" cy="60" r="48" class="seg${catF&&catF!==c?" dim":""}" data-c="${esc(c)}" data-col="${PAL[i%8]}" data-da="${Math.max(0,len-1.5)} ${C}" data-do="${-off}"></circle>`;off+=len;return s}).join("");
  for(const el of $("donut").querySelectorAll(".seg")){el.style.stroke=el.dataset.col;el.style.strokeDasharray=el.dataset.da;el.style.strokeDashoffset=el.dataset.do}
  const fc=catF&&cs[catF]!=null;$("dTot").textContent=money(fc?cs[catF]:cur.out);$("dLab").textContent=fc?catF:"spent";
  $("legend").innerHTML=cl.length?cl.map(([c,v],i)=>`<button class="lg${catF===c?" on":""}" data-c="${esc(c)}"><i data-col="${PAL[i%8]}"></i><span>${esc(c)}</span><b>${v/tot<0.01?"<1":Math.round(v/tot*100)}%</b></button>`).join(""):`<p class="empty">No spending in ${esc(perLabel())}.</p>`;
  for(const el of $("legend").querySelectorAll("[data-col]"))el.style.background=el.dataset.col;
  // meter + stats
  const rate=cur.in?net/cur.in:null;
  $("meterFill").style.width=(rate==null?0:Math.max(0,Math.min(1,rate))*100)+"%";$("meterFill").className=rate!=null&&rate<0?"neg":"";
  $("meterTxt").textContent=rate==null?(cur.out?"No income logged yet, so there's nothing to compare against.":"Add income to see how much you keep."):rate>=0?`You kept ${Math.round(rate*100)}% of what came in.`:`You spent ${Math.round(-rate*100)}% more than came in.`;
  const days=view==="month"?(isNow?+today().slice(8):cols.length):(isNow?Math.ceil((new Date()-new Date(+year,0,1))/864e5):(+year%4?365:366));
  const big=per.filter(e=>e.type==="out").sort((a,b)=>b.amt-a.amt)[0];
  const prevOut=all.filter(e=>e.type==="out"&&prevIn(e.date)).reduce((s,e)=>s+e.amt,0);
  const chg=prevOut?Math.round((cur.out-prevOut)/prevOut*100):null;
  const st=[["Average spend a day",money(Math.round(cur.out/Math.max(1,days)))],["Biggest expense",big?money(big.amt)+" · "+big.cat:"None"],
    [view==="month"?"Spending vs last month":"Spending vs last year",chg==null?"No data":(chg>0?"▲ "+chg+"% more":chg<0?"▼ "+(-chg)+"% less":"Same")],["Entries",String(per.length)]];
  $("stats").innerHTML=st.map(([k,v],i)=>`<div><span>${k}</span><b class="${i===2&&chg!=null?(chg>0?"out":"in"):""}">${esc(v)}</b></div>`).join("");
  // rows
  const q=$("q").value.trim().toLowerCase(),ft=$("ft").value;
  $("chip").hidden=!catF&&!dayF;$("chipT").textContent=[catF,dayF?+dayF.slice(8)+" "+MN[+dayF.slice(5,7)-1]:""].filter(Boolean).join(" on ");
  const rows=per.filter(e=>(!ft||e.type===ft)&&(!dayF||e.date===dayF)&&(!catF||e.cat===catF||(catF==="All others"&&!cl.slice(0,7).some(x=>x[0]===e.cat)&&e.type==="out"))&&(!q||(e.note+" "+e.cat).toLowerCase().includes(q))).reverse();
  $("rows").innerHTML=rows.map(e=>{const d=new Date(e.date+"T00:00");
    return `<tr><td>${d.getDate()} ${MN[d.getMonth()]}</td><td>${esc(e.cat)}${e.note?`<small>${esc(e.note)}</small>`:""}</td><td class="n ${e.type}">${e.type==="in"?"+":"−"}${money(e.amt)}</td><td class="n">${money(bal[e.id])}</td><td class="n"><button class="ib" data-e="${esc(e.id)}" aria-label="Edit ${esc(e.cat)} ${money(e.amt)}">Edit</button><button class="ib del" data-d="${esc(e.id)}" aria-label="Delete ${esc(e.cat)} ${money(e.amt)}">Delete</button></td></tr>`}).join("");
  const em=$("empty");em.hidden=!!rows.length;
  em.textContent=!loaded?"Loading your entries…":!entries.length?"No entries yet. Add your first income or expense using the form.":q||ft||catF||dayF?"Nothing matches those filters.":"No entries in "+perLabel()+".";
}
/* sound */
let actx=null,sMode=localStorage.getItem("fin.sound2")||(localStorage.getItem("fin.sound")==="off"?"off":"voice"),soundOn=sMode!=="off",primed=false;
const SM={voice:"Voice on",cartoon:"Cartoon voice",chime:"Chime only",off:"Sound off"};const isVoice=()=>sMode==="voice"||sMode==="cartoon";
function setSoundBtn(){$("snd").textContent=SM[sMode];$("snd").setAttribute("aria-pressed",soundOn)}
const LINES={in:["Payment received. {a}.","Payment received. {a}. Cha-ching!","Payment received. {a}. Money is coming in, nice one!","Payment received. {a}. Look at you go!"],
  out:["{a} debited.","{a} debited. Your wallet felt that one.","{a} debited. Bye bye, money!","{a} debited. Spend wisely, legend."]};
const spoken=c=>{const d=Math.floor(c/100),ct=c%100;return d.toLocaleString("en-AU")+" dollar"+(d===1?"":"s")+(ct?" and "+ct+" cent"+(ct===1?"":"s"):"")};
const TOON={in:["Yay yay! Payment received! {a}!","Woo hoo! {a} received! Zappy zap!","Ooh ooh! Payment received! {a}! So shiny!"],
  out:["Uh oh! {a} debited!","Oh no no! {a} debited! Bzzt!","Eek! {a} debited! Bye bye coins!"]};
function zap(kind){try{const c=ctx(),t=c.currentTime+0.01;if(kind==="in"){tone(1200,t,0.08,"square",0.05,2400);tone(1800,t+0.07,0.1,"square",0.05,3200)}else{tone(900,t,0.15,"sawtooth",0.04,300)}}catch{}}
let voice=null;
function pickVoice(){try{const vs=speechSynthesis.getVoices();const pref=["Karen","Samantha","Lee","Daniel","Moira","Catherine"];
  voice=vs.find(v=>/en[-_]AU/.test(v.lang)&&v.localService)||pref.map(n=>vs.find(v=>v.name.startsWith(n))).find(Boolean)||vs.find(v=>/^en/.test(v.lang))||null}catch{}}
if(window.speechSynthesis){pickVoice();speechSynthesis.addEventListener?.("voiceschanged",pickVoice)}
function say(e,extra){if(!isVoice()||!window.speechSynthesis)return false;const toon=sMode==="cartoon";try{
  if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel();
  if(!voice)pickVoice();const l=LINES[e.type];
  const L=toon?TOON[e.type]:l;const u=new SpeechSynthesisUtterance(L[Math.floor(Math.random()*L.length)].replace("{a}",spoken(e.amt))+(extra?" "+(sMode==="cartoon"?"Eek! ":"")+extra.replace(/\$([\d,]+)\.(\d\d)/g,(m,d,c)=>spoken(Math.round(parseFloat(d.replace(/,/g,"")+"."+c)*100))):""));
  u.lang=voice?.lang||"en-AU";if(voice)u.voice=voice;u.rate=toon?1.2:0.98;u.pitch=toon?2:1;u.volume=1;if(toon)zap(e.type);
  let started=false;u.onstart=()=>started=true;
  setTimeout(()=>{if(!started&&!speechSynthesis.speaking)toast("The voice didn't play. Check the silent switch is off and the volume is up.")},2500);
  speechSynthesis.resume?.();speechSynthesis.speak(u);return true}catch{return false}}
let alertT;
function showAlert(e,warn){const el=$("alert");el.className="alert "+e.type;$("aT").textContent=e.type==="in"?"Payment received":"Debited";
  $("aS").textContent=warn||e.cat+(e.note?" · "+e.note:"");el.classList.toggle("warn",!!warn);$("aA").textContent=(e.type==="in"?"+":"−")+money(e.amt);
  $("aIc").innerHTML=e.type==="in"?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':'<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
  el.hidden=false;el.classList.remove("show");void el.offsetWidth;el.classList.add("show");clearTimeout(alertT);alertT=setTimeout(()=>el.classList.remove("show"),5000);el.dataset.id=e.id}
function tone(f,t0,d,typ,vol,f2){const o=actx.createOscillator(),g=actx.createGain();o.type=typ;o.frequency.setValueAtTime(f,t0);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+d);
  g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+0.015);g.gain.exponentialRampToValueAtTime(0.0001,t0+d);o.connect(g).connect(actx.destination);o.start(t0);o.stop(t0+d+0.02)}
function ctx(){if(!actx){actx=new (window.AudioContext||window.webkitAudioContext)();
  try{if(navigator.audioSession)navigator.audioSession.type="playback"}catch{}}
  if(actx.state!=="running")actx.resume?.();return actx}
// iPhone only allows sound after a tap: wake the audio on the first touch, with a silent blip
addEventListener("pointerdown",function wake(){try{if(!soundOn)return;if(isVoice()){if(!primed&&window.speechSynthesis){primed=true;const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u)}return}const c=ctx();const b=c.createBuffer(1,1,22050),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0)}catch{}},{passive:true});
async function play(kind){if(!soundOn)return;try{const c=ctx();if(c.state!=="running")await Promise.race([c.resume(),new Promise(r=>setTimeout(r,300))]);
  const t=c.currentTime+0.02;
  if(kind==="in"){tone(988,t,0.12,"square",0.12);tone(1319,t+0.09,0.35,"square",0.12);tone(2637,t+0.09,0.25,"sine",0.06)}
  else{tone(660,t,0.18,"triangle",0.25,520);tone(440,t+0.14,0.3,"triangle",0.22,330)}}catch{}}
function floatAmt(e){const s=document.createElement("span");s.className="float "+e.type;s.textContent=(e.type==="in"?"+":"−")+money(e.amt);$("save").parentElement.appendChild(s);
  setTimeout(()=>s.remove(),1300);const f=$(e.type==="in"?"fIn":"fOut");const uc=f.closest(".uc");if(uc){uc.classList.remove("pulse");void uc.offsetWidth;uc.classList.add("pulse")}}

function toast(t,undo){$("tmsg").textContent=t;$("undo").hidden=!undo;$("toast").style.display="flex";clearTimeout(toastT);toastT=setTimeout(()=>$("toast").style.display="none",6000)}

function resetForm(){editId=null;$("delE").hidden=true;$("formTitle").textContent="Add an entry";$("cancel").hidden=true;$("amt").value="";$("note").value="";$("date").value=today();setType(type)}

$("tIn").onclick=()=>setType("in");$("tOut").onclick=()=>setType("out");
$("f").addEventListener("submit",ev=>{ev.preventDefault();
  const a=Math.round(parseFloat($("amt").value.replace(/[$,\s]/g,""))*100);
  if(!Number.isFinite(a)||a<=0){$("amt").focus();toast("Enter an amount above zero");return}
  const old=editId&&entries.find(x=>x.id===editId);
  const e={id:editId||("e"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)),type,amt:a,cat:$("cat").value,date:$("date").value||today(),note:$("note").value.trim(),ts:old?old.ts:Date.now()};
  if(!old){const w=budgetWarn(e);if(!say(e,w))play(e.type);floatAmt(e);showAlert(e,w)}else toast("Entry updated");put(e);month=ymOf(e.date);year=e.date.slice(0,4);resetForm();$("amt").focus()});
$("cancel").onclick=resetForm;
$("delE").onclick=()=>{const e=entries.find(x=>x.id===editId);if(!e)return;lastDel=e;resetForm();del(e.id);toast("Entry deleted",true)};
const rowAct=ev=>{const b=ev.target.closest("button");if(!b)return;
  if(b.dataset.d){const e=entries.find(x=>x.id===b.dataset.d);if(!e)return;lastDel=e;del(e.id);toast("Entry deleted",true)}
  if(b.dataset.e){const e=entries.find(x=>x.id===b.dataset.e);if(!e)return;editId=e.id;setType(e.type);if(![...$("cat").options].some(o=>o.value===e.cat))$("cat").insertAdjacentHTML("afterbegin",`<option>${esc(e.cat)}</option>`);$("cat").value=e.cat;$("amt").value=(e.amt/100).toFixed(2);$("date").value=e.date;$("note").value=e.note;
    $("formTitle").textContent="Edit entry";$("cancel").hidden=false;$("delE").hidden=false;$("f").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});$("amt").focus()}};
$("rows").addEventListener("click",rowAct);$("recent").addEventListener("click",rowAct);
$("undo").onclick=()=>{if(lastDel){play(lastDel.type);put(lastDel);lastDel=null}$("toast").style.display="none"};
$("chart").addEventListener("click",ev=>{const b=ev.target.closest(".mon");if(!b)return;const k=$("chart")._cols[+b.dataset.i].k;pick=pick===k?null:k;render()});
$("readout").addEventListener("click",ev=>{const b=ev.target.closest("#openM");if(b){month=b.dataset.m;view="month";pick=null;render()}});
const go=k=>{pick=null;dayF="";if(view==="month")month=shiftYM(month,k);else year=String(+year+k);render()};
$("prev").onclick=()=>go(-1);$("next").onclick=()=>go(1);
$("now").onclick=()=>{dayF="";month=ymOf(today());year=today().slice(0,4);pick=null;render()};
$("vM").onclick=()=>{if(view!=="month"){view="month";if(month.slice(0,4)!==year)month=year===today().slice(0,4)?ymOf(today()):year+"-01";pick=null;render()}};
$("vY").onclick=()=>{if(view!=="year"){view="year";year=month.slice(0,4);pick=null;render()}};
const pickCat=c=>{catF=catF===c?"":c;render();if(catF)$("rows").closest(".card").scrollIntoView({behavior:RM.matches?"auto":"smooth",block:"start"})};
$("legend").addEventListener("click",ev=>{const b=ev.target.closest(".lg");if(b)pickCat(b.dataset.c)});
$("donut").addEventListener("click",ev=>{const c=ev.target.closest(".seg");if(c)pickCat(c.dataset.c)});
document.querySelector(".kpis").addEventListener("click",ev=>{const c=ev.target.closest(".uc");if(c){c.classList.toggle("flip");c.setAttribute("aria-pressed",c.classList.contains("flip"))}});
document.querySelector(".kpis").addEventListener("keydown",ev=>{if((ev.key==="Enter"||ev.key===" ")&&ev.target.matches(".uc")){ev.preventDefault();ev.target.click()}});
$("refInr").addEventListener("click",ev=>{ev.stopPropagation();getRate(true)});
$("bkNow").onclick=()=>$("share").click();$("bkLater").onclick=()=>{try{localStorage.setItem("fin.snooze",Date.now()+3*DAY)}catch{}$("bk").hidden=true};
$("aUndo").onclick=()=>{const id=$("alert").dataset.id,e=entries.find(x=>x.id===id);$("alert").classList.remove("show");if(!e)return;lastDel=e;del(id);toast("Entry removed",true)};
$("chipX").onclick=()=>{catF="";dayF="";render()};
$("cal").addEventListener("click",ev=>{const b=ev.target.closest(".day");if(!b)return;
  if(b.dataset.m){month=b.dataset.m;view="month";pick=null;dayF="";return render()}
  dayF=dayF===b.dataset.k?"":b.dataset.k;render();if(dayF)$("rows").closest(".card").scrollIntoView({behavior:RM.matches?"auto":"smooth",block:"start"})});
$("snd").onclick=()=>{sMode={voice:"cartoon",cartoon:"chime",chime:"off",off:"voice"}[sMode]||"voice";soundOn=sMode!=="off";try{localStorage.setItem("fin.sound2",sMode)}catch{}setSoundBtn();if(soundOn){if(!say({type:"in",amt:420000}))play("in")}};setSoundBtn();
$("q").addEventListener("input",render);$("ft").addEventListener("change",render);
function csv(){const c=v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  return "Date,Type,Category,Amount,Note\n"+[...entries].sort((a,b)=>a.date<b.date?-1:1).map(e=>[e.date,e.type==="in"?"Income":"Expense",e.cat,(e.type==="in"?"":"-")+(e.amt/100).toFixed(2),e.note].map(c).join(",")).join("\n")}
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(csv());backedUp();toast("Copied "+entries.length+" entries as CSV")}catch{toast("Your browser blocked copying")}};

const DK="fin.vault.v1",AK="fin.auth.v1",LOCK_AFTER=60000;
let key=null,saving=Promise.resolve(),hiddenAt=0;
const te=new TextEncoder(),td=new TextDecoder();
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const getAuth=()=>{try{return JSON.parse(localStorage.getItem(AK)||"null")}catch{return null}};
async function doPersist(){if(!key)return;
  try{const iv=rand(12);const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,te.encode(JSON.stringify({v:2,entries,settings})));
    localStorage.setItem(DK,JSON.stringify({v:1,iv:b64(iv),ct:b64(ct)}))}
  catch{status("Couldn't save on this phone. Check that storage isn't full.")}}
const persist=()=>saving=saving.then(doPersist);
async function decryptAll(k){const raw=localStorage.getItem(DK);if(!raw)return[];const o=JSON.parse(raw);
  const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(o.iv)},k,unb64(o.ct));
  const o2=JSON.parse(td.decode(pt));const arr=Array.isArray(o2)?o2:o2.entries||[];settings=Array.isArray(o2)?{}:o2.settings||{};cfg();
  return arr.map(d=>clean(d)).filter(Boolean)}
function put(e){const i=entries.findIndex(x=>x.id===e.id);if(i<0)entries.push(e);else entries[i]=e;persist();render()}
function del(id){entries=entries.filter(x=>x.id!==id);persist();render()}
function status(t){$("status").textContent=t}

/* ---- Face ID passkey (WebAuthn PRF) ---- */
async function prfKey(credId,salt){
  const a=await navigator.credentials.get({publicKey:{challenge:rand(32),allowCredentials:[{type:"public-key",id:credId}],userVerification:"required",timeout:120000,extensions:{prf:{eval:{first:salt}}}}});
  const r=a.getClientExtensionResults().prf?.results?.first;if(!r)return null;
  const base=await crypto.subtle.importKey("raw",r,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:new Uint8Array(32),info:te.encode("money-tracker-v1")},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
async function pinKey(pin,salt,iter){
  const base=await crypto.subtle.importKey("raw",te.encode(pin),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:iter},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}

const lk=$("lock");
function lockMsg(t,bad){$("lmsg").textContent=t;$("lmsg").className=bad?"bad":""}
function showLock(){
  const a=getAuth();lk.hidden=false;document.body.classList.add("locked");
  $("setup").hidden=!!a;$("unlockBox").hidden=!a;$("pinRow").hidden=!(a&&a.mode==="pin");$("unlockBtn").textContent=a&&a.mode==="pin"?"Unlock":"Unlock with Face ID";
  $("eraseBox").hidden=true;lockMsg(a?"Locked. Your entries are encrypted on this phone.":"Set up how you'll unlock this app.")}
function lock(){key=null;entries=[];settings={};editId=null;resetForm();$("q").value="";render();$("lpin").value="";showLock()}
async function opened(k){key=k;entries=await decryptAll(k);loaded=true;lk.hidden=true;document.body.classList.remove("locked");
  const a=getAuth();status(a.mode==="passkey"?"Encrypted on this phone, unlocked with Face ID. Locks after 1 minute away.":"Encrypted on this phone, unlocked with your passcode. Locks after 1 minute away.");
  month=ymOf(today());year=today().slice(0,4);view="month";catF="";pick=null;render();renderManage();runRecurring();navigator.storage?.persist?.();getRate();checkBackup()}

const prfToKey=async r=>{const base=await crypto.subtle.importKey("raw",r,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:new Uint8Array(32),info:te.encode("money-tracker-v1")},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])};
const faceErr=(e,what)=>e?.name==="NotAllowedError"?`Face ID didn't go through (cancelled, timed out or not recognised). Tap ${what} to try again.`:
  e?.name==="InvalidStateError"?"This phone already has a passkey for this app. Tap Unlock instead.":
  e?.message==="noprf"?"This phone's passkeys can't lock data (needs iOS 18 or later). Use a passcode instead.":`Face ID had a problem (${e?.name||"error"}). Tap ${what} to try again.`;
let pendingSetup=null;
async function finishSetup(credId,salt,k){
  localStorage.setItem(AK,JSON.stringify({mode:"passkey",cred:b64(credId),salt:b64(salt)}));pendingSetup=null;
  key=k;entries=[];await doPersist();await opened(k)}
$("setPasskey").onclick=async()=>{
  if(!window.PublicKeyCredential){lockMsg("This browser can't use passkeys. Use a passcode instead.",true);return}
  try{
    if(pendingSetup){const {id,salt}=pendingSetup;const k=await prfKey(id,salt);if(!k)throw new Error("noprf");return finishSetup(id,salt,k)}
    lockMsg("Look at your phone to set up Face ID.");const salt=rand(32);
    const cred=await navigator.credentials.create({publicKey:{challenge:rand(32),rp:{name:"Money tracker"},user:{id:rand(16),name:"Money tracker",displayName:"Money tracker"},
      pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],timeout:120000,
      authenticatorSelection:{authenticatorAttachment:"platform",residentKey:"required",requireResidentKey:true,userVerification:"required"},extensions:{prf:{eval:{first:salt}}}}});
    const ext=cred.getClientExtensionResults().prf;
    if(ext?.results?.first)return finishSetup(cred.rawId,salt,await prfToKey(ext.results.first));
    if(ext&&ext.enabled===false)throw new Error("noprf");
    // iPhone needs a second Face ID check, and it must come from a fresh tap
    pendingSetup={id:cred.rawId,salt};$("setPasskey").textContent="Finish setup with Face ID";
    lockMsg("Almost done. Tap Finish setup to confirm with Face ID once more.")}
  catch(e){lockMsg(faceErr(e,pendingSetup?"Finish setup":"Use Face ID"),true)}};
$("setPin").onclick=async()=>{const p=$("spin").value.trim();
  if(!/^\d{6,}$/.test(p)){lockMsg("Use at least 6 digits.",true);return}
  lockMsg("Securing…");const salt=rand(16),iter=600000;const k=await pinKey(p,salt,iter);
  localStorage.setItem(AK,JSON.stringify({mode:"pin",salt:b64(salt),iter}));$("spin").value="";
  key=k;entries=[];await doPersist();await opened(k)};
$("unlockBtn").onclick=async()=>{const a=getAuth();if(!a)return showLock();
  const fails=+(localStorage.getItem("fin.fails")||0),until=+(localStorage.getItem("fin.wait")||0);
  if(a.mode==="pin"&&Date.now()<until){lockMsg("Too many tries. Wait "+Math.ceil((until-Date.now())/1000)+" seconds.",true);return}
  try{let k;
    if(a.mode==="passkey"){lockMsg("Look at your phone…");k=await prfKey(unb64(a.cred),unb64(a.salt));if(!k)throw new Error("noprf")}
    else{lockMsg("Checking…");k=await pinKey($("lpin").value.trim(),unb64(a.salt),a.iter)}
    await decryptAll(k);localStorage.removeItem("fin.fails");$("lpin").value="";await opened(k)}
  catch(e){if(a.mode==="passkey"){lockMsg(faceErr(e,"Unlock"),true);return}
    const f=fails+1;localStorage.setItem("fin.fails",f);if(f>=5)localStorage.setItem("fin.wait",Date.now()+Math.min(3600,30*2**(f-5))*1000);
    lockMsg(a.mode==="pin"?"Wrong passcode.":"Couldn't unlock with that passkey.",true)}};
$("lpin").addEventListener("keydown",e=>{if(e.key==="Enter")$("unlockBtn").click()});
$("forgot").onclick=()=>{$("eraseBox").hidden=false;$("etext").value="";$("etext").focus()};
$("eraseBtn").onclick=()=>{if($("etext").value.trim().toUpperCase()!=="ERASE"){lockMsg("Type ERASE to confirm.",true);return}
  for(const k of [DK,AK,"fin.fails","fin.wait"])localStorage.removeItem(k);lock();lockMsg("Everything was erased. Set up the app again.")};
$("lockBtn").onclick=lock;
document.addEventListener("visibilitychange",()=>{if(document.hidden)hiddenAt=Date.now();else if(key&&Date.now()-hiddenAt>LOCK_AFTER)lock()});

/* ---- CSV import / export ---- */
function parseCSV(t){const rows=[];let r=[],f="",q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"')q=true;else if(c===","){r.push(f);f=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;r.push(f);rows.push(r);r=[];f=""}else f+=c}
  if(f||r.length){r.push(f);rows.push(r)}return rows.filter(x=>x.some(v=>v.trim()))}
function importCSV(text){const rows=parseCSV(text);if(!rows.length)return toast("Nothing to import");
  const h=rows[0].map(x=>x.trim().toLowerCase()),ix=n=>h.indexOf(n);
  if(ix("date")<0||ix("amount")<0)return toast("The first line needs Date and Amount headings");
  const seen=new Set(entries.map(e=>[e.date,e.type,e.amt,e.cat,e.note].join("|")));let n=0;
  for(const r of rows.slice(1)){const raw=parseFloat(String(r[ix("amount")]||"").replace(/[$,\s]/g,""));if(!Number.isFinite(raw)||raw===0)continue;
    const ty=ix("type")>=0?String(r[ix("type")]).toLowerCase():"";const t=ty.startsWith("inc")?"in":ty.startsWith("exp")?"out":raw>0?"in":"out";
    const d=String(r[ix("date")]||"").trim();const m=d.match(/^(\d{4})-(\d{2})-(\d{2})$/)||d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(!m)continue;
    const date=m[0].includes("/")?m[3]+"-"+pad(m[2])+"-"+pad(m[1]):d;
    const e=clean({id:"e"+Date.now().toString(36)+Math.random().toString(36).slice(2,7),type:t,amt:Math.round(Math.abs(raw)*100),cat:ix("category")>=0?r[ix("category")]:"Other",date,note:ix("note")>=0?r[ix("note")]:"",ts:Date.now()+n});
    const sig=[e.date,e.type,e.amt,e.cat,e.note].join("|");if(seen.has(sig))continue;seen.add(sig);entries.push(e);n++}
  persist();render();toast(n?`Imported ${n} entr${n===1?"y":"ies"}`:"No new entries found (duplicates are skipped)")}
$("impBtn").onclick=()=>{importCSV($("imptext").value);$("imptext").value=""};
$("impFile").onchange=async ev=>{const f=ev.target.files[0];if(f)importCSV(await f.text());ev.target.value=""};
$("share").onclick=async()=>{const file=new File([csv()],"income-and-expenses.csv",{type:"text/csv"});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});backedUp()}catch{}return}
  const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=file.name;a.click();backedUp();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

/* ---- settings: goal, budgets, recurring, categories, quick add ---- */
function cfg(){settings.cats??={out:[...CATS.out],in:[...CATS.in]};settings.budgets??={};settings.recurring??=[];settings.target??=250000;return settings}
const saveSettings=()=>{persist();render();renderManage()};
const toC=v=>{const n=parseFloat(String(v).replace(/[$,\s]/g,""));return Number.isFinite(n)&&n>0?Math.round(n*100):0};
const spentIn=(cat,ym)=>entries.filter(e=>e.type==="out"&&e.cat===cat&&ymOf(e.date)===ym).reduce((s,e)=>s+e.amt,0);
function budgetWarn(e){const lim=cfg().budgets[e.cat];if(e.type!=="out"||!lim)return"";const ym=ymOf(e.date);
  const before=spentIn(e.cat,ym),after=before+e.amt,p=after/lim;
  if(p>=1&&before<lim)return`Budget blown! ${e.cat} is over by ${money(after-lim)}.`;
  if(p>=1)return`${e.cat} is now ${money(after-lim)} over budget.`;
  if(p>=.8&&before/lim<.8)return`Heads up: ${Math.round(p*100)}% of your ${e.cat} budget is used.`;return""}

function renderGoal(net,isYear){const t=cfg().target*(isYear?12:1);const p=t?net/t:0;
  $("fGoal").textContent=money(Math.max(0,net)).replace(/\.00$/,"")+" / "+money(t).replace(/\.00$/,"");
  $("gFill").style.width=Math.max(0,Math.min(1,p))*100+"%";
  $("gTxt").textContent=net>=t?"Goal smashed! "+money(net-t)+" extra":Math.max(0,Math.round(p*100))+"% · "+money(t-Math.max(0,net))+" to go";
  const now=new Date(),dl=isYear?0:new Date(now.getFullYear(),now.getMonth()+1,0).getDate()-now.getDate();
  $("gSub").textContent=isYear?"Yearly goal is 12 × your monthly goal":(view==="month"&&month===ymOf(today())?dl+" day"+(dl===1?"":"s")+" left this month":"For "+perLabel())}

function renderBudgets(){const b=cfg().budgets,cats=Object.keys(b).filter(c=>b[c]>0),box=$("bud");
  if(!cats.length){box.innerHTML=`<p class="empty">No budgets yet. Set them under Budgets further down.</p>`;return}
  if(view==="year"){box.innerHTML=`<p class="empty">Budgets are monthly. Switch to Month view to see them.</p>`;return}
  const rows=cats.map(c=>{const s=spentIn(c,month),l=b[c];return{c,s,l,p:s/l}}).sort((a,b)=>b.p-a.p);
  box.innerHTML=rows.map(r=>`<div class="brow"><div class="bt"><span>${esc(r.c)}</span><b>${money(r.s)} <small>of ${money(r.l)}</small></b></div><div class="bbar"><i class="${r.p>=1?"over":r.p>=.8?"warn":"ok"}" data-w="${Math.min(1,r.p)*100}"></i></div><small class="bl">${r.p>=1?"Over by "+money(r.s-r.l):money(r.l-r.s)+" left"}</small></div>`).join("");
  for(const el of box.querySelectorAll("[data-w]"))el.style.width=el.dataset.w+"%"}

function renderQuick(){const cnt={};for(const e of entries.slice(-300))cnt[e.type+"|"+e.cat]=(cnt[e.type+"|"+e.cat]||0)+1;
  let top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,8);
  for(const d of ["in|Salary","out|Groceries","out|Eating out","out|Transport","out|Laundry","out|Gym clothes"])if(top.length<8&&!top.includes(d))top.push(d);
  $("quick").innerHTML=top.map(k=>{const [t,c]=k.split("|");return `<button type="button" class="qb ${t}" data-t="${t}" data-c="${esc(c)}">${t==="in"?"+":"−"} ${esc(c)}</button>`}).join("")}

/* recurring */
const addDays=(d,n)=>{const x=new Date(d+"T00:00");x.setDate(x.getDate()+n);return x.getFullYear()+"-"+pad(x.getMonth()+1)+"-"+pad(x.getDate())};
function nextDue(r,from){if(r.freq==="weekly")return addDays(from,7);if(r.freq==="fortnightly")return addDays(from,14);
  const sd=+r.start.slice(8);let ym=shiftYM(ymOf(from),1);const [y,m]=ym.split("-").map(Number);const n=new Date(y,m,0).getDate();return ym+"-"+pad(Math.min(sd,n))}
function runRecurring(){let n=0;const t=today(),have=new Set(entries.map(e=>e.id));
  for(const r of cfg().recurring){let d=r.last?nextDue(r,r.last):r.start;let guard=0;
    while(d<=t&&guard++<400){const id="r-"+r.id+"-"+d;if(!have.has(id)){entries.push(clean({id,type:r.type,amt:r.amt,cat:r.cat,date:d,note:r.note||"Recurring",ts:Date.now()+n}));have.add(id);n++}r.last=d;d=nextDue(r,d)}}
  if(n){persist();render();toast(`Added ${n} recurring entr${n===1?"y":"ies"}`)}}

/* manage panels */
function renderManage(){const s=cfg();
  $("gIn").value=(s.target/100).toFixed(0);
  $("budList").innerHTML=s.cats.out.map(c=>`<label class="bline"><span>${esc(c)}</span><input inputmode="decimal" data-b="${esc(c)}" placeholder="No budget" value="${s.budgets[c]?(s.budgets[c]/100).toFixed(0):""}" aria-label="Monthly budget for ${esc(c)}"></label>`).join("");
  const fl={weekly:"Every week",fortnightly:"Every 2 weeks",monthly:"Every month"};
  $("recList").innerHTML=s.recurring.length?s.recurring.map(r=>`<div class="rline"><div><b class="${r.type}">${r.type==="in"?"+":"−"}${money(r.amt)}</b> ${esc(r.cat)}${r.note?` <small>${esc(r.note)}</small>`:""}<small>${fl[r.freq]} from ${esc(r.start)}${r.last?" · last added "+esc(r.last):""}</small></div><button class="ib del" type="button" data-rd="${esc(r.id)}">Remove</button></div>`).join(""):`<p class="empty">No recurring entries yet.</p>`;
  $("rCat").innerHTML=catsFor($("rType").value).map(c=>`<option>${esc(c)}</option>`).join("");
  if(!$("rStart").value)$("rStart").value=today();
  for(const t of ["out","in"])$("catList_"+t).innerHTML=s.cats[t].map((c,i)=>`<div class="cline"><input value="${esc(c)}" data-ct="${t}" data-ci="${i}" aria-label="Category name"><button class="ib" type="button" data-cs="${t}|${i}">Rename</button><button class="ib del" type="button" data-cr="${t}|${i}">Remove</button></div>`).join("")}

$("gSave").onclick=()=>{const c=toC($("gIn").value);if(!c)return toast("Enter a goal above zero");cfg().target=c;saveSettings();toast("Saving goal set to "+money(c)+" a month")};
$("budSave").onclick=()=>{const b={};for(const el of $("budList").querySelectorAll("[data-b]")){const c=toC(el.value);if(c)b[el.dataset.b]=c}cfg().budgets=b;saveSettings();toast("Budgets saved")};
$("rType").onchange=()=>{$("rCat").innerHTML=catsFor($("rType").value).map(c=>`<option>${esc(c)}</option>`).join("")};
$("rAdd").onclick=()=>{const amt=toC($("rAmt").value);if(!amt)return toast("Enter an amount above zero");const st=$("rStart").value||today();
  cfg().recurring.push({id:Date.now().toString(36),type:$("rType").value,cat:$("rCat").value,amt,note:$("rNote").value.trim().slice(0,80),freq:$("rFreq").value,start:st,last:""});
  $("rAmt").value="";$("rNote").value="";runRecurring();saveSettings();toast("Recurring entry added")};
$("recList").addEventListener("click",ev=>{const b=ev.target.closest("[data-rd]");if(!b)return;cfg().recurring=cfg().recurring.filter(r=>r.id!==b.dataset.rd);saveSettings();toast("Recurring entry removed. Past entries were kept.")});
document.querySelector(".cats2").addEventListener("click",ev=>{const s=cfg();
  const rn=ev.target.closest("[data-cs]"),rm=ev.target.closest("[data-cr]");
  if(rn){const [t,i]=rn.dataset.cs.split("|"),inp=document.querySelector(`[data-ct="${t}"][data-ci="${i}"]`),old=s.cats[t][+i],nw=inp.value.trim().slice(0,40);
    if(!nw||nw===old)return;if(s.cats[t].includes(nw))return toast("That category already exists");
    s.cats[t][+i]=nw;let n=0;for(const e of entries)if(e.type===t&&e.cat===old){e.cat=nw;n++}
    if(s.budgets[old]){s.budgets[nw]=s.budgets[old];delete s.budgets[old]}for(const r of s.recurring)if(r.cat===old)r.cat=nw;
    setType(type);saveSettings();toast(`Renamed. ${n} entr${n===1?"y":"ies"} updated.`)}
  if(rm){const [t,i]=rm.dataset.cr.split("|");const c=s.cats[t][+i];if(s.cats[t].length<=1)return toast("Keep at least one category");
    s.cats[t].splice(+i,1);delete s.budgets[c];setType(type);saveSettings();toast(`Removed ${c}. Old entries keep it.`)}});
for(const t of ["out","in"])$("catAdd_"+t).onclick=()=>{const inp=$("catNew_"+t),v=inp.value.trim().slice(0,40);if(!v)return;const s=cfg();
  if(s.cats[t].includes(v))return toast("That category already exists");s.cats[t].push(v);inp.value="";setType(type);saveSettings();toast("Added "+v)};
$("quick").addEventListener("click",ev=>{const b=ev.target.closest(".qb");if(!b)return;if(editId)resetForm();setType(b.dataset.t);
  if(![...$("cat").options].some(o=>o.value===b.dataset.c))$("cat").insertAdjacentHTML("beforeend",`<option>${esc(b.dataset.c)}</option>`);
  $("cat").value=b.dataset.c;$("date").value=today();$("amt").value="";$("amt").focus();
  for(const q of $("quick").querySelectorAll(".qb"))q.classList.toggle("on",q===b)});
$("gEdit").addEventListener("click",ev=>{ev.stopPropagation();const d=$("mGoal");d.open=true;d.scrollIntoView({behavior:RM.matches?"auto":"smooth",block:"center"});$("gIn").focus()});

setType("out");$("date").value=today();render();showLock();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
