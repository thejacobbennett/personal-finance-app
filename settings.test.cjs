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
let a=boot();assert.equal(a.document.title,'Household Finances');assert.ok(a.els.nav.innerHTML.includes('Sign in / Import'));
a.click('nav','Imports');assert.ok(a.els.view.innerHTML.includes('Create an account'));a.click('cloud-auth-signup');assert.ok(a.els.dialog.innerHTML.includes('Confirm password'));assert.ok(a.els.dialog.innerHTML.includes('Verify email'));assert.ok(a.els.dialog.innerHTML.includes('Return')||a.els.dialog.innerHTML.includes('Sign in'));
a.click('nav','Settings');assert.ok(a.els.view.innerHTML.includes('Household name'));assert.ok(a.els.view.innerHTML.includes('Display density'));
const form={id:'appearance-form',elements:Object.fromEntries(Object.entries({name:'Test Family Household',theme:'custom',accent:'#a25c43',sidebar:'#493128',background:'#faf5ef',density:'compact'}).map(([k,v])=>[k,{value:v}]))};a.els['appearance-form']=form;a.events.submit({preventDefault(){},target:form});assert.equal(a.document.title,'Test Family Household');assert.equal(a.styles['--primary-bg'],'#a25c43');assert.equal(a.document.documentElement.dataset.density,'compact');assert.equal(JSON.parse(a.saved).appearance.name,'Test Family Household');
a=boot({seed:a.saved});assert.equal(a.document.title,'Test Family Household');assert.equal(a.styles['--nav'],'#493128');
const demo=boot({demo:true,seed:JSON.stringify({appearance:{name:'Private fixture',theme:'forest'}})});assert.equal(demo.document.title,'Morgan Household Finances');assert.equal(demo.reads,0);assert.equal(demo.writes,0);demo.click('nav','Settings');assert.ok(demo.els.view.innerHTML.includes('Morgan Household Finances'));
const callback=boot({hash:'#access_token=fixture&refresh_token=fixture&type=signup'});assert.equal(callback.cleaned,'/personal-finance-app/');assert.ok(callback.els.dialog.innerHTML.includes('Your confirmation link returned'));assert.ok(!callback.els.dialog.innerHTML.includes('access_token'));
console.log('PASS: workspace name, signed-out CTA, clear signup, customizable theme and density, demo isolation, auth callback cleanup');

// A saved copy with the former default migrates, without dropping unrelated market fields.
const oldMarket=boot({seed:JSON.stringify({market:{area:'Jackson, MS',beds:4,price:425000}})});oldMarket.click('nav','Housing');assert.ok(oldMarket.els.view.innerHTML.includes('value="DeFuniak Springs, FL"'));assert.ok(oldMarket.els.view.innerHTML.includes('value="425000"'));
const customMarket=boot({seed:JSON.stringify({market:{area:'Florala, AL',beds:4}})});customMarket.click('nav','Housing');assert.ok(customMarket.els.view.innerHTML.includes('value="Florala, AL"'));
oldMarket.events.change({target:{dataset:{field:'market.area'},type:'text',value:'Jackson, MS'}});assert.equal(JSON.parse(oldMarket.saved).market.area,'Jackson, MS');assert.equal(JSON.parse(oldMarket.saved).market.areaDefaultVersion,2);
const savedMarket=boot({seed:oldMarket.saved});savedMarket.click('nav','Housing');assert.ok(savedMarket.els.view.innerHTML.includes('value="Jackson, MS"'));
savedMarket.click('default-area-search');assert.ok(savedMarket.els.view.innerHTML.includes('value="DeFuniak Springs, FL"'));
demo.click('nav','Housing');assert.ok(demo.els.view.innerHTML.includes('value="DeFuniak Springs, FL"'));assert.ok(demo.els.view.innerHTML.includes('730 Pinewood Dr'));assert.ok(demo.els.view.innerHTML.includes('1397 S County Hwy 183'));
demo.click('health-goals','Plan');assert.ok(demo.els.view.innerHTML.includes('What do the goal fields mean?'));demo.click('goal-add');for(const hint of ['Total amount you want to reach.','Money already set aside for this goal.','New savings planned each month.','Estimated annual yield, including compounding.','not bank transfers'])assert.ok(demo.els.dialog.innerHTML.includes(hint));
console.log('PASS: new listing default, migration, custom area preservation, matching listing snapshot, and goal field definitions');

const palettes={midnight:['#3d64ad','#14233c','#f1f5fb'],graphite:['#4a525a','#272c31','#f5f5f5'],coastal:['#14777b','#15474a','#edf7f7'],sandstone:['#825b33','#544033','#fbf7ef'],burgundy:['#963d50','#481e2d','#faf1f3'],lavender:['#7956a3','#3d2e56','#f7f3fd'],blush:['#a44f79','#593449','#fdf3f7'],golden:['#916008','#533d1b','#fff8e9']};
const themeTest=boot();themeTest.click('nav','Settings');
assert.equal((themeTest.els.view.innerHTML.match(/data-act="theme-preset"/g)||[]).length,13);
for(const [key,[accent,sidebar,background]] of Object.entries(palettes)){
 assert.ok(themeTest.els.view.innerHTML.includes('data-value="'+key+'"'));
 const form={id:'appearance-form',elements:Object.fromEntries(Object.entries({name:'Fixture Household',theme:'forest',accent:'#287a61',sidebar:'#132f2b',background:'#f6f7f4',density:'comfortable'}).map(([k,v])=>[k,{value:v}]))};
 themeTest.els['appearance-form']=form;themeTest.click('theme-preset',key);
 assert.equal(form.elements.theme.value,key);assert.equal(form.elements.accent.value,accent);assert.equal(form.elements.sidebar.value,sidebar);assert.equal(form.elements.background.value,background);
 themeTest.events.submit({preventDefault(){},target:form});assert.equal(themeTest.styles['--primary-bg'],accent);assert.equal(themeTest.styles['--nav'],sidebar);assert.equal(themeTest.styles['--bg'],background);
 const restored=boot({seed:themeTest.saved});assert.equal(restored.styles['--bg'],background);assert.equal(restored.styles['--nav'],sidebar);
}
assert.ok(fs.readFileSync('index.html','utf8').includes('logo home-mark'));assert.ok(fs.readFileSync('index.html','utf8').includes('mobile-brand-icon home-mark'));
console.log('PASS: all eight new themes preview, save and restore; 13 preset choices; house marks on both layouts');
