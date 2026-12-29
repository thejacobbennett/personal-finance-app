const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
function boot({demo=false,seed=null,hash=''}={}){
 let reads=0,writes=0,saved=seed,els={},events={},styles={},cleaned='';
 const document={title:'',documentElement:{style:{setProperty:(k,v)=>styles[k]=v},dataset:{}},getElementById(id){return els[id]??={innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){}},close(){},showModal(){}}},addEventListener(t,fn){events[t]=fn}};
 const ctx=vm.createContext({console,location:{search:demo?'?demo=1':'',hash,pathname:'/personal-finance-app/'},history:{replaceState(a,b,c){cleaned=c}},URLSearchParams,localStorage:{getItem(){reads++;return saved},setItem(k,v){saved=v;writes++}},document,crypto:{},Intl,Math,Date,Map,Set,window:{scrollTo(){}},setTimeout:()=>0,clearTimeout(){},FormData:class{constructor(form){this.values=Object.entries(Object.fromEntries(Object.entries(form.elements||{}).map(([k,v])=>[k,v.value])))}[Symbol.iterator](){return this.values[Symbol.iterator]()}}});
 for(const s of scripts)vm.runInContext(s,ctx);
 const click=(act,v='')=>events.click({target:{closest:()=>({dataset:{act,value:v}})}});
 return {document,els,events,styles,click,get saved(){return saved},get reads(){return reads},get writes(){return writes},get cleaned(){return cleaned}};
}
let a=boot();assert.equal(a.document.title,'Household Finances');assert.ok(a.els.top.innerHTML.includes('Sign in / Import'));
a.click('nav','Imports');assert.ok(a.els.view.innerHTML.includes('Create an account'));a.click('cloud-auth-signup');assert.ok(a.els.dialog.innerHTML.includes('Confirm password'));assert.ok(a.els.dialog.innerHTML.includes('Verify email'));assert.ok(a.els.dialog.innerHTML.includes('Return')||a.els.dialog.innerHTML.includes('Sign in'));
a.click('nav','Settings');assert.ok(a.els.view.innerHTML.includes('Household name'));assert.ok(a.els.view.innerHTML.includes('Display density'));
const form={id:'appearance-form',elements:Object.fromEntries(Object.entries({name:'Test Family Household',theme:'custom',accent:'#a25c43',sidebar:'#493128',background:'#faf5ef',density:'compact'}).map(([k,v])=>[k,{value:v}]))};a.els['appearance-form']=form;a.events.submit({preventDefault(){},target:form});assert.equal(a.document.title,'Test Family Household');assert.equal(a.styles['--primary-bg'],'#a25c43');assert.equal(a.document.documentElement.dataset.density,'compact');assert.equal(JSON.parse(a.saved).appearance.name,'Test Family Household');
a=boot({seed:a.saved});assert.equal(a.document.title,'Test Family Household');assert.equal(a.styles['--nav'],'#493128');
const demo=boot({demo:true,seed:JSON.stringify({appearance:{name:'Private fixture',theme:'forest'}})});assert.equal(demo.document.title,'Willow & Pine Household');assert.equal(demo.reads,0);assert.equal(demo.writes,0);demo.click('nav','Settings');assert.ok(demo.els.view.innerHTML.includes('Willow &amp; Pine Household'));
const callback=boot({hash:'#access_token=fixture&refresh_token=fixture&type=signup'});assert.equal(callback.cleaned,'/personal-finance-app/');assert.ok(callback.els.dialog.innerHTML.includes('Your confirmation link returned'));assert.ok(!callback.els.dialog.innerHTML.includes('access_token'));
console.log('PASS: workspace name, signed-out CTA, clear signup, customizable theme and density, demo isolation, auth callback cleanup');
