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
 const ctx=vm.createContext({console,document,location:{search:demo?'?demo=1':'',hash:'',pathname:'/'},URLSearchParams,FormData:class{constructor(form){this.entries=form.entries||Object.entries(form.values||{})}getAll(name){return this.entries.filter(([k])=>k===name).map(([,v])=>v)}[Symbol.iterator](){return this.entries[Symbol.iterator]()}},URL:{createObjectURL:b=>(blob=b,'blob:fixture'),revokeObjectURL(){}},Blob:class{constructor(parts){this.parts=parts}},localStorage:{getItem(k){reads.push(k);return store.get(k)||null},setItem(k,v){writes.push(k);store.set(k,v)}},window:{scrollTo(){},matchMedia(){return {matches:false,addEventListener(){}}}},innerWidth:width,innerHeight:800,Intl,Date,Math,Map,Set,crypto:{},setTimeout:()=>0,clearTimeout(){}});
 for(const s of scripts)vm.runInContext(s.replace("function planMoney(","globalThis.__testPlan=plans; globalThis.__testMatrix=matrixContext; globalThis.__testMix=categoryMix; function planMoney("),ctx);
 const click=(act,value='',extra={})=>events.click({target:{closest:()=>({dataset:{act,value,...extra}})}}),change=(field,value,extra={})=>events.change({target:{dataset:{field,...extra},type:'select-one',value,min:'',max:''}}),v=()=>elements.view.innerHTML,has=x=>assert.ok(v().includes(x),'missing '+x);
 return {document,ctx,store,reads,writes,elements,styles,events,click,change,v,has,downloads,mode:()=>document.documentElement.dataset.experience,scheme:()=>document.documentElement.dataset.scheme};
}
const a=boot();assert.equal(a.mode(),'analytics');for(const old of ['essential','legacy','data']){assert.ok(!a.elements.top.innerHTML.includes('value="'+old+'"'));a.change('experience-mode',old);assert.equal(a.mode(),'analytics')}
a.change('experience-mode','analytics');assert.equal(a.mode(),'analytics');a.has('analytics-dashboard');a.has('Where it goes');a.has('Money in and out');a.has('Your goals');a.has('Make room to save');assert.ok(!a.v().includes('Financial health checks'));a.has('Home fund');a.click('nav','Analytics');a.has('Financial health checks');a.has('Spending-to-income ratio');a.has('12-month rolling average');a.has('Historical trend');a.click('nav','Overview');a.has('Home fund');
assert.equal(a.store.get(LK),ledger);assert.ok(a.writes.every(k=>k===DK),'experience must not write the ledger');
a.click('display-theme-toggle');assert.equal(a.scheme(),'dark');assert.equal(a.styles['--bg'],'#101820');assert.equal(a.styles['--panel'],'#18242e');
a.change('experience-mode','household');assert.equal(a.mode(),'household');a.has('household-dashboard');a.has('Money in and out');a.has('Our savings goals');a.click('nav','Spending');a.has('Category hierarchy');a.change('experience-mode','analytics');
a.click('spending-view','matrix');assert.equal(a.mode(),'analytics');a.has('matrix-table');a.has('Net spending');a.has('Actual');a.has('Prior year');a.has('$3,270.00');a.has('$3,210.00');assert.ok(!a.v().includes('data-field="chart-view"'));
a.click('matrix-expand','Dining');a.has('Fast food');a.has('Coffee');assert.ok(a.v().includes('aria-expanded="true"'));a.click('matrix-collapse-all');assert.ok(!a.v().includes('Fast food'));a.change('matrixCompare','plan');a.has('Plan target');a.has('Actual − target');a.has('Current as-of-year plan');a.click('matrix-expand','Dining');assert.ok(/matrix-sub[^>]*>[\s\S]*?<td class="right num">—<\/td>/.test(a.v()),'subcategory targets are unavailable');a.change('matrixCompare','prior');
a.change('matrixLayout','monthly');a.has('Jan 2026');a.has('Feb 2026');a.has('Mar 2026');a.has('$1,090.00');a.change('matrixLayout','quarterly');a.has('Q1 2026');a.change('matrixMetric','income');a.has('$6,000.00');assert.ok(!a.v().includes('>Transfer<'));
a.change('matrixMetric','margin');a.has('$2,730.00');a.click('matrix-expand-all');a.click('matrix-export');assert.ok(a.downloads[0].body.includes('"Income","Primary payroll"'));assert.ok(a.downloads[0].body.includes('"Total","","2730.00","2730.00"'));
a.click('chart-drill','',{drill:JSON.stringify({category:'Dining',sub:'Fast food',startMonth:'2026-01',endMonth:'2026-03',flow:'spending'})});assert.ok(a.elements.dialog.innerHTML.includes('6 transactions'));a.click('drill-ledger','',{drill:JSON.stringify({category:'Dining',sub:'Fast food',startMonth:'2026-01',endMonth:'2026-03',flow:'spending'})});a.has('Transactions · 6 results');a.has('Edit');
a.click('nav','Settings');a.has('Desktop default');a.has('Phone default');a.has('Color mode');a.change('widget-mode','analytics');a.has('Show Where it goes');a.has('Show Your goals');a.has('Show Make room to save');a.change('widget-mode','household');a.has('Show Where it goes');a.click('widget-toggle','trend',{mode:'household'});a.click('widget-up','goals',{mode:'household'});a.change('phone-experience','household');a.change('desktop-experience','analytics');a.change('display-scheme','dark');a.click('nav','Overview');assert.equal(a.mode(),'analytics');
const phone=boot({store:a.store,width:390});assert.equal(phone.mode(),'household');assert.equal(phone.scheme(),'dark');phone.has('household-dashboard');assert.ok(!phone.v().includes('data-widget="trend"'));assert.ok(phone.v().indexOf('data-widget="goals"')<phone.v().indexOf('data-widget="pace"'));assert.equal(phone.store.get(LK),ledger);
const desktop=boot({store:a.store,width:1200});assert.equal(desktop.mode(),'analytics');assert.equal(desktop.scheme(),'dark');
const newUser=boot({store:new Map()});assert.equal(newUser.mode(),'analytics');newUser.has('No transactions');
const demo=boot({demo:true});assert.equal(demo.mode(),'analytics');demo.change('experience-mode','household');demo.click('display-theme-toggle');assert.equal(demo.reads.length,0);assert.equal(demo.writes.length,0);assert.equal(demo.store.get(LK),ledger);
console.log('PASS: two modes, existing/new defaults, device-specific persistence, dark contrast variables, dashboard configuration, aggregated matrix and CSV, transaction drill-through, and demo isolation');

const planUI=boot();planUI.click('nav','Plan');planUI.has('Expected monthly take-home income');planUI.has('Desired monthly cash margin');planUI.has('Expected income');planUI.has('Cash left to save');planUI.has('Spending ceiling');
const plan=()=>planUI.ctx.__testPlan();
assert.equal(plan().mi,200000);assert.equal(plan().incomeKeys.length,2,'exclude latest partial month');
planUI.change('plan-income','3500');planUI.change('plan-margin','2000');
assert.equal(plan().mi,350000);assert.equal(plan().savingsGoal,200000);assert.equal(plan().ceiling,150000);assert.equal(plan().margin,241000);
planUI.has('Your plan leaves room to save');planUI.click('plan-view','tracking');planUI.has('Actual − target');planUI.has('Cash margin');planUI.has('incomplete month');
planUI.change('plan-income','500');planUI.has('Planned spending exceeds income');assert.equal(plan().list.find(g=>g.name==='Housing & bills').chosen,100000);
planUI.events.change({target:{dataset:{field:'plan-fit'},type:'checkbox',checked:false}});assert.equal(plan().fit,false);planUI.change('plan-income','');assert.equal(plan().mi,200000);
planUI.change('experience-mode','household');planUI.has('Monthly spending targets');planUI.has('Cash margin');
planUI.change('experience-mode','analytics');planUI.click('nav','Spending');planUI.click('spending-view','matrix');planUI.change('matrixMetric','income');planUI.change('matrixCompare','plan');planUI.has('Plan target');planUI.has('$6,000.00');
planUI.change('matrixMetric','margin');planUI.has('Actual − target');assert.equal(planUI.ctx.__testMatrix().total.reference,plan().margin*3);
const saved=JSON.parse(planUI.store.get(LK));assert.equal(saved.planFinances['2026'].goal,200000);assert.equal(saved.planFinances['2026'].fit,false);assert.equal(saved.rows.length,rows.length);
const blank=boot({store:new Map()});blank.click('nav','Plan');blank.has('Add an income target');blank.change('plan-income','3000');blank.has('Import expenses to build a plan');
console.log('PASS: editable income, planned savings margin, actual-to-target income and expenses, missing income and deficit warnings, cloud-compatible settings, and both experiences');

const navPhone=boot({width:390});assert.equal(navPhone.elements['mobile-nav'].hidden,true);assert.ok(navPhone.elements['mobile-nav'].innerHTML.includes('>Settings<'));assert.ok(navPhone.elements['mobile-nav'].innerHTML.includes('>Growth<'));assert.ok(!navPhone.elements['mobile-nav'].innerHTML.includes('>More<'));
navPhone.click('mobile-menu');assert.equal(navPhone.elements['mobile-nav'].hidden,false);navPhone.click('nav','Plan');assert.equal(navPhone.elements['mobile-nav'].hidden,true);navPhone.click('mobile-menu');navPhone.events.keydown({key:'Escape',target:{}});assert.equal(navPhone.elements['mobile-nav'].hidden,true);navPhone.click('mobile-menu');navPhone.events.pointerdown({target:{closest:()=>null}});assert.equal(navPhone.elements['mobile-nav'].hidden,true);
navPhone.change('experience-mode','analytics');navPhone.click('nav','Overview');navPhone.has('compact-cash');navPhone.has('Money in and out');navPhone.has('Cash margin');navPhone.has('What’s driving the increase');navPhone.has('Where we’re over plan');navPhone.has('Habits that add up');navPhone.click('driver-view','habits');navPhone.has('data-driver="habits" data-active="true"');
assert.ok(!navPhone.v().includes('essential-amount'));assert.ok(!navPhone.v().includes('essential-status'));
console.log('PASS: top-left menu, all destinations, dismiss on navigation/outside/Escape, neutral compact Analytics summary, all spending drivers and phone tabs');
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
assert.ok(!cashUi.v().includes('data-widget="trends"'));assert.equal((mini().match(/data-act="chart-month"/g)||[]).length,6);assert.ok(mini().includes('Oct 25'));assert.ok(mini().includes('Mar 26'));assert.ok(mini().includes('no data'));
cashUi.change('period','MTD');header=cashHeader();assert.ok(header.includes('Same month last year'));assert.ok(header.includes('$2,000'));assert.ok(header.includes('$1,090'));assert.ok(header.includes('$910'));
cashUi.change('period','R12');header=cashHeader();assert.ok(header.includes('Prior rolling 12 months'));assert.ok(header.includes('insufficient recorded months'));
cashUi.click('chart-month','2026-02');header=cashHeader();assert.ok(header.includes('Focused month'));assert.ok(header.includes('Same month last year'));assert.ok(header.includes('$910'));assert.match(mini(),/aria-pressed="true" aria-label="Feb 2026:/);
cashUi.click('chart-month','2026-02');assert.ok(cashHeader().includes('Rolling 12 months'));cashUi.click('health-plan','Plan');cashUi.has('Monthly category targets');cashUi.has('Income & spending plan');
const oldWidgets=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics',widgets:{analytics:[{id:'kpis',enabled:true},{id:'health',enabled:true},{id:'cash',enabled:true},{id:'categories',enabled:false}]}})]])});assert.ok(oldWidgets.v().includes('data-widget="trend"'));assert.ok(!oldWidgets.v().includes('data-widget="trends"'));assert.ok(!oldWidgets.v().includes('data-widget="categories"'));
const emptyCash=boot({store:new Map()});emptyCash.change('experience-mode','analytics');assert.ok(emptyCash.v().includes('Build your plan'));assert.ok(emptyCash.v().includes('insufficient recorded months'));
console.log('PASS: cash equation, prior-period and focused-month comparisons, spending ratio, plan alignment, six calendar months, customizable widget migration, safe empty state');

// A single full-width trend panel replaces the two old Analytics widgets.
const trends=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics'})]])});
assert.ok(!trends.v().includes('data-widget="trends"'));trends.click('nav','Analytics');const trendPanel=()=>trends.v().match(/<section class="card analytics-trends">[\s\S]*?<\/section>/)?.[0]||'';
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
const reopenedTrends=boot({store:trends.store});reopenedTrends.click('nav','Analytics');reopenedTrends.has('data-active-trend="ratio"');
reopenedTrends.change('experience-mode','legacy');assert.equal(reopenedTrends.mode(),'analytics');reopenedTrends.click('nav','Overview');reopenedTrends.has('analytics-dashboard');assert.ok(!reopenedTrends.v().includes('analytics-trends'));
for(const [cash,ratio,visible] of [[true,true,true],[false,true,true],[true,false,true],[false,false,false]]){
 const migrated=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics',widgets:{analytics:[{id:'kpis',enabled:true},{id:'cash',enabled:cash},{id:'ratio',enabled:ratio}]}})]])});
 migrated.click('nav','Analytics');assert.equal(migrated.v().includes('data-widget="trends"'),visible);
 migrated.click('nav','Settings');migrated.change('widget-mode','analytics');migrated.has('Show Cash flow &amp; spending-to-income trends');
 assert.ok(!migrated.v().includes('Show Spending-to-income ratio'));
}
console.log('PASS: combined trend chart, one visible series family, independent view settings, local navigation preference, retired modes hidden, widget visibility migration');

// Desktop calendar and the compact responsive dashboard share the original period model.
const dateUi=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics',phone:'analytics'})]])});
const top=()=>dateUi.elements['report-filters'].innerHTML;
assert.ok(top().includes('data-field="asOfYear"'));assert.ok(top().includes('data-field="asOf"'));
assert.equal((top().match(/class="report-month-choice/g)||[]).length,12);assert.match(top(),/data-value="2026-03" aria-pressed="true"/);assert.match(top(),/data-value="2026-04" aria-pressed="false"[^>]*disabled/);
assert.match(dateUi.v(),/class="dashboard-widget widget-categories"[\s\S]*?<div class="dashboard-widget widget-trend"[\s\S]*?<div class="dashboard-widget widget-goals"[\s\S]*?<div class="dashboard-widget widget-opportunities"/);dateUi.has('category-mix-compact');assert.ok(!dateUi.v().includes('analytics-stack'));
dateUi.click('chart-month','2026-02');assert.ok(top().includes('Clear Feb 2026 focus'));dateUi.click('as-of-month','2026-01');assert.ok(!top().includes('Clear Feb 2026 focus'));assert.match(top(),/data-value="2026-01" aria-pressed="true"/);
assert.equal(JSON.parse(dateUi.store.get(LK)).report.asOf,'2026-01');dateUi.change('asOfYear','2025');assert.match(top(),/data-value="2025-01" aria-pressed="true"/);
dateUi.click('as-of-month','2025-12');dateUi.change('asOfYear','2026');assert.match(top(),/data-value="2026-03" aria-pressed="true"/);assert.equal(JSON.parse(dateUi.store.get(LK)).report.period,'YTD');
dateUi.change('asOf','2025-02');assert.match(top(),/data-value="2025-02" aria-pressed="true"/);dateUi.click('as-of-month','2026-03');assert.match(top(),/data-value="2026-03" aria-pressed="true"/);
dateUi.click('nav','Settings');assert.ok(!top().includes('report-date-strip'));dateUi.click('nav','Overview');
for(const ids of [['kpis','health','trend','categories','goals','opportunities','trends','ratios','merchants'],['kpis','health','trend','categories','trends','goals','opportunities','ratios','merchants'],['kpis','health','trend','goals','categories','trends','opportunities','ratios','merchants']]){
 const migrated=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics',widgets:{analytics:ids.map(id=>({id,enabled:true}))}})]])});assert.ok(migrated.v().indexOf('data-widget="categories"')<migrated.v().indexOf('data-widget="trend"'));assert.ok(migrated.v().indexOf('data-widget="categories"')<migrated.v().indexOf('data-widget="goals"'));assert.ok(migrated.v().indexOf('data-widget="goals"')<migrated.v().indexOf('data-widget="opportunities"'));
}
const fixtureMix=()=>vm.runInContext('__testMix(Array.from({length:8},(_,i)=>({name:"Category "+(i+1),total:800-i*100})),3600,true)',dateUi.ctx);
const mix=fixtureMix();assert.match(mix,/category-mix-compact/);assert.equal((mix.match(/class="mix-row"/g)||[]).length,5);assert.match(mix,/Other categories<\/span><b>\$6<\/b>/);assert.match(mix,/5 of 8 categories · 83.3%/);assert.equal((mix.match(/class="mix-slice"/g)||[]).length,6);
const decodeTip=x=>JSON.parse(x.replaceAll('&quot;','"').replaceAll('&amp;','&').replaceAll('&#39;',"'"));
const tips=[...mix.matchAll(/class="mix-slice"[^>]*data-tooltip="([^"]+)"/g)].map(x=>decodeTip(x[1]));assert.equal(tips[0].title,'Category 1');assert.equal(tips[0].lines[0][1],'$8.00');assert.equal(tips[0].lines[1][1],'22.2%');assert.equal(tips.at(-1).title,'Other categories');assert.deepEqual(tips.at(-1).drill.categoryNames,['Category 6','Category 7','Category 8']);
assert.match(dateUi.v(),/value="75" selected>75%/);const beforeMixLedger=dateUi.store.get(LK);dateUi.change('mix-coverage','25');assert.match(fixtureMix(),/2 of 8 categories · 41.7%/);dateUi.change('mix-coverage','100');assert.equal((fixtureMix().match(/class="mix-slice"/g)||[]).length,8);assert.ok(!fixtureMix().includes('Other categories'));assert.equal(dateUi.store.get(LK),beforeMixLedger);
const reloadedMix=boot({store:dateUi.store});assert.match(reloadedMix.v(),/value="100" selected>100%/);
dateUi.change('mix-coverage','75');dateUi.click('chart-drill','',{drill:JSON.stringify({categoryNames:['Dining','Housing & bills'],categoryLabel:'Other categories',startMonth:'2026-01',endMonth:'2026-03',flow:'spending'})});assert.ok(dateUi.elements.dialog.innerHTML.includes('Other categories'));assert.ok(dateUi.elements.dialog.innerHTML.includes('12 transactions'));
const firstSliceTip=tips[0];const slice={dataset:{act:'mix-tip',tooltip:JSON.stringify(firstSliceTip)},closest(){return this},getBoundingClientRect(){return {left:100,top:100,right:140,bottom:140,width:40,height:40}}};
dateUi.events.click({target:slice,clientX:120,clientY:120});assert.equal(dateUi.elements['chart-tooltip'].hidden,false);assert.ok(dateUi.elements['chart-tooltip'].innerHTML.includes('Category 1'));assert.ok(dateUi.elements['chart-tooltip'].innerHTML.includes('View underlying transactions'));

const custom=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:'analytics',widgets:{analytics:[{id:'trends',enabled:true},{id:'goals',enabled:true},{id:'health',enabled:true},{id:'trend',enabled:false}]}})]])});assert.ok(custom.v().includes('data-widget="goals"'));assert.ok(!custom.v().includes('data-widget="trends"'));custom.click('nav','Analytics');assert.ok(custom.v().includes('data-widget="trends"'));assert.ok(!custom.v().includes('data-widget="trend"'));
console.log('PASS: as-of month and year, latest, disabled out-of-range dates, matched period persistence, focus clearing, compact donut placement, other categories, migrations of previous default orders');

// Spending navigation and household cash-margin series.
const marginUI=boot();marginUI.click('nav','Spending');marginUI.change('chart-history','ytd',{chart:'spending'});marginUI.change('chart-view','cashMargin',{chart:'spending'});
marginUI.has('Cash margin');marginUI.has('aria-label="Jan Cash margin $910"');marginUI.has('aria-label="Show Cash margin" aria-checked="true"');marginUI.has('aria-label="Show Actual income" aria-checked="false"');
marginUI.change('chart-view','cumulativeMargin',{chart:'spending'});marginUI.has('aria-label="Mar Cash margin $2,730"');assert.ok(marginUI.v().includes('chart-layout-inner'));
marginUI.click('chart-drill','',{drill:JSON.stringify({flow:'margin',startMonth:'2026-01',endMonth:'2026-03'})});assert.ok(marginUI.elements.dialog.innerHTML.includes('15 transactions'));assert.ok(marginUI.elements.dialog.innerHTML.includes('$2,730.00'));assert.ok(marginUI.elements.dialog.innerHTML.includes('Original description'));assert.ok(marginUI.elements.dialog.innerHTML.includes('Assigned category'));
marginUI.click('pareto-groups');marginUI.click('spending-view','pareto');marginUI.has('Spending concentration');marginUI.has('Ranked breakdown');marginUI.change('pareto-dimension','category');marginUI.has('1 of 2');marginUI.has('91.7%');marginUI.change('pareto-cutoff','100');marginUI.has('2 of 2');marginUI.click('pareto-collapse','priority');assert.ok(!marginUI.v().includes('class="pareto-detail-row"'));marginUI.click('pareto-collapse','priority');marginUI.change('pareto-metric','count');marginUI.has('Ranked purchases');marginUI.change('pareto-dimension','subcategory');marginUI.has('3 of 3');marginUI.click('pareto-export');assert.ok(marginUI.downloads.at(-1).body.includes('"Rank","Name","Category"'));
marginUI.change('pareto-metric','spend');marginUI.change('pareto-dimension','merchant');marginUI.click('pareto-groups');marginUI.click('pareto-group-add');
marginUI.events.submit({preventDefault(){},target:{id:'pareto-group-form',dataset:{id:''},entries:[['name','Grouped fixtures'],['member','fixture 1'],['member','fixture 2']]}});
const grouped=JSON.parse(marginUI.store.get(LK));assert.equal(grouped.paretoMerchantGroups.length,1);assert.deepEqual(grouped.rows,rows);marginUI.has('Grouped fixtures');
marginUI.click('chart-drill','',{drill:JSON.stringify({flow:'spending',merchantIdentities:['fixture 1','fixture 2'],startMonth:'2026-01',endMonth:'2026-03'})});assert.ok(marginUI.elements.dialog.innerHTML.includes('6 transactions'));
const details=boot({store:new Map([[LK, JSON.stringify({...JSON.parse(ledger),rows:rows.map((t,i)=>({...t,raw:i===rows.length-1?'RAW <source> & text':t.raw,memo:i===rows.length-1?'Source note':'',}))})]])});
details.click('nav','Transactions');details.has('Assigned category');details.has('RAW &lt;source&gt; &amp; text');details.has('Source note');details.has('Original description');
console.log('PASS: separate Analytics navigation, cash margin, cumulative margin, responsive legend structure, Pareto category/merchant/subcategory, cutoff, matrix, CSV, saved groups, original descriptions');

(async()=>{
 const csvHeader='Account Number,Transaction Description,Transaction Date,Transaction Type,Transaction Amount,Balance';
 const fixtureRows=['9999999999994321,Sample interest,03/31/26,Credit,50.00,1550.00','9999999999994321,Sample deposit,03/31/26,Credit,500.00,1500.00','9999999999994321,Sample withdrawal,02/01/26,Debit,100.00,1000.00','9999999999994321,Opening deposit,01/31/26,Credit,100.00,1100.00'];
 const csv=[csvHeader,...fixtureRows].join('\n'),upload=async(app,body=csv,id='capital-one-input')=>app.events.change({target:{id,dataset:{},files:[{name:'synthetic.csv',text:async()=>body}]}});
 const m=vm.runInContext('Model',dateUi.ctx),parsed=m.parseCapitalOneSavings(csv);assert.equal(parsed.rows,4);assert.equal(parsed.history.length,3);assert.equal(parsed.latest.balanceCents,155000);assert.equal(parsed.latest.date,'2026-03-31');assert.equal(parsed.accountSuffix,'4321');assert.equal(parsed.warnings.length,0);
 assert.equal(m.parseCapitalOneSavings([csvHeader,...fixtureRows.slice().reverse()].join('\n')).latest.balanceCents,155000);
 assert.throws(()=>m.parseCapitalOneSavings(csv.replace('9999999999994321,Sample deposit','9999999999998765,Sample deposit')),/single savings account/);
 assert.throws(()=>m.parseCapitalOneSavings(csv.replace('1550.00','999.99')),/Same-day/);
 assert.ok(m.isCapitalOneSavings(csv));assert.equal(m.mergeSavingsHistory(parsed.history,parsed.history).unchanged,3);
 const savingsUi=boot();savingsUi.click('nav','Growth');savingsUi.has('Capital One savings');savingsUi.has('id="capital-one-input"');await upload(savingsUi);savingsUi.has('Confirm import');savingsUi.has('$1,550.00');assert.equal(savingsUi.store.get(LK),ledger,'preview does not change saved data');
 savingsUi.click('confirm-capital-one');let state=JSON.parse(savingsUi.store.get(LK));assert.equal(state.savings.balance,1550);assert.equal(state.savings.balanceAsOf,'2026-03-31');assert.equal(state.savings.balanceSource,'capitalOne');assert.equal(state.savings.capitalOne.history.length,3);assert.deepEqual(state.rows,rows);assert.deepEqual(state.goals,JSON.parse(ledger).goals);assert.ok(!savingsUi.store.get(LK).includes('9999999999994321'));assert.ok(!savingsUi.store.get(LK).includes('Sample interest'));savingsUi.has('Recorded balance history');savingsUi.has('Capital One balance');savingsUi.has('All imported balance dates');savingsUi.has('Capital One · Mar 31, 2026');
 savingsUi.click('nav','Imports');await upload(savingsUi,csv,'import-input');savingsUi.has('0 new balance dates');savingsUi.click('confirm-capital-one');state=JSON.parse(savingsUi.store.get(LK));assert.equal(state.savings.capitalOne.history.length,3);
 savingsUi.click('nav','Growth');await savingsUi.events.change({target:{dataset:{field:'savings.balance'},type:'number',value:'2000',min:'0',max:''}});state=JSON.parse(savingsUi.store.get(LK));assert.equal(state.savings.balanceSource,'manual');
 // Independent of the real machine clock: simulate a newer confirmed balance explicitly.
 state.savings.balanceAsOf='2026-04-01';const newer=boot({store:new Map([[LK,JSON.stringify(state)]])});newer.click('nav','Growth');await upload(newer);newer.has('Only the imported balance history will be updated');newer.click('confirm-capital-one');state=JSON.parse(newer.store.get(LK));assert.equal(state.savings.balance,2000);assert.equal(state.savings.balanceSource,'manual');
 const before=newer.store.get(LK);await upload(newer);newer.click('cancel-capital-one');assert.equal(newer.store.get(LK),before);
 console.log('PASS: Capital One file format, same-day order, account validation, preview, balance update, repeat import, preservation of newer manual balance, isolation from ledger and goals');
})().catch(e=>{console.error(e);process.exitCode=1});

// In-place segmented-driver updates keep the surrounding markup (and scroll anchor) intact.
const stable=boot({width:390}),beforeStable=stable.v();
const mockTabs=['changed','over','habits'].map(value=>({dataset:{act:'driver-view',value},classList:{toggle(name,active){this.active=active}},setAttribute(name,value){this[name]=value}})),mockSections=['changed','over','habits'].map(driver=>({dataset:{driver,active:String(driver==='changed')}}));
const panel={querySelectorAll:s=>s.includes('button')?mockTabs:mockSections};
mockTabs[2].closest=()=>panel;
stable.events.click({target:{closest:()=>mockTabs[2]}});
assert.equal(stable.v(),beforeStable,'driver switch should not replace dashboard');
assert.equal(mockTabs[2]['aria-pressed'],'true');assert.equal(mockTabs[0]['aria-pressed'],'false');assert.equal(mockSections[2].dataset.active,'true');assert.equal(mockSections[0].dataset.active,'false');
assert.ok(stable.v().indexOf('data-widget="categories"')<stable.v().indexOf('data-widget="trend"'));
console.log('PASS: in-place driver selection and composition-first overview');
// A recalculated slicer can move in document coordinates while staying at the
// same viewport position: restore the matching replacement without focus scroll.
const anchored=boot({width:390}),anchorData={act:'intensity',value:'Aggressive'};
const oldControl={tagName:'BUTTON',type:'submit',dataset:anchorData,getBoundingClientRect:()=>({top:210})};
let refocused=false,restoredY=null,lookups=0;
const newControl={tagName:'BUTTON',type:'submit',dataset:{...anchorData},getBoundingClientRect:()=>({top:160}),focus:opts=>{assert.ok(opts.preventScroll);refocused=true}};
anchored.document.querySelectorAll=selector=>selector==='[data-act]'?[lookups++===0?oldControl:newControl]:[];
anchored.document.activeElement=oldControl;anchored.ctx.window.scrollY=900;anchored.ctx.window.scrollX=0;anchored.ctx.window.scrollTo=opts=>{restoredY=opts.top;assert.equal(opts.behavior,'instant')};
anchored.events.click({target:{closest:()=>oldControl}});
assert.equal(restoredY,850);assert.equal(refocused,true);
console.log('PASS: calculation refresh restores slicer viewport position and keyboard focus');

// Mobile summary keeps all matched-period math available behind one disclosure.
const compact=boot({width:390}),compactHeader=()=>compact.v().match(/<section class="card essential-cash compact-cash cash-summary[\s\S]*?<\/section>/)?.[0]||'';
assert.match(compactHeader(),/class="fine muted cash-mobile-period"[^>]*>YTD · Mar 2026<\/span>/);
assert.match(compactHeader(),/<details class="cash-mobile-details"><summary>Prior YTD &amp; details<\/summary>/);
let comparison=compactHeader().split('<div class="cash-mobile-detail-body">')[1];
assert.match(comparison,/Money spent<\/span><span class="kpi-compare"><strong>\+\$60<\/strong>/);
assert.match(comparison,/Spending \/ income<\/span><span class="kpi-compare"><strong>\+1\.0 pp<\/strong>/);
assert.ok(comparison.includes('Smoothed spending / income'));assert.ok(!comparison.includes('Prior YTD:'));
compact.events.toggle({target:{matches:s=>s==='.cash-mobile-details',open:true}});
compact.change('period','MTD');assert.match(compactHeader(),/<details class="cash-mobile-details" open><summary>Same month last year &amp; details<\/summary>/);
assert.match(compactHeader(),/class="fine muted cash-mobile-period"[^>]*>Mar 2026<\/span>/);
compact.events.toggle({target:{matches:s=>s==='.cash-mobile-details',open:false}});
compact.change('period','R12');assert.match(compactHeader(),/<details class="cash-mobile-details"><summary>Prior rolling 12 months &amp; details<\/summary>/);
assert.ok(compactHeader().includes('Incomplete month coverage.'));assert.equal(JSON.parse(compact.store.get(LK)).rows.length,rows.length);
console.log('PASS: compact mobile cash summary, original comparison values, period labels, disclosure persistence and coverage warning');

// The new Household experience is opt-in and works without a ledger.
const householdUI=boot({width:390});
householdUI.change('experience-mode','household');
assert.equal(householdUI.mode(),'household');
const householdOrder=instance=>[...instance.v().matchAll(/data-widget="([^"]+)"/g)].map(x=>x[1]);
assert.deepEqual(householdOrder(householdUI),['hero','categories','trend','pace','goals','opportunities','reserve']);
const desktopHousehold=boot({width:1200});desktopHousehold.change('experience-mode','household');
assert.deepEqual(householdOrder(desktopHousehold),['hero','pace','goals','opportunities','reserve','categories','trend']);
desktopHousehold.click('nav','Settings');desktopHousehold.change('widget-mode','household');desktopHousehold.click('widget-toggle','pace',{mode:'household'});
const oldMobile=boot({store:desktopHousehold.store,width:390});oldMobile.change('experience-mode','household');
assert.deepEqual(householdOrder(oldMobile),['hero','categories','trend','goals','opportunities','reserve']);
oldMobile.click('nav','Settings');oldMobile.change('widget-mode','household');oldMobile.click('widget-up','trend',{mode:'household'});oldMobile.click('nav','Overview');
assert.deepEqual(householdOrder(oldMobile).slice(0,3),['hero','trend','categories']);
assert.deepEqual(householdOrder(boot({store:oldMobile.store,width:1200})),['hero','goals','opportunities','reserve','categories','trend']);
assert.deepEqual(householdOrder(boot({store:oldMobile.store,width:390})).slice(0,3),['hero','trend','categories']);
oldMobile.click('nav','Settings');oldMobile.click('widgets-reset','',{mode:'household'});oldMobile.click('nav','Overview');
assert.deepEqual(householdOrder(oldMobile),['hero','categories','trend','pace','goals','opportunities','reserve']);
assert.equal(oldMobile.store.get(LK),ledger);

householdUI.has('household-dashboard');householdUI.has('Cash margin');householdUI.has('Our savings goals');householdUI.has('Home fund');householdUI.has('Spending plan');householdUI.has('Make room to save');householdUI.has('Financial cushion');householdUI.has('Where it goes');householdUI.has('Last six months');householdUI.has('Mar 2026');assert.match(householdUI.elements['report-filters'].innerHTML,/value="MTD" selected/);
assert.ok(householdUI.elements.nav.innerHTML.includes('data-value="Goals"'));
assert.equal(householdUI.store.get(LK),ledger);
householdUI.click('home-scenario','Aggressive');assert.equal(householdUI.store.get(LK),ledger,'preview must not modify common targets');
householdUI.has('Apply Aggressive plan');
householdUI.click('home-mix','category');householdUI.has('Category coverage');householdUI.click('home-mix','type');householdUI.has('Committed');
const typeDrill={startMonth:'2026-03',endMonth:'2026-03',flow:'spending',householdType:'Committed',categoryLabel:'Committed'};
householdUI.click('chart-drill','',{drill:JSON.stringify(typeDrill)});assert.match(householdUI.elements.dialog.innerHTML,/1 transactions/);assert.match(householdUI.elements.dialog.innerHTML,/Rent/);
householdUI.click('home-trend','cash');householdUI.has('Income &amp; spending');householdUI.click('home-trend','ratio');householdUI.has('Income spent');
const homeMonthButtons=instance=>[...instance.v().matchAll(/data-act="chart-month" data-value="([^"]+)"/g)].map(x=>x[1]);
assert.equal(homeMonthButtons(householdUI).length,6);
householdUI.click('home-history','12');householdUI.has('Last 12 months');householdUI.has('Apr 2025 – Mar 2026');
for(const type of ['margin','cash','ratio']){
 householdUI.click('home-trend',type);const months=homeMonthButtons(householdUI);assert.equal(months.length,12);assert.equal(months[0],'2025-04');assert.equal(months.at(-1),'2026-03');
 assert.match(householdUI.v(),/data-act="home-history" data-value="12" aria-pressed="true"/);
}
assert.match(householdUI.elements['report-filters'].innerHTML,/value="MTD" selected/);
assert.equal(householdUI.store.get(LK),ledger,'changing chart duration must not write the shared ledger');
const restoredHistory=boot({store:householdUI.store,width:390});restoredHistory.has('Last 12 months');assert.equal(homeMonthButtons(restoredHistory).length,12);
householdUI.click('home-history','6');assert.equal(homeMonthButtons(householdUI).length,6);

householdUI.click('nav','Goals');householdUI.has('Home fund');householdUI.has('Balance history');householdUI.click('nav','Plan');householdUI.has('Monthly spending targets');householdUI.has('Regional starter estimates');
householdUI.click('nav','Overview');householdUI.click('home-apply-scenario');assert.equal(JSON.parse(householdUI.store.get(LK)).intensity,'Aggressive');
householdUI.change('period','R12');householdUI.change('experience-mode','analytics');assert.match(householdUI.elements['report-filters'].innerHTML,/value="YTD" selected/);householdUI.change('experience-mode','household');assert.match(householdUI.elements['report-filters'].innerHTML,/value="R12" selected/);assert.equal(JSON.parse(householdUI.store.get(LK)).report.period,'YTD');
const starterUI=boot({store:new Map(),width:320});starterUI.change('experience-mode','household');starterUI.has('Suggested monthly expenses');starterUI.has('Customize suggested plan');starterUI.click('nav','Plan');starterUI.has('Suggested monthly plan');starterUI.has('Debt &amp; financial costs');starterUI.has('BLS Consumer Expenditure Survey');starterUI.has('No income is assumed');
starterUI.change('home-region','West');starterUI.change('home-people','5');starterUI.change('home-starter-amount','2100',{key:'Housing & bills'});const starter=JSON.parse(starterUI.store.get(LK));assert.equal(starter.householdStarter.region,'West');assert.equal(starter.householdStarter.people,5);assert.equal(starter.householdStarter.amounts['Housing & bills'],210000);assert.equal(starter.rows.length,0);
starterUI.click('nav','Overview');starterUI.has('West · 5 people');starterUI.click('nav','Settings');starterUI.change('widget-mode','household');starterUI.has('Show Our savings goals');starterUI.click('widget-toggle','reserve',{mode:'household'});starterUI.click('nav','Overview');assert.ok(!starterUI.v().includes('data-widget="reserve"'));
householdUI.click('nav','Settings');householdUI.change('widget-mode','household');householdUI.click('widget-toggle','watchlist',{mode:'household'});householdUI.click('nav','Overview');householdUI.has('Spending watchlist');householdUI.change('homeWatchChoice','category:Dining');householdUI.click('home-watch-add','category:Dining');assert.deepEqual(JSON.parse(householdUI.store.get(LK)).householdWatchlist,['category:Dining']);householdUI.click('home-watch-remove','category:Dining');assert.deepEqual(JSON.parse(householdUI.store.get(LK)).householdWatchlist,[]);
householdUI.click('home-driver','bills');householdUI.has('Recurring bills');
const householdDemo=boot({demo:true,width:390});householdDemo.change('experience-mode','household');householdDemo.has('Home fund');householdDemo.has('Vacation fund');householdDemo.click('home-trend','cash');householdDemo.click('home-history','12');assert.equal(homeMonthButtons(householdDemo).length,12);assert.equal(householdDemo.reads.length,0);assert.equal(householdDemo.writes.length,0);
const opportunityCount=(instance,cls)=>[...instance.v().matchAll(new RegExp('class="'+cls+'"','g'))].length;
for(const driver of ['targets','changed','habits','bills']){
 householdDemo.click('home-driver',driver);
 let match=householdDemo.v().match(/Show all (\d+) \((\d+) more\)/);
 assert.ok(match,'fictional demo should have more than three '+driver);
 const total=Number(match[1]);assert.equal(Number(match[2]),total-3);assert.equal(opportunityCount(householdDemo,'home-opportunity-row'),3);
 householdDemo.click('opportunities-more','home-'+driver);assert.equal(opportunityCount(householdDemo,'home-opportunity-row'),total);
 assert.match(householdDemo.v(),new RegExp('data-value="home-'+driver+'" aria-expanded="true"'));
 householdDemo.click('opportunities-more','home-'+driver);assert.equal(opportunityCount(householdDemo,'home-opportunity-row'),3);
}
householdDemo.click('home-driver','targets');householdDemo.click('opportunities-more','home-targets');
householdDemo.click('home-driver','habits');assert.equal(opportunityCount(householdDemo,'home-opportunity-row'),3);
householdDemo.click('home-driver','targets');assert.ok(opportunityCount(householdDemo,'home-opportunity-row')>3);
for(const [mode,key,cls,limit] of [['analytics','action-analytics','action-row',5]]){
 householdDemo.change('experience-mode',mode);const match=householdDemo.v().match(/Show all (\d+) \((\d+) more\)/);assert.ok(match,mode);
 assert.equal(opportunityCount(householdDemo,cls),limit);
 householdDemo.click('opportunities-more',key);assert.equal(opportunityCount(householdDemo,cls),Number(match[1]));
 householdDemo.click('opportunities-more',key);assert.equal(opportunityCount(householdDemo,cls),limit);
}
assert.equal(householdDemo.writes.length,0);assert.equal(householdDemo.reads.length,0);
console.log('PASS: expandable ranked opportunity lists across Household and Analytics; per-tab expansion and isolated demo');
console.log('PASS: separate opt-in Household experience, MTD default and independent period, history plan, preview/apply, actual savings goals, spending type drill, trend views, regional starter editing, widget preferences and demo isolation');

// Demo reports are complete and deliberately illustrate both cash surplus and deficit.
const freshDemo=boot({demo:true,width:390});
const controls=instance=>instance.elements['report-filters'].innerHTML;
assert.match(controls(freshDemo),/value="2026-11" selected/);
assert.match(controls(freshDemo),/data-value="2026-12" aria-pressed="false"[^>]*disabled/);
assert.ok(!freshDemo.v().includes('coverage-notice'));
const demoStats=vm.runInContext("Model.monthlyStats(DemoFinance.rows,Model.monthRange('2026-06','2026-11'))",freshDemo.ctx);
assert.equal(demoStats.length,6);
assert.ok(demoStats.every(x=>x.count>0));
assert.ok(demoStats.some(x=>x.income>x.spend));
assert.ok(demoStats.some(x=>x.income<x.spend));
assert.ok(vm.runInContext("Model.monthRange('2025-01',DemoFinance.report.asOf).every(m=>DemoFinance.rows.some(t=>t.date===m+'-'+new Date(+m.slice(0,4),+m.slice(-2),0).getDate()))",freshDemo.ctx));
for(const mode of ['household','analytics']){
 freshDemo.change('experience-mode',mode);
 assert.ok(!freshDemo.v().includes('coverage-notice'),mode);
 assert.ok(!controls(freshDemo).includes('cloud-status'));
 assert.ok(!controls(freshDemo).includes('data-value="Imports"'));
 assert.ok(!freshDemo.elements.top.innerHTML.includes('data-value="Imports"'));
}
freshDemo.click('nav','Analytics');
assert.match(freshDemo.elements.top.innerHTML,/<h1>Deeper Analytics<\/h1>/);
assert.match(freshDemo.elements.nav.innerHTML,/<span>Deeper Analytics<\/span>/);
freshDemo.click('nav','Imports');
assert.equal(freshDemo.elements['report-filters'].hidden,true);
const privatePartial=boot();
assert.ok(privatePartial.v().includes('coverage-notice'));
assert.ok(!privatePartial.elements.top.innerHTML.includes('data-value="Imports"'));
assert.ok(privatePartial.elements.nav.innerHTML.includes('Sign in / Import'));
assert.ok(fs.readFileSync('styles.css','utf8').includes('.report-toolbar{position:sticky;'));
console.log('PASS: complete demo months, positive and negative cash margin, unchanged private coverage warnings, pinned report controls, Deeper Analytics navigation, and imports moved out of header');

for(const [old,expected] of [['essential','household'],['legacy','analytics'],['data','analytics']]){
 const migrated=boot({store:new Map([[LK,ledger],[DK,JSON.stringify({desktop:old,phone:old})]])});
 assert.equal(migrated.mode(),expected);
 migrated.click('nav','Settings');assert.ok(!migrated.v().includes('value="legacy"'));assert.ok(!migrated.v().includes('value="essential"'));assert.ok(!migrated.v().includes('value="data"'));
 migrated.click('nav','Spending');migrated.click('spending-view','matrix');migrated.has('Data table');migrated.has('matrix-table');migrated.click('spending-view','pareto');migrated.has('Pareto');migrated.click('spending-view','trends');migrated.has('Category hierarchy');
}
console.log('PASS: retired preferences migrate to the remaining two experiences; data table stays available in Spending');

// Each visible spending type explains itself on both label and donut; info buttons
// open the same definition on touch without stealing the row's transaction drill.
const definitionsUI=boot({demo:true,width:390});definitionsUI.change('experience-mode','household');definitionsUI.change('period','YTD');
const tipMarkup=definitionsUI.v();
const donutDefs=[...tipMarkup.matchAll(/class="mix-slice"[^>]*data-tooltip="([^"]+)"/g)].map(x=>decodeTip(x[1]));
const labelDefs=[...tipMarkup.matchAll(/class="spend-type-name" data-tooltip="([^"]+)"/g)].map(x=>decodeTip(x[1]));
const helpDefs=[...tipMarkup.matchAll(/class="spend-type-help" data-act="mix-tip" data-tooltip="([^"]+)"/g)].map(x=>decodeTip(x[1]));
assert.deepEqual(donutDefs.map(t=>t.title),['Committed','Flexible essentials','Discretionary','Irregular & mixed','Needs review']);
assert.equal(labelDefs.length,5);assert.deepEqual(labelDefs,helpDefs);
for(const tip of donutDefs){assert.ok(tip.description.length>40);assert.equal(labelDefs.find(t=>t.title===tip.title).description,tip.description);assert.equal(tip.drill.householdType,tip.title);assert.ok(tip.lines.length>0)}
const definitionTarget={dataset:{act:'mix-tip',tooltip:JSON.stringify(helpDefs[0])},closest(){return this},getBoundingClientRect(){return {left:100,top:100,right:135,bottom:135,width:35,height:35}}};
definitionsUI.events.click({target:definitionTarget,clientX:110,clientY:110});
assert.equal(definitionsUI.elements['chart-tooltip'].hidden,false);
assert.ok(definitionsUI.elements['chart-tooltip'].innerHTML.includes('tip-description'));assert.ok(definitionsUI.elements['chart-tooltip'].innerHTML.includes('Fixed bills and obligations'));
assert.ok(!definitionsUI.elements['chart-tooltip'].innerHTML.includes('View underlying transactions'));
definitionsUI.click('home-mix','category');assert.ok(!definitionsUI.v().includes('spend-type-help'));assert.ok(!definitionsUI.v().includes('Fixed bills and obligations'));
console.log('PASS: all five spending-type definitions, donut hover information and touch-accessible help; category chart unaffected');

// Savings and retirement scenarios share no balances or transaction entries.
const projectionModel=require('./model.js');
const projectionSeed={...JSON.parse(ledger),savings:{balance:21000,apy:3.35,balanceAsOf:'2026-03-31',balanceSource:'manual',targetMonthly:2000}};
const plannerUI=boot({store:new Map([[LK,JSON.stringify(projectionSeed)]])});
const savedPlanner=()=>JSON.parse(plannerUI.store.get(LK));
plannerUI.click('nav','Growth');plannerUI.has('Savings planner');plannerUI.has('Retirement planner');plannerUI.has('Monthly saving target slider');plannerUI.has('Target month slider');plannerUI.has('Add savings account');
plannerUI.change('save-proj-monthly','4000');plannerUI.change('save-proj-month-offset','12');
assert.equal(savedPlanner().savings.targetMonthly,4000);
assert.match(savedPlanner().savings.projection.targetMonth,/^\d{4}-\d{2}$/);
plannerUI.click('save-proj-add');const extraId=savedPlanner().savings.projection.additionalBalances[0].id;
plannerUI.change('save-proj-name','Additional savings',{id:extraId});plannerUI.change('save-proj-balance','5000',{id:extraId});plannerUI.change('save-proj-apy','4',{id:extraId});
let proj=projectionModel.savingsProjection([{balance:21000,apy:3.35},{balance:5000,apy:4}],4000,12);
plannerUI.has('data-savings-result="future">'+projectionModel.money(proj.future*100));
plannerUI.has('data-savings-result="starting">$26,000');
plannerUI.has('data-savings-result="contributions">$48,000');
assert.equal(savedPlanner().savings.balance,21000);assert.equal(savedPlanner().savings.balanceAsOf,'2026-03-31');assert.deepEqual(savedPlanner().goals,projectionSeed.goals);assert.deepEqual(savedPlanner().rows,projectionSeed.rows);
plannerUI.click('save-proj-remove','',{id:extraId});assert.deepEqual(savedPlanner().savings.projection.additionalBalances,[]);
plannerUI.change('save-proj-target-month',savedPlanner().savings.projection.targetMonth);
plannerUI.has('Monthly retirement contribution slider');plannerUI.has('Target retirement month slider');
plannerUI.change('ret-proj-name','401(k)',{id:'retirement-primary'});plannerUI.change('ret-proj-balance','100000',{id:'retirement-primary'});plannerUI.click('ret-proj-add');const retId=savedPlanner().retirement.accounts[1].id;
plannerUI.change('ret-proj-name','IRA',{id:retId});plannerUI.change('ret-proj-balance','50000',{id:retId});
plannerUI.change('ret-proj-monthly','1000');plannerUI.change('ret-proj-month-offset','420');plannerUI.change('ret-proj-annualReturn','7');plannerUI.change('ret-proj-inflation','2.5');
const ret=projectionModel.retirementProjection([{balance:100000},{balance:50000}],1000,7,420,2.5);
plannerUI.has('data-retirement-result="future">'+projectionModel.money(ret.future*100));plannerUI.has('data-retirement-result="real">'+projectionModel.money(ret.real*100));plannerUI.has('data-retirement-result="starting">$150,000');
assert.equal(savedPlanner().retirement.monthly,1000);assert.equal(savedPlanner().savings.balance,21000);assert.equal(savedPlanner().savings.targetMonthly,4000);assert.deepEqual(savedPlanner().rows,projectionSeed.rows);assert.deepEqual(savedPlanner().goals,projectionSeed.goals);
plannerUI.change('ret-proj-annualReturn','-5');plannerUI.has('data-retirement-result="growth" class="negative"');
const reloadPlanner=boot({store:plannerUI.store});reloadPlanner.click('nav','Growth');reloadPlanner.has('401(k)');reloadPlanner.has('IRA');reloadPlanner.has('value="-5"');
reloadPlanner.change('experience-mode','household');reloadPlanner.click('nav','Goals');reloadPlanner.has('Savings planner');reloadPlanner.has('Retirement planner');
const demoPlanner=boot({demo:true});demoPlanner.click('nav','Growth');demoPlanner.has('Example 401(k)');demoPlanner.change('ret-proj-monthly','2000');demoPlanner.click('ret-proj-add');assert.ok(demoPlanner.writes.every(k=>k===DK));
console.log('PASS: savings and retirement slider persistence, exact target dates, additional accounts, independent balances, inflation-adjusted and downside calculations, both experiences, demo isolation');

const scheduleUI=boot({store:new Map([[LK,JSON.stringify(projectionSeed)]])});
const getSchedule=()=>JSON.parse(scheduleUI.store.get(LK));
scheduleUI.click('nav','Growth');
scheduleUI.has('Scheduled one-time deposits');scheduleUI.has('No one-time deposits scheduled.');scheduleUI.has('data-savings-result="lump">$0');
scheduleUI.change('save-proj-month-offset','12');
const anchor=projectionModel.shiftMonth(getSchedule().savings.projection.targetMonth,-12);
scheduleUI.click('save-proj-lump-add');const depositA=getSchedule().savings.projection.lumpSums[0].id;
scheduleUI.change('save-proj-lump-name','Example refund',{id:depositA});scheduleUI.change('save-proj-lump-amount','2500',{id:depositA});scheduleUI.change('save-proj-lump-month',projectionModel.shiftMonth(anchor,3),{id:depositA});
scheduleUI.click('save-proj-lump-add');const depositB=getSchedule().savings.projection.lumpSums[1].id;
scheduleUI.change('save-proj-lump-name','Example bonus',{id:depositB});scheduleUI.change('save-proj-lump-amount','5000',{id:depositB});scheduleUI.change('save-proj-lump-month',projectionModel.shiftMonth(anchor,8),{id:depositB});
const scenario=(months,schedule)=>projectionModel.savingsProjection([{balance:21000,apy:3.35}],2000,months,schedule);
const scheduleAll=[{offset:3,amount:2500},{offset:8,amount:5000}];
const scheduled12=scenario(12,scheduleAll);scheduleUI.has('data-savings-result="future">'+projectionModel.money(scheduled12.future*100));scheduleUI.has('data-savings-result="lump">$7,500');
assert.equal(scheduleUI.v().split(projectionModel.money(scheduled12.future*100)).length-1>=3,true,'Growth KPI and HYSA scenario match the savings projection');
scheduleUI.change('save-proj-month-offset','6');scheduleUI.has('data-savings-result="lump">$2,500');scheduleUI.has('After target · excluded');scheduleUI.has('data-savings-result="future">'+projectionModel.money(scenario(6,scheduleAll).future*100));
scheduleUI.change('save-proj-month-offset','12');scheduleUI.click('save-proj-lump-toggle','',{id:depositA});scheduleUI.has('data-savings-result="lump">$5,000');
scheduleUI.click('save-proj-lump-toggle','',{id:depositA});scheduleUI.has('data-savings-result="lump">$7,500');
scheduleUI.change('save-proj-lump-month',projectionModel.shiftMonth(anchor,0),{id:depositA});
assert.equal(getSchedule().savings.projection.lumpSums[0].month,projectionModel.shiftMonth(anchor,3),'reject newly scheduled past date');
scheduleUI.change('save-proj-lump-amount','-1',{id:depositA});assert.equal(getSchedule().savings.projection.lumpSums[0].amount,2500);
const savedSchedule=getSchedule();savedSchedule.savings.projection.lumpSums.push({id:'past-example',name:'Previous deposit',amount:100000,month:projectionModel.shiftMonth(anchor,-1),enabled:true});
const reloadSchedule=boot({store:new Map([[LK,JSON.stringify(savedSchedule)]])});reloadSchedule.click('nav','Growth');reloadSchedule.has('Past · excluded');reloadSchedule.has('data-savings-result="lump">$7,500');reloadSchedule.has('Example bonus');
reloadSchedule.change('experience-mode','household');reloadSchedule.click('nav','Goals');reloadSchedule.has('Example refund');reloadSchedule.has('data-savings-result="lump">$7,500');
reloadSchedule.click('save-proj-lump-remove','',{id:depositB});reloadSchedule.has('data-savings-result="lump">$2,500');assert.equal(JSON.parse(reloadSchedule.store.get(LK)).savings.projection.lumpSums.some(x=>x.id===depositB),false);
const finalSchedule=JSON.parse(reloadSchedule.store.get(LK));assert.equal(finalSchedule.savings.balance,21000);assert.equal(finalSchedule.savings.balanceAsOf,'2026-03-31');assert.deepEqual(finalSchedule.rows,projectionSeed.rows);assert.deepEqual(finalSchedule.goals,projectionSeed.goals);
demoPlanner.has('Example tax refund');demoPlanner.has('Example annual bonus');demoPlanner.click('save-proj-lump-toggle','',{id:'demo-lump-1'});demoPlanner.has('data-savings-result="lump">$5,000');assert.ok(demoPlanner.writes.every(k=>k===DK));
console.log('PASS: multiple scheduled HYSA deposits, toggles, timing, saved assumptions, scope and demo isolation, no actual ledger/balance/goal changes');

// Changing the method is a saved scenario, not a transfer or a change to the
// actual tracked account rate. Scheduled and regular deposits stay intact.
const methodSeed={...projectionSeed,savings:{...projectionSeed.savings,projection:{targetMonth:projectionModel.shiftMonth(anchor,12),lumpSums:[{id:'test-bonus',name:'Bonus',month:projectionModel.shiftMonth(anchor,6),amount:5000,enabled:true}],additionalBalances:[{id:'alt-savings',name:'Second account',balance:5000,apy:5}]}}};
const methodUI=boot({store:new Map([[LK,JSON.stringify(methodSeed)]])});
const methodState=()=>JSON.parse(methodUI.store.get(LK));
methodUI.click('nav','Growth');methodUI.has('Savings account / method');methodUI.has('Tracked savings / HYSA');methodUI.has('Traditional savings account');methodUI.has('Money market deposit account');methodUI.has('CD ladder');methodUI.has('Custom savings method');methodUI.has('Account: Second account');methodUI.has('3.35% — Tracked savings / HYSA');methodUI.has('3.75% — CD ladder');methodUI.has('7% — Broad-market stock fund');methodUI.has('-10% — Equity downside test');methodUI.has('5% — Account: Second account');methodUI.has('0% — Cash / no return');
const methodSchedule=[{offset:6,amount:5000}],methodProjection=(rate,destination=0,other=5)=>projectionModel.savingsProjection([{balance:21000,apy:rate},{balance:5000,apy:other}],2000,12,methodSchedule,destination);
methodUI.change('save-proj-method','cd');const cdProjected=methodProjection(3.75);methodUI.has('data-savings-result="future">'+projectionModel.money(cdProjected.future*100));assert.ok(methodUI.v().split(projectionModel.money(cdProjected.future*100)).length-1>=3);assert.equal(methodState().savings.apy,3.35);assert.equal(methodState().savings.projection.method,'cd');
methodUI.change('save-proj-method-rate','4.25');assert.equal(methodState().savings.scenarioRates.cd,4.25);methodUI.has('4.25% — CD ladder');assert.ok(!methodUI.v().includes('3.75% — CD ladder'));methodUI.has('data-savings-result="future">'+projectionModel.money(methodProjection(4.25).future*100));assert.equal(methodState().savings.apy,3.35);
methodUI.change('save-proj-method','stress');methodUI.has('data-savings-result="future">'+projectionModel.money(methodProjection(-10).future*100));assert.ok(methodProjection(-10).interest<0);methodUI.has('class="negative" data-savings-result="interest"');
methodUI.change('save-proj-method','cash');methodUI.has('data-savings-result="future">'+projectionModel.money(methodProjection(0).future*100));
methodUI.change('save-proj-method','custom');methodUI.change('save-proj-method-rate','7.5');methodUI.has('data-savings-result="future">'+projectionModel.money(methodProjection(7.5).future*100));
methodUI.change('save-proj-method','account:alt-savings');let chosen=methodProjection(3.35,1);methodUI.has('data-savings-result="future">'+projectionModel.money(chosen.future*100));assert.ok(methodUI.v().split(projectionModel.money(chosen.future*100)).length-1>=3);
methodUI.change('save-proj-method-rate','6');assert.equal(methodState().savings.projection.additionalBalances[0].apy,6);methodUI.has('6% — Account: Second account');assert.equal(methodState().savings.apy,3.35);methodUI.has('data-savings-result="future">'+projectionModel.money(methodProjection(3.35,1,6).future*100));
const savedMethod=methodState();assert.equal(savedMethod.savings.balance,21000);assert.equal(savedMethod.savings.balanceAsOf,'2026-03-31');assert.equal(savedMethod.savings.targetMonthly,2000);assert.deepEqual(savedMethod.savings.projection.lumpSums,methodSeed.savings.projection.lumpSums);assert.deepEqual(savedMethod.rows,projectionSeed.rows);assert.deepEqual(savedMethod.goals,projectionSeed.goals);
const methodReload=boot({store:methodUI.store});methodReload.click('nav','Growth');methodReload.has('data-savings-result="future">'+projectionModel.money(methodProjection(3.35,1,6).future*100));methodReload.change('experience-mode','household');methodReload.click('nav','Goals');methodReload.has('Savings account / method');methodReload.click('save-proj-remove','',{id:'alt-savings'});assert.equal(JSON.parse(methodReload.store.get(LK)).savings.projection.method,'hysa');
console.log('PASS: savings method dropdown, editable assumptions, retained tracked rate, cash/downside, alternate account deposit destination, scenarios/KPIs, saved selection and unchanged actual financial data');
