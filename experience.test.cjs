const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
const rows=[];for(const y of [2025,2026])for(const m of [1,2,3]){
 const budget=y+'-0'+m;for(const [id,category,sub,flow,amount] of [[1,'Dining','Fast food','Expense',-(y===2025?5000:7000)],[2,'Dining','Coffee','Expense',-3000],[3,'Housing & bills','Rent','Expense',-100000],[4,'Income','Primary payroll','Income',200000],[5,'Transfer','Credit card payment','Transfer',-45000],[6,'Dining','Fast food','Refund',1000]])rows.push({id:budget+'-'+id,date:budget+'-28',budget,source:'Synthetic',category,sub,flow,amount,kind:category==='Housing & bills'?'Fixed':'Flexible',merchant:'Fixture '+id,review:false,raw:'Synthetic'});
}
const ledger=JSON.stringify({rows,report:{asOf:'2026-03',period:'YTD'},goals:[{id:'g1',name:'Home fund',target:60000,current:21000,monthly:2000,apy:3.35}]});
const LK='household-finance-v1',DK='household-finance-display-v1';
function boot({store=new Map([[LK,ledger]]),width=1200,demo=false}={}){
 const elements={},events={},styles={},reads=[],writes=[],downloads=[];let blob;
 const document={title:'',documentElement:{dataset:{},style:{setProperty:(k,v)=>styles[k]=v}},getElementById(id){return elements[id]??={innerHTML:'',textContent:'',style:{setProperty(){}},classList:{add(){},remove(){}},close(){this.open=false},showModal(){this.open=true}}},addEventListener(k,fn){events[k]=fn},querySelectorAll(){return []},createElement(tag){return tag==='canvas'?{getContext(){return null}}:{click(){downloads.push({name:this.download,body:blob.parts.join('')})}}}};
 const ctx=vm.createContext({console,document,location:{search:demo?'?demo=1':'',hash:'',pathname:'/'},URLSearchParams,FormData:class{constructor(form){this.entries=Object.entries(form.values||{})}[Symbol.iterator](){return this.entries[Symbol.iterator]()}},URL:{createObjectURL:b=>(blob=b,'blob:fixture'),revokeObjectURL(){}},Blob:class{constructor(parts){this.parts=parts}},localStorage:{getItem(k){reads.push(k);return store.get(k)||null},setItem(k,v){writes.push(k);store.set(k,v)}},window:{scrollTo(){},matchMedia(){return {matches:false,addEventListener(){}}}},innerWidth:width,innerHeight:800,Intl,Date,Math,Map,Set,crypto:{},setTimeout:()=>0,clearTimeout(){}});
 for(const s of scripts)vm.runInContext(s.replace("function planMoney(","globalThis.__testPlan=plans; globalThis.__testMatrix=matrixContext; function planMoney("),ctx);
 const click=(act,value='',extra={})=>events.click({target:{closest:()=>({dataset:{act,value,...extra}})}}),change=(field,value,extra={})=>events.change({target:{dataset:{field,...extra},type:'select-one',value,min:'',max:''}}),v=()=>elements.view.innerHTML,has=x=>assert.ok(v().includes(x),'missing '+x);
 return {document,ctx,store,reads,writes,elements,styles,events,click,change,v,has,downloads,mode:()=>document.documentElement.dataset.experience,scheme:()=>document.documentElement.dataset.scheme};
}
const a=boot();assert.equal(a.mode(),'legacy');a.has('Monthly cash flow');a.has('Top categories');a.has('Actionable opportunities');a.has('Financial ratios');
a.change('experience-mode','analytics');assert.equal(a.mode(),'analytics');a.has('analytics-dashboard');a.has('Where it goes');a.has('Money in and out');a.has('Your goals');a.has('Make room to save');a.has('Financial health checks');a.has('Spending-to-income ratio');a.has('12-month rolling average');a.has('Historical trend');a.has('Home fund');
assert.equal(a.store.get(LK),ledger);assert.ok(a.writes.every(k=>k===DK),'experience must not write the ledger');
a.click('display-theme-toggle');assert.equal(a.scheme(),'dark');assert.equal(a.styles['--bg'],'#101820');assert.equal(a.styles['--panel'],'#18242e');
a.change('experience-mode','essential');assert.equal(a.mode(),'essential');a.has('essential-dashboard');a.has('Income less spending');a.has('$2,730');a.has('Money in');a.has('Your goals');assert.ok(!a.v().includes('data-field="chart-view"'));a.click('nav','Spending');a.has('Full spending analysis');a.click('essential-analytics','Spending');assert.equal(a.mode(),'analytics');a.has('Category hierarchy');
a.change('experience-mode','data');assert.equal(a.mode(),'data');a.has('matrix-table');a.has('Net spending');a.has('Actual');a.has('Prior year');a.has('$3,270.00');a.has('$3,210.00');assert.ok(!a.v().includes('data-field="chart-view"'));
a.click('matrix-expand','Dining');a.has('Fast food');a.has('Coffee');assert.ok(a.v().includes('aria-expanded="true"'));a.click('matrix-collapse-all');assert.ok(!a.v().includes('Fast food'));a.change('matrixCompare','plan');a.has('Plan target');a.has('Actual − target');a.has('Current as-of-year plan');a.click('matrix-expand','Dining');assert.ok(/matrix-sub[^>]*>[\s\S]*?<td class="right num">—<\/td>/.test(a.v()),'subcategory targets are unavailable');a.change('matrixCompare','prior');
a.change('matrixLayout','monthly');a.has('Jan 2026');a.has('Feb 2026');a.has('Mar 2026');a.has('$1,090.00');a.change('matrixLayout','quarterly');a.has('Q1 2026');a.change('matrixMetric','income');a.has('$6,000.00');assert.ok(!a.v().includes('>Transfer<'));
a.change('matrixMetric','margin');a.has('$2,730.00');a.click('matrix-expand-all');a.click('matrix-export');assert.ok(a.downloads[0].body.includes('"Income","Primary payroll"'));assert.ok(a.downloads[0].body.includes('"Total","","2730.00","2730.00"'));
a.click('chart-drill','',{drill:JSON.stringify({category:'Dining',sub:'Fast food',startMonth:'2026-01',endMonth:'2026-03',flow:'spending'})});assert.ok(a.elements.dialog.innerHTML.includes('6 transactions'));a.click('drill-ledger','',{drill:JSON.stringify({category:'Dining',sub:'Fast food',startMonth:'2026-01',endMonth:'2026-03',flow:'spending'})});a.has('Transactions · 6 results');a.has('Edit');
a.click('nav','Settings');a.has('Desktop default');a.has('Phone default');a.has('Color mode');a.change('widget-mode','analytics');a.has('Show Where it goes');a.has('Show Your goals');a.has('Show Make room to save');a.change('widget-mode','essential');a.has('Show Where it goes');a.click('widget-toggle','trend',{mode:'essential'});a.click('widget-up','goals',{mode:'essential'});a.change('phone-experience','essential');a.change('desktop-experience','analytics');a.change('display-scheme','dark');a.click('nav','Overview');assert.equal(a.mode(),'analytics');
const phone=boot({store:a.store,width:390});assert.equal(phone.mode(),'essential');assert.equal(phone.scheme(),'dark');phone.has('essential-dashboard');assert.ok(!phone.v().includes('data-widget="trend"'));assert.ok(phone.v().indexOf('data-widget="goals"')<phone.v().indexOf('data-widget="health"'));assert.equal(phone.store.get(LK),ledger);
const desktop=boot({store:a.store,width:1200});assert.equal(desktop.mode(),'analytics');assert.equal(desktop.scheme(),'dark');
const newUser=boot({store:new Map()});assert.equal(newUser.mode(),'essential');newUser.has('No transactions');
const demo=boot({demo:true});assert.equal(demo.mode(),'essential');demo.change('experience-mode','data');demo.click('display-theme-toggle');assert.equal(demo.reads.length,0);assert.equal(demo.writes.length,0);assert.equal(demo.store.get(LK),ledger);
console.log('PASS: four modes, existing/new defaults, device-specific persistence, dark contrast variables, dashboard configuration, aggregated matrix and CSV, transaction drill-through, and demo isolation');

const planUI=boot();planUI.click('nav','Plan');planUI.has('Expected monthly take-home income');planUI.has('Desired monthly cash margin');planUI.has('Expected income');planUI.has('Cash left to save');planUI.has('Spending ceiling');
const plan=()=>planUI.ctx.__testPlan();
assert.equal(plan().mi,200000);assert.equal(plan().incomeKeys.length,2,'exclude latest partial month');
planUI.change('plan-income','3500');planUI.change('plan-margin','2000');
assert.equal(plan().mi,350000);assert.equal(plan().savingsGoal,200000);assert.equal(plan().ceiling,150000);assert.equal(plan().margin,241000);
planUI.has('Your plan leaves room to save');planUI.click('plan-view','tracking');planUI.has('Actual − target');planUI.has('Cash margin');planUI.has('incomplete month');
planUI.change('plan-income','500');planUI.has('Planned spending exceeds income');assert.equal(plan().list.find(g=>g.name==='Housing & bills').chosen,100000);
planUI.events.change({target:{dataset:{field:'plan-fit'},type:'checkbox',checked:false}});assert.equal(plan().fit,false);planUI.change('plan-income','');assert.equal(plan().mi,200000);
planUI.change('experience-mode','essential');planUI.has('Income & spending plan');planUI.has('Cash margin');planUI.has('Monthly targets');
planUI.change('experience-mode','data');planUI.click('nav','Overview');planUI.change('matrixMetric','income');planUI.change('matrixCompare','plan');planUI.has('Plan target');planUI.has('$6,000.00');
planUI.change('matrixMetric','margin');planUI.has('Actual − target');assert.equal(planUI.ctx.__testMatrix().total.reference,plan().margin*3);
const saved=JSON.parse(planUI.store.get(LK));assert.equal(saved.planFinances['2026'].goal,200000);assert.equal(saved.planFinances['2026'].fit,false);assert.equal(saved.rows.length,rows.length);
const blank=boot({store:new Map()});blank.click('nav','Plan');blank.has('Add an income target');blank.change('plan-income','3000');blank.has('Import expenses to build a plan');
console.log('PASS: editable income, planned savings margin, actual-to-target income and expenses, missing income and deficit warnings, cloud-compatible settings, and all four experiences');

const navPhone=boot({width:390});assert.equal(navPhone.elements['mobile-nav'].hidden,true);assert.ok(navPhone.elements['mobile-nav'].innerHTML.includes('>Settings<'));assert.ok(navPhone.elements['mobile-nav'].innerHTML.includes('>Growth<'));assert.ok(!navPhone.elements['mobile-nav'].innerHTML.includes('>More<'));
navPhone.click('mobile-menu');assert.equal(navPhone.elements['mobile-nav'].hidden,false);navPhone.click('nav','Plan');assert.equal(navPhone.elements['mobile-nav'].hidden,true);navPhone.click('mobile-menu');navPhone.events.keydown({key:'Escape',target:{}});assert.equal(navPhone.elements['mobile-nav'].hidden,true);navPhone.click('mobile-menu');navPhone.events.pointerdown({target:{closest:()=>null}});assert.equal(navPhone.elements['mobile-nav'].hidden,true);
navPhone.change('experience-mode','essential');navPhone.click('nav','Overview');navPhone.has('compact-cash');navPhone.has('Money in and out');navPhone.has('Cash margin');navPhone.has('What’s driving the increase');navPhone.has('Where we’re over plan');navPhone.has('Habits that add up');navPhone.has('Completed');navPhone.click('driver-view','habits');navPhone.has('data-driver="habits" data-active="true"');
assert.ok(!navPhone.v().includes('essential-amount'));assert.ok(!navPhone.v().includes('essential-status'));
console.log('PASS: top-left menu, all destinations, dismiss on navigation/outside/Escape, neutral compact Essential summary, all spending drivers and phone tabs');
const goalsUi=boot({width:390});assert.ok(!goalsUi.elements['mobile-nav'].innerHTML.includes('data-value="Housing"'));assert.ok(!goalsUi.elements.nav.innerHTML.includes('data-value="Housing"'));
goalsUi.click('health-goals','Plan');goalsUi.has('Savings goals');goalsUi.has('Update savings');goalsUi.has('Confirm your balance to start tracking');goalsUi.has('$9,000 to your 50% milestone');
goalsUi.click('goal-checkin','',{id:'g1'});assert.ok(goalsUi.elements.dialog.innerHTML.includes('Confirmed balance ($)'));assert.ok(goalsUi.elements.dialog.innerHTML.includes('Record check-in'));
const dateNow=new Date(),dateString=dateNow.getFullYear()+'-'+String(dateNow.getMonth()+1).padStart(2,'0')+'-'+String(dateNow.getDate()).padStart(2,'0');
const submitGoal=(id,values)=>goalsUi.events.submit({preventDefault(){},target:{id,dataset:{id:'g1'},values}});
submitGoal('goal-checkin-form',{balance:'22000',date:dateString});let persisted=JSON.parse(goalsUi.store.get(LK));assert.equal(persisted.goals[0].current,22000);assert.equal(persisted.goals[0].history.length,1);assert.equal(persisted.rows.length,rows.length);
submitGoal('goal-form',{name:'Home fund',target:'65000',current:'22000',monthly:'2250',apy:'3.35',targetDate:'2029-01-01'});persisted=JSON.parse(goalsUi.store.get(LK));assert.equal(persisted.goals[0].history.length,1);assert.equal(persisted.goals[0].target,65000);assert.equal(persisted.goals[0].targetDate,'2029-01-01');
submitGoal('goal-checkin-form',{balance:'22500',date:dateString});persisted=JSON.parse(goalsUi.store.get(LK));assert.equal(persisted.goals[0].history.length,1);assert.equal(persisted.goals[0].current,22500);
const reopened=boot({store:goalsUi.store,width:390});reopened.click('health-goals','Plan');reopened.has('$22,500 of $65,000');reopened.has('Balance history · 1 check-in');
goalsUi.click('nav','Settings');goalsUi.has('Optional tools');goalsUi.has('Open housing research');goalsUi.click('nav','Housing');goalsUi.has('Mortgage rates');
console.log('PASS: existing goal history starts empty, goal check-in form, milestone, housing hidden from both navigations but preserved in settings');

// Analytics uses the same cash equation as Essential, with period-specific comparisons.
const cashUi=boot();cashUi.change('experience-mode','analytics');
const cashHeader=()=>cashUi.v().match(/<section class="card essential-cash compact-cash cash-summary[\s\S]*?<\/section>/)?.[0]||'';
let header=cashHeader();assert.ok(header.includes('cash-summary-analytics'));assert.match(header,/Money in[\s\S]*?\$6,000[\s\S]*?aria-label="minus">−[\s\S]*?Money spent[\s\S]*?\$3,270[\s\S]*?aria-label="equals">=[\s\S]*?Cash margin[\s\S]*?\$2,730/);
assert.equal((header.match(/Prior YTD:/g)||[]).length,4);assert.ok(header.includes('Spending / income'));assert.ok(header.includes('54.5%'));assert.ok(header.includes('+1.0 pp'));assert.ok(!cashUi.v().includes('Living within means'));cashUi.has('data-health="Spending plan"');cashUi.has('data-health="Savings goals"');cashUi.has('data-health="Emergency buffer"');
const mini=()=>cashUi.v().match(/<div class="dashboard-widget widget-trend"[\s\S]*?<div class="dashboard-widget/)?.[0]||'';
assert.ok(cashUi.v().indexOf('data-widget="trend"')<cashUi.v().indexOf('data-widget="trends"'));assert.equal((mini().match(/data-act="chart-month"/g)||[]).length,6);assert.ok(mini().includes('Oct 25'));assert.ok(mini().includes('Mar 26'));assert.ok(mini().includes('no data'));
cashUi.change('period','MTD');header=cashHeader();assert.ok(header.includes('Same month last year'));assert.ok(header.includes('$2,000'));assert.ok(header.includes('$1,090'));assert.ok(header.includes('$910'));
cashUi.change('period','R12');header=cashHeader();assert.ok(header.includes('Prior rolling 12 months'));assert.ok(header.includes('insufficient recorded months'));
cashUi.click('chart-month','2026-02');header=cashHeader();assert.ok(header.includes('Focused month'));assert.ok(header.includes('Same month last year'));assert.ok(header.includes('$910'));assert.match(mini(),/aria-pressed="true" aria-label="Feb 2026:/);
cashUi.click('chart-month','2026-02');assert.ok(cashHeader().includes('Rolling 12 months'));cashUi.click('health-plan','Plan');cashUi.has('Monthly category targets');cashUi.has('Income & spending plan');
const oldWidgets=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics',widgets:{analytics:[{id:'kpis',enabled:true},{id:'health',enabled:true},{id:'cash',enabled:true},{id:'categories',enabled:false}]}})]])});assert.ok(oldWidgets.v().indexOf('data-widget="trend"')<oldWidgets.v().indexOf('data-widget="trends"'));assert.ok(!oldWidgets.v().includes('data-widget="categories"'));
const emptyCash=boot({store:new Map()});emptyCash.change('experience-mode','analytics');assert.ok(emptyCash.v().includes('Build your plan'));assert.ok(emptyCash.v().includes('insufficient recorded months'));
console.log('PASS: cash equation, prior-period and focused-month comparisons, spending ratio, plan alignment, six calendar months, customizable widget migration, safe empty state');

// A single full-width trend panel replaces the two old Analytics widgets.
const trends=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics'})]])});
const trendPanel=()=>trends.v().match(/<section class="card analytics-trends">[\s\S]*?<\/section>/)?.[0]||'';
assert.equal((trends.v().match(/data-widget="trends"/g)||[]).length,1);
assert.ok(trendPanel().includes('data-active-trend="cash"'));
assert.match(trendPanel(),/aria-pressed="true" data-act="analytics-trend" data-value="cash"/);
assert.ok(trendPanel().includes('Historical trend'));
assert.ok(!trendPanel().includes('aria-label="ratio trend view"'));
trends.change('chart-view','cumulative',{chart:'cash'});trends.change('chart-axis','zero',{chart:'cash'});trends.change('chart-history','trailing24',{chart:'cash'});
trends.click('analytics-trend','ratio');
assert.ok(trendPanel().includes('data-active-trend="ratio"'));assert.ok(trendPanel().includes('Monthly ratio'));assert.ok(!trendPanel().includes('Historical trend'));assert.ok(!trendPanel().includes('aria-label="cash trend view"'));
trends.change('chart-view','rolling12',{chart:'ratio'});trends.change('chart-axis','auto',{chart:'ratio'});trends.click('analytics-trend','cash');
assert.match(trendPanel(),/value="cumulative" selected/);assert.match(trendPanel(),/value="zero" selected/);assert.match(trendPanel(),/value="trailing24" selected/);
trends.click('analytics-trend','ratio');assert.match(trendPanel(),/value="rolling12" selected/);assert.match(trendPanel(),/value="auto" selected/);
assert.equal(JSON.parse(trends.store.get(DK)).analyticsTrend,'ratio');
assert.equal(JSON.parse(trends.store.get(LK)).rows.length,rows.length);
const reopenedTrends=boot({store:trends.store});reopenedTrends.has('data-active-trend="ratio"');
reopenedTrends.change('experience-mode','legacy');reopenedTrends.has('Monthly cash flow');reopenedTrends.has('Spending-to-income ratio');assert.ok(!reopenedTrends.v().includes('analytics-trends'));
for(const [cash,ratio,visible] of [[true,true,true],[false,true,true],[true,false,true],[false,false,false]]){
 const migrated=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics',widgets:{analytics:[{id:'kpis',enabled:true},{id:'cash',enabled:cash},{id:'ratio',enabled:ratio}]}})]])});
 assert.equal(migrated.v().includes('data-widget="trends"'),visible);
 migrated.click('nav','Settings');migrated.change('widget-mode','analytics');migrated.has('Show Cash flow &amp; spending-to-income trends');
 assert.ok(!migrated.v().includes('Show Spending-to-income ratio'));
}
console.log('PASS: combined trend chart, one visible series family, independent view settings, local navigation preference, legacy unchanged, widget visibility migration');
