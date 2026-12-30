const assert=require('node:assert/strict'),M=require('./model.js');
const tv=(values,mode,opts={})=>M.trendValues({values},mode,opts);
assert.deepEqual(tv([100,200,null,50],'cumulative'),[100,300,null,350]);
assert.deepEqual(tv([100,200,null,50],'change'),[null,100,null,null]);
assert.deepEqual(tv([0,100,200,null],'relative'),[null,null,1,null]);
assert.deepEqual(tv([3,6,9,null,15,18,21],'rolling'),[null,null,6,null,null,null,18]);
assert.deepEqual(tv([0,10,20,30],'index'),[null,100,200,300]);
assert.deepEqual(tv([100,200,300],'benchmark',{benchmark:2}),[-50,50,150]);
assert.deepEqual(tv([21000,22500,24000],'fromStart',{kind:'balance'}),[0,1500,3000]);
assert.deepEqual(M.trendValues({values:[21000,22500,24000],referenceValues:[21000,22000,23000]},'earnings',{kind:'balance'}),[0,500,1000]);
assert.deepEqual(tv([280000,279000,281000],'fromStart',{kind:'price'}),[0,-1000,1000]);
const ratio={values:[.5,null,1],numerators:[100,50,100],denominators:[200,0,100]};
assert.deepEqual(M.trendValues(ratio,'cumulative',{kind:'ratio'}),[.5,.75,250/300]);
assert.deepEqual(M.trendValues(ratio,'rolling',{kind:'ratio'}),[null,null,250/300]);
assert.deepEqual(M.trendValues({values:[.5,.6,.7],numerators:[100,600,700],denominators:[200,1000,1000]},'rolling',{kind:'ratio'}),[null,null,1400/2200]);
console.log('PASS: cumulative flows, missing periods, percentage changes, rolling averages, benchmark/index, balances, price changes, weighted ratios');

assert.deepEqual(M.chartDomain([11000,12000],'zero'),[0,12000]);
const zoom=M.chartDomain([11000,12000],'auto');assert.ok(zoom[0]>0&&zoom[0]<11000&&zoom[1]>12000);
assert.deepEqual(M.chartDomain([-30,10],'zero'),[-30,10]);
assert.deepEqual(M.chartDomain([-30,-10],'zero'),[-30,0]);
const mixed=M.chartDomain([-30,10],'auto');assert.ok(mixed[0]<-30&&mixed[1]>10);
const constant=M.chartDomain([.055,.055],'auto',{kind:'rate'});assert.ok(constant[0]<.055&&constant[1]>.055);
for(const scale of ['auto','zero']){const d=M.chartDomain([null,NaN],'auto',{kind:'rate'});assert.ok(d[1]>d[0]);}
console.log('PASS: zero and auto axis bounds, negative values, constant series and missing observations');
const months=['2026-01','2026-02','2026-03','2026-04'],observed=new Map(months.map((k,i)=>[k,{value:[100,null,-30,50][i]}]));
assert.deepEqual(M.bucketCumulativeValues(months.map(k=>({keys:[k]})),observed),[100,null,70,120]);
assert.deepEqual(M.bucketCumulativeValues([{keys:months.slice(0,3)},{keys:months.slice(3)}],observed),[null,120]);
console.log('PASS: cumulative cash flow preserves gaps and aggregates recorded values across calendar buckets');
