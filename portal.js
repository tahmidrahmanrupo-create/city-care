const app=document.getElementById("app"),page=document.body.dataset.page,title=document.body.dataset.title;
const FIELDS={doctors:["name","specialty","department","schedule","phone"],patients:["name","age","phone","patient_email","notes"],appointments:["name","phone","patient_email","department","date","status","note"],medicines:["name","strength","stock","unit"],bills:["patient_name","patient_email","details","amount","status"],website:["hero","about","phone","whatsapp","email","address","hours"]};
const TABS={admin:["appointments","patients","doctors","medicines","bills","website"],staff:["appointments","patients","doctors","medicines","bills"],doctor:["appointments","patients","medicines"],patient:["appointments","bills"]};
const HOME={admin:"admin.html",staff:"admin.html",doctor:"doctor.html",patient:"patient.html"};
let db,user,role,tab,rows=[],site={},editing=null;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const label=k=>(k[0].toUpperCase()+k.slice(1)).replaceAll("_"," ");
const say=t=>{const m=document.getElementById("msg");if(m)m.textContent=t};
const canWrite=()=>role==="admin"||role==="staff"||(role==="doctor"&&tab!=="medicines");
const value=(r,k)=>k==="patient_email"?r.patient_email:r.data?.[k];
const input=(k,v)=>`<label>${label(k)}<input name="${k}" value="${esc(v)}" type="${k==="date"?"date":k==="patient_email"?"email":"text"}" ${k==="name"||k==="patient_name"?"required":""}></label>`;

function showLogin(){app.innerHTML=`<div class="login"><h1>${esc(title)}</h1><div id="msg" role="status"></div><form id="login"><label>Email<input name="email" type="email" required autocomplete="username"></label><label>Password<input name="password" type="password" required autocomplete="current-password"></label><button>Sign in</button></form><p><a href="index.html">Back to website</a></p></div>`}

async function enter(u){
  user=u;
  const {data,error}=await db.from("profiles").select("role,full_name").eq("id",u.id).maybeSingle();
  if(error)throw error;
  if(!data){await db.auth.signOut();throw Error("This account has no profile. Run update.sql in Supabase.")}
  role=data.role;
  const mine=HOME[role];
  if(page!==role&&!(page==="admin"&&role==="staff")){location.replace(mine);return}
  tab=TABS[role][0];await load();
}
async function load(){
  if(tab==="website"){const {data,error}=await db.from("site_content").select("content").eq("id",1).maybeSingle();if(error)throw error;site=data?.content||{}}
  else{const {data,error}=await db.from("records").select("*").eq("kind",tab).order("created_at",{ascending:false});if(error)throw error;rows=data}
  draw();
}
function draw(){
  const keys=FIELDS[tab];
  let h=`<header><div><h1>${esc(title)}</h1>${esc(user.email)} (${esc(role)})</div><div><a href="index.html">Website</a> <button data-act="logout">Sign out</button></div></header>
  <nav>${TABS[role].map(t=>`<button data-tab="${t}" ${t===tab?'aria-current="page"':""}>${label(t)}</button>`).join("")}</nav><div id="msg" role="status"></div>`;
  if(tab==="website")h+=`<section><h2>Website information</h2><form id="site">${keys.map(k=>input(k,site[k])).join("")}<button>Save changes</button></form></section>`;
  else{
    h+=`<section><h2>${label(tab)} (${rows.length})</h2><div class="wrap"><table><tr>${keys.map(k=>`<th>${label(k)}</th>`).join("")}<th></th></tr>${rows.map(r=>`<tr>${keys.map(k=>`<td>${esc(value(r,k))}</td>`).join("")}<td>${canWrite()?`<button data-act="edit" data-id="${r.id}">Edit</button>`:""}${role==="admin"||role==="staff"?`<button class="red" data-act="del" data-id="${r.id}">Delete</button>`:""}</td></tr>`).join("")}</table></div>${rows.length?"":"<p>No records yet.</p>"}</section>`;
    if(canWrite())h+=`<section><h2>${editing?"Edit record":"Add record"}</h2><form id="record"><div class="grid">${keys.map(k=>input(k,editing?value(editing,k):"")).join("")}</div><button>Save record</button> <button type="button" data-act="clear">Clear</button></form></section>`;
  }
  app.innerHTML=h;
}
app.addEventListener("submit",async e=>{
  e.preventDefault();
  const f=e.target,v=Object.fromEntries(new FormData(f));
  try{
    if(f.id==="login"){const {data,error}=await db.auth.signInWithPassword(v);if(error)throw error;await enter(data.user);return}
    let res;
    if(f.id==="site")res=await db.from("site_content").upsert({id:1,content:v});
    else{const email=v.patient_email?.trim().toLowerCase()||null;delete v.patient_email;const row={kind:tab,patient_email:email,data:v};res=editing?await db.from("records").update(row).eq("id",editing.id).select().single():await db.from("records").insert(row)}
    if(res.error)throw res.error;
    editing=null;await load();say("Saved.");
  }catch(err){say(err.message)}
});
app.addEventListener("click",async e=>{
  const {tab:t,act,id}=e.target.dataset;
  try{
    if(t){tab=t;editing=null;await load()}
    if(act==="logout"){await db.auth.signOut();location.reload()}
    if(act==="clear"){editing=null;draw()}
    if(act==="edit"){editing=rows.find(r=>String(r.id)===id);draw();document.getElementById("record").scrollIntoView()}
    if(act==="del"&&e.target.dataset.sure){const {error}=await db.from("records").delete().eq("id",id);if(error)throw error;await load();say("Deleted.")}
    else if(act==="del"){e.target.dataset.sure=1;e.target.textContent="Confirm delete"}
  }catch(err){say(err.message)}
});
(async()=>{
  showLogin();
  const c=window.CITYCARE_CONFIG||{};
  if(!c.supabaseAnonKey||c.supabaseAnonKey.startsWith("PASTE_"))return say("Setup needed: put your Supabase anon (publishable) key in config.js.");
  if(c.supabaseAnonKey.startsWith("sb_secret_"))return say("config.js contains a secret key. Remove it, rotate it in Supabase, and use the publishable key.");
  if(!window.supabase)return say("Supabase library did not load. Check your internet connection.");
  try{db=window.supabase.createClient(c.supabaseUrl,c.supabaseAnonKey);const {data}=await db.auth.getSession();if(data.session)await enter(data.session.user)}catch(err){say(err.message)}
})();
