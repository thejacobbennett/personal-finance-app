const assert=require('node:assert/strict');const M=require('./model.js');
const header='Transaction ID,Source,Transaction date,Post date,Budget month,Merchant,Category,Subcategory,Spending type,Flow,Signed amount,Net spending,Needs review,Source description,Source memo,Source category,Source type,Classification note';
const csv=[header,'1,Checking,2026-01-01,2026-01-01,2026-01,Deli,Dining out,Restaurants,Flexible,Expense,-20,20,No,Deli,,Food,Bank transaction,','2,Chase,2026-01-03,2026-01-04,2026-01,Interest,Financial costs,Credit card interest,Financial cost,Expense,-40,40,No,Interest,,,Fee,','3,Checking,2026-01-05,2026-01-05,2026-01,Chase payment,Transfer,Credit card payment,Non-spending,Transfer,-60,0,No,Payment,,,Bank transaction,','4,Checking,2026-01-07,2026-01-07,2026-01,Employer,Income,Primary payroll,Non-spending,Income,1000,0,No,Payroll,,,Bank transaction,','5,Checking,2026-01-28,2026-01-28,2026-02,Rent,Housing & bills,Rent,Fixed,Expense,-500,500,No,Rent,,,Bank transaction,','6,Chase,2026-01-09,2026-01-09,2026-01,Deli,Dining out,Restaurants,Flexible,Refund,5,-5,No,Deli refund,,,Return,'].join('\n');
let p=M.parseImport(csv);assert.equal(p.errors.length,0);let m=M.merge([],p.rows);assert.equal(m.added,6);assert.equal(M.merge(m.rows,p.rows).added,0);let y=M.metrics(m.rows,'2026');assert.equal(y.spend,55500);assert.equal(y.monthly[0].spend,5500);assert.equal(y.monthly[1].spend,50000);assert.equal(y.income,100000);assert.equal(M.group(m.rows).find(g=>g.name==='Dining out').total,1500);assert.equal(M.payment(100000,20,0,10),80000/120);assert(Math.abs(M.growth(10000,0,5,12)-10500)<.001);assert.equal(M.monthsTo(1000,1000,0,0),0);console.log('PASS: parsing, transfer exclusion, refund netting, hierarchy, budget month, dedup, mortgage, growth');

// Independently compound month-by-month; verify balances and contributions are
// counted once, and retirement horizons extend beyond 30 years.
const iter=(start,monthly,rate,n)=>{const r=(1+rate/100)**(1/12);for(let i=0;i<n;i++)start=start*r+monthly;return start};
const close=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(.00001,Math.abs(b)*1e-10),a+' != '+b);
const sp=M.savingsProjection([{balance:21000,apy:3.35},{balance:5000,apy:4}],2000,18);
close(sp.starting,26000);close(sp.contributions,36000);close(sp.future,iter(21000,2000,3.35,18)+iter(5000,0,4,18));close(sp.interest,sp.future-62000);
const zero=M.savingsProjection([{balance:3000,apy:0}],100,12);close(zero.future,4200);close(zero.interest,0);
const rp=M.retirementProjection([{balance:100000},{balance:50000}],1000,7,420,2.5);close(rp.future,iter(150000,1000,7,420));close(rp.gain,rp.future-570000);close(rp.real,rp.future/(1.025**35));close(rp.contributions,420000);
const loss=M.retirementProjection([{balance:1000}],50,-10,12,0);close(loss.future,iter(1000,50,-10,12));assert.ok(loss.gain<0);close(loss.real,loss.future);
const empty=M.retirementProjection([],0,6,720,2.5);close(empty.future,0);
console.log('PASS: independently compounded multi-account savings, zero-interest case, 35-year retirement, inflation and downside scenarios');

// A lump sum uses its own deposit month, not the starting-balance date.
// Include multiple deposits in one month, zero APY, last-month inclusion,
// stale dates, future dates outside the target, and invalid rows.
const schedule=[{offset:1,amount:3000},{offset:1,amount:500},{offset:6,amount:12000},{offset:12,amount:4000},{offset:13,amount:999999},{offset:0,amount:999999},{offset:-2,amount:999999},{offset:3,amount:-500},{offset:1.5,amount:999999}];
const spLump=M.savingsProjection([{balance:21000,apy:3.35},{balance:5000,apy:4}],2000,12,schedule);
let independent=21000;for(let i=1;i<=12;i++)independent=independent*(1.0335**(1/12))+2000+(i===1?3500:i===6?12000:i===12?4000:0);
close(spLump.future,independent+iter(5000,0,4,12));close(spLump.lumpContributions,19500);close(spLump.regularContributions,24000);close(spLump.contributions,43500);close(spLump.interest,spLump.future-26000-43500);
close(M.savingsProjection([{balance:0,apy:0}],0,12,schedule).future,19500);
close(M.scheduledContributions(schedule,0,3.35).future,0);
close(M.scheduledContributions([{offset:12,amount:4000}],12,3.35).future,4000);
assert.equal(M.monthsTo(10000,0,0,0,[{offset:6,amount:10000}]),6);
assert.ok(M.scheduledContributions([{offset:1,amount:4000}],12,3.35).future>M.scheduledContributions([{offset:12,amount:4000}],12,3.35).future);
console.log('PASS: scheduled contributions compound after their own month, include target-month deposits, ignore past and out-of-horizon amounts, and change modeled home time');

// Select a different destination and preserve distinct starting balance rates;
// a market-loss scenario must not disguise a negative return as zero interest.
const destinations=[{balance:21000,apy:3.35},{balance:5000,apy:5}];
const destinationSchedule=[{offset:1,amount:3000},{offset:6,amount:2000}];
const dest=M.savingsProjection(destinations,2000,12,destinationSchedule,1);
close(dest.future,iter(21000,0,3.35,12)+iter(5000,2000,5,12)+iter(3000,0,5,11)+iter(2000,0,5,6));
close(dest.starting,26000);close(dest.contributions,29000);close(dest.interest,dest.future-55000);
const down=M.savingsProjection([{balance:21000,apy:-10}],2000,12,destinationSchedule);
assert.ok(down.interest<0);close(down.future,iter(21000,2000,-10,12)+iter(3000,0,-10,11)+iter(2000,0,-10,6));
close(M.savingsProjection(destinations,2000,12,destinationSchedule,999).future,M.savingsProjection(destinations,2000,12,destinationSchedule).future);
console.log('PASS: chosen savings destination, independently retained account earnings, negative investment growth');
