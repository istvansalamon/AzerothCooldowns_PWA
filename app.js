const ITEMS=[
 {id:"salt",name:"Salt Shaker",sub:"Leatherworking",icon:"🧂"},
 {id:"arcanite",name:"Arcanite Bar",sub:"Alchemy · Transmute",icon:"💎"},
 {id:"mooncloth",name:"Mooncloth",sub:"Tailoring",icon:"🌙"}
];
const $=id=>document.getElementById(id);
const STORE="azeroth-cooldowns-pwa-v1";
let state=JSON.parse(localStorage.getItem(STORE)||"null")||{characters:["Main"],active:"Main",cooldowns:{},sent:{}};
let editingItem=null,installPrompt=null;
function save(){localStorage.setItem(STORE,JSON.stringify(state))}
function key(item){return `${state.active}::${item.id}`}
function expiry(item){return Number(state.cooldowns[key(item)]||0)}
function fmt(ms){let n=Math.max(0,Math.floor(ms/1000)),d=Math.floor(n/86400),h=Math.floor(n%86400/3600),m=Math.floor(n%3600/60),s=n%60;return d?`${d}n ${String(h).padStart(2,"0")}ó ${String(m).padStart(2,"0")}p`:`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`}
function dateFmt(ts){return new Intl.DateTimeFormat("hu-HU",{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(ts))}
function render(){
 $("characterSelect").innerHTML=state.characters.map(c=>`<option ${c===state.active?"selected":""}>${escapeHtml(c)}</option>`).join("");
 const active=ITEMS.filter(i=>expiry(i)>Date.now()).length;
 $("summaryText").textContent=active?`${active} aktív cooldown · ${state.active}`:`Nincs aktív cooldown · ${state.active}`;
 $("cards").innerHTML=ITEMS.map(item=>{
  const end=expiry(item),left=end-Date.now(),running=left>0,ready=end>0&&!running;
  const status=running?"FUT":ready?"KÉSZ":"NINCS BEÁLLÍTVA";
  return `<article class="cooldown-card">
   <div class="card-head"><div class="item-icon">${item.icon}</div><div><div class="item-name">${item.name}</div><div class="item-sub">${item.sub}</div></div><span class="status ${running?"running":ready?"ready":""}">${status}</span></div>
   ${running?`<div class="timer-label">HÁTRALÉVŐ IDŐ</div><div class="timer" data-timer="${item.id}">${fmt(left)}</div><div class="expiry">Lejár: ${dateFmt(end)}</div>`:ready?`<div class="timer-label">COOLDOWN LEJÁRT</div><div class="timer" style="color:var(--green)">READY</div><div class="expiry">${dateFmt(end)}</div>`:`<div class="timer-label">NINCS AKTÍV IDŐZÍTÉS</div><div class="expiry">Állítsd be manuálisan a lejárat idejét.</div>`}
   <div class="card-actions"><button class="primary-btn" data-set="${item.id}">${end?"IDŐPONT MÓDOSÍTÁSA":"COOLDOWN BEÁLLÍTÁSA"}</button>${end?`<button class="clear-btn" data-clear="${item.id}" aria-label="Törlés">✕</button>`:""}</div>
  </article>`;
 }).join("");
 document.querySelectorAll("[data-set]").forEach(b=>b.onclick=()=>openTime(b.dataset.set));
 document.querySelectorAll("[data-clear]").forEach(b=>b.onclick=()=>{const i=ITEMS.find(x=>x.id===b.dataset.clear);delete state.cooldowns[key(i)];save();render()});
 updateNotifyStatus();
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function openTime(id){
 editingItem=ITEMS.find(i=>i.id===id);$("timeTitle").textContent=editingItem.name+" · lejárat";
 const old=expiry(editingItem)||Date.now()+3600000,d=new Date(old-Date.now()%60000);
 $("expiryInput").value=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}T${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
 $("timeDialog").showModal();
}
$("timeForm").addEventListener("submit",e=>{if(e.submitter?.id!=="saveTime")return;e.preventDefault();const ts=new Date($("expiryInput").value).getTime();if(!Number.isFinite(ts)||ts<=Date.now()){alert("A lejáratnak a jövőben kell lennie.");return}state.cooldowns[key(editingItem)]=ts;for(const k of Object.keys(state.sent))if(k.startsWith(`${key(editingItem)}::`))delete state.sent[k];save();$("timeDialog").close();render();checkAlarms()});
$("addCharacter").onclick=()=>{$("characterName").value="";$("characterDialog").showModal();setTimeout(()=>$("characterName").focus(),50)};
$("characterForm").addEventListener("submit",e=>{if(e.submitter?.id!=="saveCharacter")return;e.preventDefault();const n=$("characterName").value.trim();if(!n)return;if(state.characters.some(c=>c.toLowerCase()===n.toLowerCase())){alert("Ez a karakter már létezik.");return}state.characters.push(n);state.active=n;save();$("characterDialog").close();render()});
$("deleteCharacter").onclick=()=>{if(state.characters.length<2){alert("Legalább egy karakternek maradnia kell.");return}if(!confirm(`Biztosan törlöd ezt a karaktert: ${state.active}?`))return;const old=state.active;state.characters=state.characters.filter(c=>c!==old);for(const k of Object.keys(state.cooldowns))if(k.startsWith(old+"::"))delete state.cooldowns[k];state.active=state.characters[0];save();render()};
$("characterSelect").onchange=e=>{state.active=e.target.value;save();render()};
$("notifyBtn").onclick=async()=>{if(!("Notification"in window)){alert("Ez a böngésző nem támogatja az értesítéseket.");return}const p=await Notification.requestPermission();updateNotifyStatus();if(p==="granted")new Notification("Azeroth Cooldowns",{body:"Az értesítések engedélyezve."})};
function updateNotifyStatus(){const p=("Notification"in window)?Notification.permission:"unsupported";$("notifyStatus").textContent=p==="granted"?"Értesítések engedélyezve. A figyelmeztetésekhez az app maradjon nyitva.":p==="denied"?"Az értesítések tiltva vannak a böngésző beállításaiban.":"Az értesítések még nincsenek engedélyezve."}
function checkAlarms(){if(!("Notification"in window)||Notification.permission!=="granted")return;const now=Date.now();for(const c of state.characters){for(const item of ITEMS){const k=`${c}::${item.id}`,end=Number(state.cooldowns[k]||0);if(!end)continue;for(const [tag,at,msg] of [["60m",end-3600000,"1 óra múlva lejár"],["15m",end-900000,"15 perc múlva lejár"],["ready",end,"Lejárt a cooldown!"]]){const sentKey=`${k}::${tag}`;if(now>=at&&now<end+86400000&&!state.sent[sentKey]){new Notification(`${c} · ${item.name}`,{body:msg,tag:sentKey,icon:"icons/icon.svg"});state.sent[sentKey]=true;save()}}}}}
function tick(){const now=Date.now();document.querySelectorAll("[data-timer]").forEach(el=>{const item=ITEMS.find(i=>i.id===el.dataset.timer);const left=expiry(item)-now;if(left<=0){render()}else el.textContent=fmt(left)});checkAlarms()}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").classList.remove("hidden")});
$("installBtn").onclick=async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").classList.add("hidden")};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
render();checkAlarms();setInterval(tick,1000);
