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
