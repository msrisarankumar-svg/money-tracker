new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
{
const CATS={out:["Groceries","Rent or mortgage","Eating out","Transport","Fuel","Utilities","Laundry","Phone and internet","Health","Insurance","Shopping","Electronic gadgets","Entertainment","Subscriptions","Travel","Education","Gifts and donations","Other"],
in:["Salary","Freelance","Interest","Dividends","Government payment","Refund","Gift","Other income"]};
const LS="fin.entries.v1";
const WED_END="2027-03-31";
const catsFor=t=>t==="out"&&today()<=WED_END?["Marriage",...CATS.out]:CATS[t];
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

function render(){
  const all=[...entries].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.ts-b.ts);
  let run=0;const bal={};for(const e of all){run+=e.type==="in"?e.amt:-e.amt;bal[e.id]=run}
  const byM={};for(const e of all){const k=ymOf(e.date);(byM[k]??={in:0,out:0});byM[k][e.type]+=e.amt}
  const cur=byM[month]||{in:0,out:0},net=cur.in-cur.out,isNow=month===ymOf(today());
  const lbl=isNow?"this month":"in "+ymLabel(month);
  $("fBal").textContent=money(run);$("fIn").textContent=money(cur.in);$("fOut").textContent=money(cur.out);
  $("fNet").textContent=money(net);$("fNet").className=net<0?"out":"in";
  const wed=entries.filter(e=>e.type==="out"&&e.cat==="Marriage").reduce((s,e)=>s+e.amt,0);
  $("wed").hidden=!(today()<=WED_END||wed);$("fWed").textContent=money(wed);
  $("lIn").textContent="Money in "+lbl;$("lOut").textContent="Money out "+lbl;$("lNet").textContent=(net<0?"Overspent ":"Left over ")+lbl;
  $("headline").textContent=!key?"Locked":!entries.length?"Start tracking your money":
    cur.in||cur.out?(net>=0?`You kept ${money(net)} ${lbl}`:`You spent ${money(-net)} more than you earned ${lbl}`):`Nothing logged ${lbl} yet`;
  // chart: 12 months ending at max(selected, current)
  const end=month>ymOf(today())?month:ymOf(today());
  const ms=[...Array(12)].map((_,i)=>shiftYM(end,i-11));
  const max=Math.max(1,...ms.map(m=>Math.max(byM[m]?.in||0,byM[m]?.out||0)));
  $("chart").innerHTML=ms.map(m=>{const v=byM[m]||{in:0,out:0};
    return `<button class="mon${m===month?" sel":""}" data-m="${m}" aria-label="${ymLabel(m)}: in ${money(v.in)}, out ${money(v.out)}" title="${ymLabel(m)}\nIn ${money(v.in)}\nOut ${money(v.out)}"><i class="a" data-h="${v.in/max*100}"></i><i class="b" data-h="${v.out/max*100}"></i></button>`}).join("");
  $("mlab").innerHTML=ms.map(m=>`<span class="${m===month?"sel":""}">${MN[+m.slice(5)-1]}</span>`).join("");
  for(const el of document.querySelectorAll("[data-h]"))el.style.height=el.dataset.h+"%";
  $("mTitle").textContent=ymLabel(month);
  // categories
  const cs={};for(const e of entries)if(e.type==="out"&&ymOf(e.date)===month)cs[e.cat]=(cs[e.cat]||0)+e.amt;
  const cl=Object.entries(cs).sort((a,b)=>b[1]-a[1]);const cm=cl[0]?.[1]||1;
  $("cats").innerHTML=cl.length?cl.map(([c,v])=>`<div class="bar"><span>${esc(c)}</span><div><i data-w="${v/cm*100}"></i></div><b>${money(v)}</b></div>`).join("")+
    `<p class="note">${cl.length} ${cl.length===1?"category":"categories"}, ${Math.round(cl[0][1]/cur.out*100)}% of spending on ${esc(cl[0][0])}.</p>`
    :`<p class="empty">No expenses in ${ymLabel(month)}.</p>`;
  for(const el of document.querySelectorAll("[data-w]"))el.style.width=el.dataset.w+"%";
  // rows
  const q=$("q").value.trim().toLowerCase(),ft=$("ft").value;
  const rows=all.filter(e=>ymOf(e.date)===month&&(!ft||e.type===ft)&&(!q||(e.note+" "+e.cat).toLowerCase().includes(q))).reverse();
  $("rows").innerHTML=rows.map(e=>{const d=new Date(e.date+"T00:00");
    return `<tr><td>${d.getDate()} ${MN[d.getMonth()]}</td><td>${esc(e.cat)}${e.note?`<small>${esc(e.note)}</small>`:""}</td><td class="n ${e.type}">${e.type==="in"?"+":"−"}${money(e.amt)}</td><td class="n">${money(bal[e.id])}</td><td class="n"><button class="ib" data-e="${esc(e.id)}">Edit</button><button class="ib" data-d="${esc(e.id)}">Delete</button></td></tr>`}).join("");
  const em=$("empty");em.hidden=!!rows.length;
  em.textContent=!loaded?"Loading your entries…":!entries.length?"No entries yet. Add your first income or expense using the form above.":q||ft?"Nothing matches that search this month.":"No entries in "+ymLabel(month)+".";
}

function toast(t,undo){$("tmsg").textContent=t;$("undo").hidden=!undo;$("toast").style.display="flex";clearTimeout(toastT);toastT=setTimeout(()=>$("toast").style.display="none",6000)}

function resetForm(){editId=null;$("formTitle").textContent="Add an entry";$("cancel").hidden=true;$("amt").value="";$("note").value="";$("date").value=today();setType(type)}

$("tIn").onclick=()=>setType("in");$("tOut").onclick=()=>setType("out");
$("f").addEventListener("submit",ev=>{ev.preventDefault();
  const a=Math.round(parseFloat($("amt").value.replace(/[$,\s]/g,""))*100);
  if(!Number.isFinite(a)||a<=0){$("amt").focus();toast("Enter an amount above zero");return}
  const old=editId&&entries.find(x=>x.id===editId);
  const e={id:editId||("e"+Date.now().toString(36)+Math.random().toString(36).slice(2,7)),type,amt:a,cat:$("cat").value,date:$("date").value||today(),note:$("note").value.trim(),ts:old?old.ts:Date.now()};
  put(e);month=ymOf(e.date);toast(old?"Entry updated":(type==="in"?"Income added":"Expense added"));resetForm();$("amt").focus()});
$("cancel").onclick=resetForm;
$("rows").addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;
  if(b.dataset.d){const e=entries.find(x=>x.id===b.dataset.d);if(!e)return;lastDel=e;del(e.id);toast("Entry deleted",true)}
  if(b.dataset.e){const e=entries.find(x=>x.id===b.dataset.e);if(!e)return;editId=e.id;setType(e.type);if(![...$("cat").options].some(o=>o.value===e.cat))$("cat").insertAdjacentHTML("afterbegin",`<option>${esc(e.cat)}</option>`);$("cat").value=e.cat;$("amt").value=(e.amt/100).toFixed(2);$("date").value=e.date;$("note").value=e.note;
    $("formTitle").textContent="Edit entry";$("cancel").hidden=false;$("f").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});$("amt").focus()}});
$("undo").onclick=()=>{if(lastDel){put(lastDel);lastDel=null}$("toast").style.display="none"};
$("chart").addEventListener("click",ev=>{const b=ev.target.closest(".mon");if(b){month=b.dataset.m;render()}});
$("prev").onclick=()=>{month=shiftYM(month,-1);render()};$("next").onclick=()=>{month=shiftYM(month,1);render()};
$("q").addEventListener("input",render);$("ft").addEventListener("change",render);
function csv(){const c=v=>{v=String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  return "Date,Type,Category,Amount,Note\n"+[...entries].sort((a,b)=>a.date<b.date?-1:1).map(e=>[e.date,e.type==="in"?"Income":"Expense",e.cat,(e.type==="in"?"":"-")+(e.amt/100).toFixed(2),e.note].map(c).join(",")).join("\n")}
$("copy").onclick=async()=>{try{await navigator.clipboard.writeText(csv());toast("Copied "+entries.length+" entries as CSV")}catch{toast("Your browser blocked copying")}};

const DK="fin.vault.v1",AK="fin.auth.v1",LOCK_AFTER=60000;
let key=null,saving=Promise.resolve(),hiddenAt=0;
const te=new TextEncoder(),td=new TextDecoder();
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const getAuth=()=>{try{return JSON.parse(localStorage.getItem(AK)||"null")}catch{return null}};
async function doPersist(){if(!key)return;
  try{const iv=rand(12);const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,te.encode(JSON.stringify(entries)));
    localStorage.setItem(DK,JSON.stringify({v:1,iv:b64(iv),ct:b64(ct)}))}
  catch{status("Couldn't save on this phone. Check that storage isn't full.")}}
const persist=()=>saving=saving.then(doPersist);
async function decryptAll(k){const raw=localStorage.getItem(DK);if(!raw)return[];const o=JSON.parse(raw);
  const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(o.iv)},k,unb64(o.ct));
  return JSON.parse(td.decode(pt)).map(d=>clean(d)).filter(Boolean)}
function put(e){const i=entries.findIndex(x=>x.id===e.id);if(i<0)entries.push(e);else entries[i]=e;persist();render()}
function del(id){entries=entries.filter(x=>x.id!==id);persist();render()}
function status(t){$("status").textContent=t}

/* ---- Face ID passkey (WebAuthn PRF) ---- */
async function prfKey(credId,salt){
  const a=await navigator.credentials.get({publicKey:{challenge:rand(32),allowCredentials:[{type:"public-key",id:credId}],userVerification:"required",timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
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
function lock(){key=null;entries=[];editId=null;resetForm();$("q").value="";render();$("lpin").value="";showLock()}
async function opened(k){key=k;entries=await decryptAll(k);loaded=true;lk.hidden=true;document.body.classList.remove("locked");
  const a=getAuth();status(a.mode==="passkey"?"Encrypted on this phone, unlocked with Face ID. Locks after 1 minute away.":"Encrypted on this phone, unlocked with your passcode. Locks after 1 minute away.");
  month=ymOf(today());render();navigator.storage?.persist?.()}

$("setPasskey").onclick=async()=>{
  if(!window.PublicKeyCredential){lockMsg("This browser can't use passkeys. Use a passcode instead.",true);return}
  try{lockMsg("Follow the Face ID prompts (there are two).");
    const cred=await navigator.credentials.create({publicKey:{challenge:rand(32),rp:{name:"Money tracker"},user:{id:rand(16),name:"Money tracker",displayName:"Money tracker"},
      pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],timeout:60000,
      authenticatorSelection:{authenticatorAttachment:"platform",residentKey:"required",requireResidentKey:true,userVerification:"required"},extensions:{prf:{}}}});
    const salt=rand(32);const k=await prfKey(cred.rawId,salt);
    if(!k){lockMsg("This phone's passkeys can't lock data yet (needs iOS 18 or later). Use a passcode instead.",true);return}
    localStorage.setItem(AK,JSON.stringify({mode:"passkey",cred:b64(cred.rawId),salt:b64(salt)}));
    key=k;entries=[];await doPersist();await opened(k)}
  catch(e){lockMsg(e?.name==="NotAllowedError"?"Face ID was cancelled. Try again.":"Couldn't set up Face ID ("+(e?.name||"error")+").",true)}};
$("setPin").onclick=async()=>{const p=$("spin").value.trim();
  if(!/^\d{6,}$/.test(p)){lockMsg("Use at least 6 digits.",true);return}
  lockMsg("Securing…");const salt=rand(16),iter=600000;const k=await pinKey(p,salt,iter);
  localStorage.setItem(AK,JSON.stringify({mode:"pin",salt:b64(salt),iter}));$("spin").value="";
  key=k;entries=[];await doPersist();await opened(k)};
$("unlockBtn").onclick=async()=>{const a=getAuth();if(!a)return showLock();
  const fails=+(localStorage.getItem("fin.fails")||0),until=+(localStorage.getItem("fin.wait")||0);
  if(Date.now()<until){lockMsg("Too many tries. Wait "+Math.ceil((until-Date.now())/1000)+" seconds.",true);return}
  try{let k;
    if(a.mode==="passkey"){k=await prfKey(unb64(a.cred),unb64(a.salt));if(!k)throw new Error("noprf")}
    else{lockMsg("Checking…");k=await pinKey($("lpin").value.trim(),unb64(a.salt),a.iter)}
    await decryptAll(k);localStorage.removeItem("fin.fails");$("lpin").value="";await opened(k)}
  catch(e){if(e?.name==="NotAllowedError"){lockMsg("Face ID was cancelled. Tap to try again.",true);return}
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
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]})}catch{}return}
  const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

setType("out");$("date").value=today();render();showLock();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
