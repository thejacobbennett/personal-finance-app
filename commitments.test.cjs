const assert=require('node:assert/strict'),M=require('./model');
const rows=[];const add=(month,cat,sub,kind,amount)=>rows.push({budget:'2026-'+String(month).padStart(2,'0'),category:cat,sub,kind,flow:amount>=0?'Expense':'Refund',amount:-M.C(amount)});
for(let i=1;i<=11;i++){add(i,'Kids & education','Tuition / school expenses','Fixed',i<=6?400:900);if(i<=6)add(i,'Kids & education','Prior childcare','Fixed',200);add(i,'Kids & education','Activities','Flexible',i<=6?100:300);add(i,'Dining out','Restaurants','Flexible',i<=6?400:1000);rows.push({budget:'2026-'+String(i).padStart(2,'0'),category:'Income',sub:'Payroll',kind:'Non-spending',flow:'Income',amount:M.C(3500)})}
let a=M.householdPlan(rows,'2026','Aggressive');assert.equal(a.earlier,M.C(1100));assert.equal(a.baseline,M.C(2200));assert.equal(a.adjustedEarlier,M.C(1400));assert.equal(a.protectedChange,M.C(300));assert.equal(a.protectedMonthly,M.C(900));assert.equal(M.sum(a.list,x=>x.target),M.C(1400));assert.equal(a.list.find(x=>x.name==='Kids & education').target,M.C(1000));
let key=JSON.stringify(['Kids & education','Tuition / school expenses']);let b=M.householdPlan(rows,'2026','Focused',6,M.C(2500),{[key]:{mode:'protected',monthly:M.C(1250)}});assert.equal(b.protectedMonthly,M.C(1250));assert.equal(b.adjustedEarlier,M.C(1750));assert.ok(b.list.find(x=>x.name==='Kids & education').target>=M.C(1250));assert.ok(M.sum(b.list,x=>x.target)>M.C(1000));
let c=M.householdPlan(rows,'2026','Aggressive',6,M.C(2000),{[key]:{mode:'reviewable'}});assert.equal(c.protectedMonthly,0);assert.equal(c.adjustedEarlier,M.C(900));
console.log('PASS: obligation-adjusted benchmark, discontinued childcare, new tuition, forward overrides, adjustable classification and protected floors');

for(const [style,expected] of [['Steady',320],['Motivated',680],['Aggressive',800]]){const p=M.householdPlan(rows,'2026',style);assert.ok(Math.abs(p.baseline-M.sum(p.list,x=>x.target)-M.C(expected))<.001);assert.ok(p.list.every(x=>x.target>=x.fixed));assert.deepEqual(p.earlierKeys,['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06']);assert.equal(p.recentMonths,5);}
const incomplete=M.householdPlan(rows,'2026','Aggressive',6,0,{}, {asOf:'2026-06'});assert.equal(incomplete.comparable,false);assert.equal(incomplete.historicalGap,0);
const chosen=M.householdPlan(rows,'2026','Motivated',6,0,{}, {asOf:'2026-11',referenceStart:'2026-02',referenceEnd:'2026-05',excludeMonth:'2026-11'});assert.equal(chosen.earlierMonths,4);assert.deepEqual(chosen.recentKeys,['2026-06','2026-07','2026-08','2026-09','2026-10']);assert.ok(chosen.comparable);
console.log('PASS: scenario gradient, custom benchmark, incomplete month exclusion and insufficient history');

// Income-aware plan: preserve the historical scenario, then fit only explicit flexible costs.
const fitFixture={
 baseline:650000,
 list:[
  {name:'Housing & bills',fixed:300000,target:300000,cut:0},
  {name:'Food at home',fixed:0,target:120000,cut:0},
  {name:'Dining & drinks',fixed:0,target:100000,cut:20000},
  {name:'Shopping',fixed:0,target:80000,cut:0},
  {name:'Kids & education',fixed:50000,target:50000,cut:0}
 ],
 obligations:[
  {category:'Food at home',protected:false,recent:120000,recentRows:[{kind:'Flexible essential'}]},
  {category:'Dining & drinks',protected:false,recent:120000,recentRows:[{kind:'Flexible'}]},
  {category:'Shopping',protected:false,recent:80000,recentRows:[{kind:'Flexible'}]}
 ]
};
const fit=M.balancePlan(fitFixture,{income:700000,savingsGoal:200000,overrides:{Shopping:80000}});
assert.equal(fit.ceiling,500000);assert.equal(fit.extraCut,100000);assert.equal(fit.planned,550000);assert.equal(fit.margin,150000);assert.equal(fit.goalShortfall,50000);
assert.equal(fit.list.find(g=>g.name==='Housing & bills').chosen,300000);
assert.equal(fit.list.find(g=>g.name==='Kids & education').chosen,50000);
assert.equal(fit.list.find(g=>g.name==='Food at home').chosen,120000);
assert.equal(fit.list.find(g=>g.name==='Shopping').chosen,80000);
const affordable=M.balancePlan(fitFixture,{income:700000,savingsGoal:200000});
assert.equal(affordable.planned,500000);assert.equal(affordable.margin,200000);assert.equal(affordable.goalShortfall,0);
assert.equal(M.sum(affordable.list,g=>g.additionalCut),150000);
assert.equal(M.balancePlan(fitFixture,{income:400000,savingsGoal:100000}).deficit,70000);
assert.equal(M.balancePlan(fitFixture,{income:null,savingsGoal:200000}).incomeKnown,false);
assert.equal(M.balancePlan(fitFixture,{income:null}).extraCut,0);
assert.equal(M.balancePlan(fitFixture,{income:700000,savingsGoal:200000,fit:false}).planned,650000);
assert.equal(M.balancePlan(fitFixture,{income:700000,savingsGoal:200000,overrides:{'Housing & bills':100}}).list.find(g=>g.name==='Housing & bills').chosen,300000);
console.log('PASS: income ceiling, extra cuts, protected and essential floors, explicit custom targets, infeasible plans, and missing income');
