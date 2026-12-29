/* Only the browser-safe publishable key is used here. Never put service keys or AI keys in this file. */
const FinanceCloud = (() => {
 const base='https://ocpmnvwbsyyerkbijjoi.supabase.co', publishable='sb_publishable_dBeCXwBr4znNMmtjvkoIeg_JFVwnMpd';
 const redirect='https://thejacobbennett.github.io/personal-finance-app/';
 let session=null,refreshing=null;
 const authRequest=async(path,body,method='POST',token=null)=>{
  const res=await fetch(base+'/auth/v1/'+path,{method,headers:{apikey:publishable,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body!==null?{body:JSON.stringify(body)}:{})});
  const out=await res.json().catch(()=>({}));if(!res.ok)throw Error(out.msg||out.message||out.error_description||'Authentication failed.');return out;
 };
 function adopt(out){if(!out.access_token||!out.refresh_token||!out.user?.id)throw Error('Verify your email, then sign in.');session={...out,expires_at:out.expires_at||Math.floor(Date.now()/1000)+Number(out.expires_in||3600)};return session.user;}
 async function token(){if(!session)throw Error('Sign in first.');if(session.expires_at<=Math.floor(Date.now()/1000)+60){refreshing??=authRequest('token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(adopt).finally(()=>refreshing=null);await refreshing;}return session.access_token}
 async function request(path,{method='GET',body,prefer}={}){const jwt=await token();const res=await fetch(base+path,{method,headers:{apikey:publishable,Authorization:'Bearer '+jwt,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});const out=await res.json().catch(()=>null);if(!res.ok)throw Error(out?.message||out?.error||'Cloud request failed ('+res.status+').');return out;}
 const rpc=(name,body={})=>request('/rest/v1/rpc/'+name,{method:'POST',body});
 const eq=id=>encodeURIComponent(id);
 return {get user(){return session?.user||null},async signup(email,password){return authRequest('signup?redirect_to='+encodeURIComponent(redirect),{email,password})},async resend(email){return authRequest('resend?redirect_to='+encodeURIComponent(redirect),{type:'signup',email})},async signIn(email,password){return adopt(await authRequest('token?grant_type=password',{email,password}))},async signOut(){if(session){try{await authRequest('logout',null,'POST',session.access_token)}finally{session=null}}},claim:()=>rpc('claim_finance_seed'),accept:()=>rpc('accept_finance_household_invites'),invite:email=>rpc('invite_finance_household',{p_email:email}),list:()=>request('/rest/v1/finance_workspaces?select=owner_id,revision,updated_at&order=updated_at.desc'),
  async load(id){const rows=await request('/rest/v1/finance_workspaces?select=owner_id,state,revision,updated_at&owner_id=eq.'+eq(id));if(!rows?.length)throw Error('Workspace unavailable or access revoked.');return rows[0]},
  async create(state){const owner_id=session?.user?.id;if(!owner_id)throw Error('Sign in first.');const rows=await request('/rest/v1/finance_workspaces?select=owner_id,revision,updated_at',{method:'POST',body:{owner_id,state},prefer:'return=representation'});return rows[0]},
  async update(id,revision,state){const rows=await request('/rest/v1/finance_workspaces?owner_id=eq.'+eq(id)+'&revision=eq.'+eq(revision)+'&select=owner_id,revision,updated_at',{method:'PATCH',body:{state,revision:revision+1,updated_at:new Date().toISOString()},prefer:'return=representation'});if(!rows?.length)throw Error('Another device changed this workspace, or access was revoked. Back up your unsaved changes and reload cloud data.');return rows[0]},
  members:id=>request('/rest/v1/finance_household_members?select=member_id,member_email,joined_at&household_id=eq.'+eq(id)),
  remove:(id,member)=>request('/rest/v1/finance_household_members?household_id=eq.'+eq(id)+'&member_id=eq.'+eq(member),{method:'DELETE'}),
  categorize:(merchants,taxonomy,household)=>request('/functions/v1/categorize-transactions',{method:'POST',body:{merchants,taxonomy,household}})
 };
})();
