const assert=require('node:assert/strict'),M=require('./model');
const tx=(budget,merchant,amount,category='Dining',sub='Fast food',flow='Expense',kind='Flexible',source='Checking')=>({budget,date:budget+'-15',merchant,amount,category,sub,flow,kind,source});
const rows=[
 tx('2026-01','Chick-fil-A',-1200),tx('2026-02','Chick Fil A #244',-1800,'Dining','Fast food','Expense','Flexible','Credit card'),
 tx('2026-07','CHICKFILA #244',-3000),tx('2026-07','Chick-fil-A',-2000,'Dining','Fast food','Expense','Flexible','Credit card'),tx('2026-07','Chick-fil-A',500,'Dining','Fast food','Refund'),
 tx('2026-08','Chick-fil-A',-2500),tx('2025-07','Chick-fil-A',-1000),tx('2025-08','Chick-fil-A',-1500),
 tx('2026-07','Whole Foods Market 142',-8000,'Food at home','Groceries','Expense','Flexible essential'),
 tx('2026-08','Whole Foods',-6000,'Food at home','Groceries','Expense','Flexible essential'),
 tx('2026-07','Landlord',-150000,'Housing & bills','Rent','Expense','Fixed'),
 tx('2026-07','Credit card payment',-300000,'Transfer','Payment','Transfer','Non-spending'),
 tx('2026-08','Salary',300000,'Income','Payroll','Income'),
 tx('2026-09','Chick-fil-A',-90000)
];
const opts={asOf:'2026-08',keys:['2026-07','2026-08'],priorKeys:['2025-07','2025-08'],earlierKeys:['2026-01','2026-02'],recentKeys:['2026-07','2026-08']};
const r=M.merchantAnalysis(rows,opts),c=r.merchants.find(g=>g.key==='chick-fil-a'),w=r.merchants.find(g=>g.key==='whole-foods');
assert.equal(r.priorComparable,true);assert.equal(r.benchmarkComparable,true);
assert.equal(c.total,7000);assert.equal(c.purchases,3);assert.equal(c.average,2500);assert.equal(c.prior,2500);assert.equal(c.priorChange,4500);
assert.equal(c.healthy,1500);assert.equal(c.recent,3500);assert.equal(c.gap,2000);assert.equal(c.healthyPurchases,1);assert.equal(c.recentPurchases,1.5);
assert.equal(w.total,14000);assert.equal(w.purchases,2);assert.ok(!r.merchants.some(g=>g.name==='Landlord'||g.name==='Credit card payment'||g.name==='Salary'));
assert.ok(M.merchantAnalysis(rows,{...opts,scope:'all'}).merchants.some(g=>g.name==='Landlord'));
assert.ok(M.merchantAnalysis(rows,{...opts,settings:{[M.protectionKey('Housing & bills','Rent')]:{mode:'review'}}}).merchants.some(g=>g.name==='Landlord'));
assert.ok(!M.merchantAnalysis(rows,{...opts,settings:{[M.protectionKey('Food at home','Groceries')]:{mode:'protected'}}}).merchants.some(g=>g.key==='whole-foods'));
assert.ok(M.merchantAnalysis(rows,{...opts,category:'Dining',sub:'Fast food'}).merchants.every(g=>g.key==='chick-fil-a'));
const partialRows=[...rows,{...tx('2025-08','Chick-fil-A',-9999),date:'2025-08-21'},{...tx('2025-08','Chick-fil-A',500,'Dining','Fast food','Refund'),date:'2025-08-12'}];
const partial=M.merchantAnalysis(partialRows,{...opts,partialMonth:'2026-08'}),pc=partial.merchants.find(g=>g.key==='chick-fil-a');
assert.equal(partial.priorComparable,true);assert.equal(partial.currentCutoff,'2026-08-15');assert.equal(partial.priorCutoff,'2025-08-15');assert.equal(pc.prior,2000);assert.equal(pc.priorChange,5000);
const mtd=M.merchantAnalysis(partialRows,{...opts,keys:['2026-08'],priorKeys:['2025-08'],partialMonth:'2026-08'});
assert.equal(mtd.merchants.find(g=>g.key==='chick-fil-a').priorChange,1500);
const shifted=[...partialRows,{...tx('2025-08','Chick-fil-A',-700),date:'2025-07-29'}];
assert.equal(M.merchantAnalysis(shifted,{...opts,partialMonth:'2026-08'}).merchants.find(g=>g.key==='chick-fil-a').prior,2700);
assert.equal(M.merchantAnalysis(rows,{...opts,partialMonth:'2026-07'}).priorComparable,false);
const leapRows=[{...tx('2024-02','Cafe',-2500),date:'2024-02-28'},{...tx('2023-02','Cafe',-1500),date:'2023-02-28'}];
const leap=M.merchantAnalysis(leapRows,{keys:['2024-02'],priorKeys:['2023-02'],partialMonth:'2024-02'});
assert.equal(leap.priorCutoff,'2023-02-28');assert.equal(leap.merchants[0].priorChange,1000);
assert.equal(M.merchantAnalysis(rows,{...opts,priorKeys:['2024-07','2024-08']}).priorComparable,false);
assert.equal(M.merchantAnalysis(rows,{...opts,earlierKeys:[]}).merchants.find(g=>g.key==='chick-fil-a').gap,null);
console.log('PASS: merchant aliases, cross-account totals, net refunds, purchase frequency, healthy benchmark, protected scope, category focus, as-of and missing/partial comparison coverage');

// Habit rankings are independent of the healthy-vs-recent change, and only
// count completed, intentionally selected months and eligible flexible purchases.
const habitRows=[...rows,
 tx('2026-07','Steady Cafe',-10000,'Dining','Coffee'),
 tx('2026-08','Steady Cafe',-10000,'Dining','Coffee'),
 tx('2026-07','One-off Shop',-90000,'Shopping','Gifts'),
 tx('2026-07','Steady Cafe',-30000,'Food at home','Groceries','Expense','Flexible essential'),
 tx('2026-08','Steady Cafe',-30000,'Food at home','Groceries','Expense','Flexible essential'),
 tx('2026-07','Mixed Store',-8000,'Shopping','Mixed'),
 tx('2026-08','Mixed Store',-8000,'Shopping','Mixed','Expense','Mixed'),
 tx('2026-07','Protected Cafe',-4000,'Dining','Protected'),
 tx('2026-08','Protected Cafe',-4000,'Dining','Protected')
];
const habitOpts={keys:['2026-07','2026-08'],asOf:'2026-09',settings:{[M.protectionKey('Dining','Protected')]:{mode:'protected'}}},habits=M.recurringDiscretionaryMerchants(habitRows,habitOpts),steady=habits[0],chick=habits.find(g=>g.key==='chick-fil-a');
assert.equal(steady.name,'Steady Cafe');assert.equal(steady.monthly,10000);assert.equal(steady.purchasesPerMonth,1);assert.equal(steady.activeMonths,2);
assert.deepEqual(steady.allowedKeys,[M.protectionKey('Dining','Coffee')]);assert.equal(chick.monthly,3500);assert.equal(chick.average,2500);
assert.equal(habits.length,2);assert.ok(!habits.some(g=>g.name==='One-off Shop'||g.name==='Mixed Store'||g.name==='Protected Cafe'));
assert.equal(M.recurringDiscretionaryMerchants(habitRows,{...habitOpts,keys:['2026-07']}).length,0);
console.log('PASS: recurring discretionary rankings, stable spending, net refunds, aliases, repeated months, mixed and protected exclusions, exact drill membership');
