const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 let calls=[],respond;
 const ctx=vm.createContext({Date,Math,encodeURIComponent,fetch:async(url,opts)=>{calls.push({url,opts});return{ok:true,status:200,json:async()=>respond}}});
 vm.runInContext(fs.readFileSync('cloud-client.js','utf8')+'\nthis.C=FinanceCloud',ctx);
 respond={user:{id:'test-owner'},access_token:'test-token',refresh_token:'test-refresh',expires_in:3600};await ctx.C.signIn('fixture@example.invalid','fixture-password');
 assert.equal(calls[0].url.includes('grant_type=password'),true);
 respond={};await ctx.C.signup('fixture@example.invalid','fixture-password');assert.ok(calls.at(-1).url.includes('redirect_to=https%3A%2F%2Fthejacobbennett.github.io%2Fpersonal-finance-app%2F'));await ctx.C.resend('fixture@example.invalid');assert.ok(calls.at(-1).url.includes('/resend?redirect_to='));assert.equal(JSON.parse(calls.at(-1).opts.body).type,'signup');
 respond=[{owner_id:'test-owner',revision:5}];await ctx.C.update('test-owner',4,{rows:[]});assert.ok(calls.at(-1).url.includes('revision=eq.4'));assert.equal(JSON.parse(calls.at(-1).opts.body).revision,5);
 respond=[];await assert.rejects(ctx.C.update('test-owner',4,{rows:[]}),/Another device/);
 await ctx.C.invite('family@example.invalid');assert.ok(calls.at(-1).url.endsWith('/rpc/invite_finance_household'));
 let reads=0,writes=0,els={};const demo=vm.createContext({console,location:{search:'?demo=1'},URLSearchParams,localStorage:{getItem(){reads++;throw Error('Demo must not read personal storage')},setItem(){writes++}},crypto:{},document:{getElementById(id){return els[id]??={innerHTML:'',textContent:'',classList:{add(){},remove(){}},close(){},showModal(){}}},addEventListener(){}},Intl,Math,Date,Map,Set,window:{scrollTo(){}},setTimeout:()=>0,clearTimeout(){}});
 for(const s of [...fs.readFileSync('index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)])vm.runInContext(s[1],demo);
 assert.equal(reads,0);assert.equal(writes,0);assert.ok(els.view.innerHTML.includes('Fictional sample data'));assert.ok(!els.view.innerHTML.includes('No transactions yet'));console.log('PASS: authenticated revision filters, conflicts, household invite and synthetic demo isolation');
})().catch(e=>{console.error(e);process.exit(1)});

// Remembered sessions are tested across fresh JS runtimes (equivalent to a reload).
(async()=>{
 const disk=new Map(),calls=[];let now=Date.now(),status=200,refreshes=0;
 const store={getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
 const auth={user:{id:'fixture-user',email:'fixture@example.invalid'},access_token:'fixture-access',refresh_token:'fixture-refresh',expires_at:Math.floor(now/1000)+3600};
 const make=()=>{const context=vm.createContext({localStorage:store,Date:class extends Date{static now(){return now}},Math,encodeURIComponent,fetch:async(url,opts)=>{
  calls.push({url,opts});const out=url.includes('grant_type=password')?auth:url.includes('grant_type=refresh_token')?(refreshes++,{...auth,access_token:'renewed-access',refresh_token:'renewed-refresh',expires_at:Math.floor(now/1000)+3600}):url.endsWith('/user')?auth.user:{};
  return{ok:status===200,status,json:async()=>out};
 }});vm.runInContext(fs.readFileSync('cloud-client.js','utf8')+'\nthis.C=FinanceCloud',context);return context.C};
 let c=make();assert.equal(c.hasSavedSession(),false);await c.signIn('fixture@example.invalid','fixture-password',true);c.preferredWorkspace='fixture-household';assert.equal(disk.size,1);assert.ok(![...disk.values()][0].includes('fixture-password'));assert.ok(![...disk.values()][0].includes('rows'));
 c=make();assert.equal(c.hasSavedSession(),true);assert.equal((await c.restore()).id,'fixture-user');assert.equal(c.preferredWorkspace,'fixture-household');assert.ok(calls.at(-1).url.endsWith('/user'));assert.equal(calls.filter(x=>x.url.includes('grant_type=password')).length,1);
 now+=7200*1000;c=make();assert.equal((await c.restore()).id,'fixture-user');assert.equal(refreshes,1);assert.ok([...disk.values()][0].includes('renewed-refresh'));
 status=503;c=make();await assert.rejects(c.restore());assert.equal(c.hasSavedSession(),true);status=200;c=make();assert.ok(await c.restore());await c.signOut();assert.equal(disk.size,0);assert.equal(make().hasSavedSession(),false);
 await c.signIn('fixture@example.invalid','fixture-password',false);assert.equal(disk.size,0);await c.signOut();
 await c.signIn('fixture@example.invalid','fixture-password');now+=7200*1000;status=401;c=make();assert.equal(await c.restore(),null);assert.equal(disk.size,0);
 console.log('PASS: remembered auth survives reload, verifies and refreshes tokens, preserves workspace, retries transient outages, clears on logout/revocation, and honors opt-out');
})().catch(e=>{console.error(e);process.exit(1)});
