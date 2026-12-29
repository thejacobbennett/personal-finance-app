/* Only the browser-safe publishable key is used here. Never put service keys or AI keys in this file. */
const FinanceCloud = (() => {
 const base='https://ocpmnvwbsyyerkbijjoi.supabase.co', publishable='sb_publishable_dBeCXwBr4znNMmtjvkoIeg_JFVwnMpd';
 const redirect='https://thejacobbennett.github.io/personal-finance-app/';
 const storageKey='personal-finance-app.auth.v1.ocpmnvwbsyyerkbijjoi';
 let session=null,refreshing=null,remember=true,workspace=null;
 const readSaved=()=>{try{const v=JSON.parse(localStorage.getItem(storageKey)||'null');return v?.access_token&&v?.refresh_token&&v?.user?.id&&Number.isFinite(v.expires_at)?v:null}catch{return null}};
 const clearSaved=()=>{try{localStorage.removeItem(storageKey)}catch{}};
 if(typeof window!=='undefined'&&typeof window.addEventListener==='function')window.addEventListener('storage',e=>{if(e.key===storageKey&&e.newValue===null)remember=false});
 function persist(){if(!remember||!session)return;try{localStorage.setItem(storageKey,JSON.stringify({access_token:session.access_token,refresh_token:session.refresh_token,expires_at:session.expires_at,user:{id:session.user.id,email:session.user.email},workspace}))}catch{}}
 const invalidAuth=e=>[400,401,403].includes(e?.status);

 const authRequest=async(path,body,method='POST',token=null)=>{
  const res=await fetch(base+'/auth/v1/'+path,{method,headers:{apikey:publishable,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body!==null?{body:JSON.stringify(body)}:{})});
  const out=await res.json().catch(()=>({}));if(!res.ok){const e=Error(out.msg||out.message||out.error_description||'Authentication failed.');e.status=res.status;throw e;}return out;
 };
 function adopt(out){if(!out.access_token||!out.refresh_token||!out.user?.id)throw Error('Verify your email, then sign in.');session={...out,expires_at:out.expires_at||Math.floor(Date.now()/1000)+Number(out.expires_in||3600)};persist();return session.user;}
 async function refresh(){
  if(!session)throw Error('Sign in first.');
  if(!refreshing){
   const run=async()=>{
    // A second tab may already have rotated the same refresh token.
    const saved=remember?readSaved():null;
    if(saved?.user.id===session.user.id&&saved.refresh_token!==session.refresh_token){session=saved;workspace=saved.workspace||workspace;if(session.expires_at>Math.floor(Date.now()/1000)+60)return session.user}
    try{return adopt(await authRequest('token?grant_type=refresh_token',{refresh_token:session.refresh_token}))}
    catch(e){if(invalidAuth(e)){clearSaved();remember=false;}throw e}
   };
   refreshing=(typeof navigator!=='undefined'&&navigator.locks?.request?navigator.locks.request(storageKey,run):run()).finally(()=>refreshing=null);
  }
  return refreshing;
 }
 async function token(){if(!session)throw Error('Sign in first.');if(session.expires_at<=Math.floor(Date.now()/1000)+60)await refresh();return session.access_token}
 async function restore(){
  const saved=readSaved();if(!saved)return null;
  remember=true;workspace=saved.workspace||null;session=saved;
  try{
   if(session.expires_at<=Math.floor(Date.now()/1000)+60)await refresh();
   else{
    try{const user=await authRequest('user',null,'GET',session.access_token);if(!user?.id||user.id!==session.user.id){clearSaved();session=null;return null}session.user=user;persist()}
    catch(e){if(invalidAuth(e)){await refresh()}else throw e}
   }
   return session?.user||null;
  }catch(e){session=null;if(invalidAuth(e)){clearSaved();return null}throw e}
 }
 async function request(path,{method='GET',body,prefer}={}){const jwt=await token();const res=await fetch(base+path,{method,headers:{apikey:publishable,Authorization:'Bearer '+jwt,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});const out=await res.json().catch(()=>null);if(!res.ok)throw Error(out?.message||out?.error||'Cloud request failed ('+res.status+').');return out;}
 const rpc=(name,body={})=>request('/rest/v1/rpc/'+name,{method:'POST',body});
 const eq=id=>encodeURIComponent(id);
 return {get user(){return session?.user||null},hasSavedSession:()=>Boolean(readSaved()),restore,get preferredWorkspace(){return workspace},set preferredWorkspace(id){workspace=id;persist()},get rememberActive(){return Boolean(readSaved())},async signup(email,password){return authRequest('signup?redirect_to='+encodeURIComponent(redirect),{email,password})},async resend(email){return authRequest('resend?redirect_to='+encodeURIComponent(redirect),{type:'signup',email})},async signIn(email,password,keep=true){const out=await authRequest('token?grant_type=password',{email,password});clearSaved();workspace=null;remember=keep;return adopt(out)},async signOut(){if(refreshing)await refreshing.catch(()=>{});const old=session;session=null;workspace=null;clearSaved();if(old)await authRequest('logout?scope=local',null,'POST',old.access_token)},claim:()=>rpc('claim_finance_seed'),accept:()=>rpc('accept_finance_household_invites'),invite:email=>rpc('invite_finance_household',{p_email:email}),list:()=>request('/rest/v1/finance_workspaces?select=owner_id,revision,updated_at&order=updated_at.desc'),
  async load(id){const rows=await request('/rest/v1/finance_workspaces?select=owner_id,state,revision,updated_at&owner_id=eq.'+eq(id));if(!rows?.length)throw Error('Workspace unavailable or access revoked.');return rows[0]},
  async create(state){const owner_id=session?.user?.id;if(!owner_id)throw Error('Sign in first.');const rows=await request('/rest/v1/finance_workspaces?select=owner_id,revision,updated_at',{method:'POST',body:{owner_id,state},prefer:'return=representation'});return rows[0]},
  async update(id,revision,state){const rows=await request('/rest/v1/finance_workspaces?owner_id=eq.'+eq(id)+'&revision=eq.'+eq(revision)+'&select=owner_id,revision,updated_at',{method:'PATCH',body:{state,revision:revision+1,updated_at:new Date().toISOString()},prefer:'return=representation'});if(!rows?.length)throw Error('Another device changed this workspace, or access was revoked. Back up your unsaved changes and reload cloud data.');return rows[0]},
  members:id=>request('/rest/v1/finance_household_members?select=member_id,member_email,joined_at&household_id=eq.'+eq(id)),
  remove:(id,member)=>request('/rest/v1/finance_household_members?household_id=eq.'+eq(id)+'&member_id=eq.'+eq(member),{method:'DELETE'}),
  categorize:(merchants,taxonomy,household)=>request('/functions/v1/categorize-transactions',{method:'POST',body:{merchants,taxonomy,household}})
 };
})();
